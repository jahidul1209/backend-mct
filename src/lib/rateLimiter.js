const DEFAULT_CONFIG = require('../config');

class RateLimiter {
  constructor(redisClient, pgClient) {
    this.redis = redisClient;
    this.pg = pgClient;
    this.localCache = new Map();
    this.unlimitedTiers = new Set(['enterprise_unlimited']);
  }

  async loadConfig() {
    this.config = DEFAULT_CONFIG;
  }

  _key(userId, endpoint) {
    return `rl:${userId}:${endpoint}`;
  }

  _now() {
    return Date.now();
  }

  async consume(userId, endpoint, tier = 'free', countryCode = 'US', cost = 1) {
    await this.loadConfig();

    if (this.unlimitedTiers.has(tier)) {
      return { allowed: true, remaining: Infinity, retryAfter: 0 };
    }

    const tierConfig = (this.config[tier.toLowerCase()] || this.config.free) || {};
    const epConf = tierConfig[endpoint] || { window: 3600, max: 60, burst: 10 };
    const geoMult = (this.config.GEO_LIMITS && (this.config.GEO_LIMITS[countryCode] || {}).multiplier) || 1.0;

    const window = epConf.window * 1000;
    const capacity = Math.max(1, Math.floor(epConf.max * geoMult));
    const burst = Math.max(1, Math.floor(epConf.burst * geoMult));
    const ratePerMs = capacity / window;

    const key = this._key(userId, endpoint);

    const lua = `
      local key = KEYS[1]
      local now = tonumber(ARGV[1])
      local rate = tonumber(ARGV[2])
      local capacity = tonumber(ARGV[3])
      local burst = tonumber(ARGV[4])
      local cost = tonumber(ARGV[5])
      local window = tonumber(ARGV[6])

      local data = redis.call('HMGET', key, 'tokens', 'last')
      local tokens = tonumber(data[1]) or capacity
      local last = tonumber(data[2]) or 0

      if last == 0 then
        tokens = math.ceil(capacity * 0.1)
      end

      local delta = math.max(0, now - last)
      local add = delta * rate
      tokens = math.min(capacity + burst, tokens + add)

      local allowed = 0
      local retry = 0

      if tokens >= cost then
        allowed = 1
        tokens = tokens - cost
      else
        local need = cost - tokens
        retry = math.ceil(need / rate)
      end

      redis.call('HMSET', key, 'tokens', tokens, 'last', now)
      redis.call('PEXPIRE', key, window + 1000)
      return { allowed, math.floor(tokens), retry }
    `;

    try {
      const now = this._now();
      const res = await this.redis.eval(lua, 1, key, now, ratePerMs, capacity, burst, cost, window);
      const allowed = !!res[0];
      const remaining = Number(res[1]);
      const retryAfter = Number(res[2]);

      this._track(userId, endpoint, tier, countryCode, allowed, cost).catch(() => {});

      return { allowed, remaining, retryAfter };
    } catch (err) {
      return this._fallbackConsume(key, capacity, burst, ratePerMs, cost, window);
    }
  }

  async _fallbackConsume(key, capacity, burst, ratePerMs, cost, window) {
    const now = this._now();
    const state = this.localCache.get(key) || { tokens: Math.ceil(capacity * 0.1), last: 0 };
    if (state.last === 0) state.tokens = Math.ceil(capacity * 0.1);

    const delta = Math.max(0, now - state.last);
    const add = delta * ratePerMs;
    state.tokens = Math.min(capacity + burst, state.tokens + add);

    let allowed = false;
    let retryAfter = 0;
    if (state.tokens >= cost) {
      allowed = true;
      state.tokens -= cost;
    } else {
      const need = cost - state.tokens;
      retryAfter = Math.ceil(need / ratePerMs || 0);
    }

    state.last = now;
    this.localCache.set(key, state);
    setTimeout(() => this.localCache.delete(key), window + 2000);

    return { allowed, remaining: Math.floor(state.tokens), retryAfter };
  }

  async _track(userId, endpoint, tier, countryCode, allowed, cost) {
    try {
      if (!this.pg) return;
      await this.pg.query(
        'INSERT INTO rate_hits(user_id, endpoint, tier, country, allowed, cost, ts) VALUES($1,$2,$3,$4,$5,$6,now())',
        [userId, endpoint, tier, countryCode, allowed, cost]
      );
    } catch (e) {
      // ignore analytics errors
    }
  }
}

module.exports = RateLimiter;
