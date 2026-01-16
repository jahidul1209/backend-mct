class MockRedis {
  constructor(failures = {}) {
    this.data = new Map();
    this.failures = failures;
  }

  async eval(_lua, _numKeys, key, now, rate, capacity, burst, cost, _window) {
    if (this.failures.eval && Math.random() < this.failures.eval) {
      throw new Error('Simulated Redis failure');
    }

    const state = this.data.get(key) || { tokens: Math.ceil(capacity * 0.1), last: 0 };
    if (state.last === 0) state.tokens = Math.ceil(capacity * 0.1);

    const delta = Math.max(0, now - state.last);
    const add = delta * (rate || 0);
    state.tokens = Math.min(capacity + burst, state.tokens + add);

    let allowed = 0;
    let retry = 0;
    if (state.tokens >= cost) {
      allowed = 1;
      state.tokens -= cost;
    } else {
      const need = Math.max(0, cost - state.tokens);
      retry = Math.ceil((rate > 0 ? need / rate : 0) || 0);
    }

    state.last = now;
    this.data.set(key, state);

    return [allowed, Math.floor(state.tokens), retry];
  }
}

module.exports = MockRedis;
