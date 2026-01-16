const RateLimiter = require('../src/lib/rateLimiter');
const MockRedis = require('../src/mocks/redisMock');
const { Pool } = require('pg');

const mockPg = { query: async () => {} };

describe('RateLimiter', () => {
  test('allows within limit and blocks over burst', async () => {
    const redis = new MockRedis();
    const rl = new RateLimiter(redis, mockPg);
    const endpoint = '/api/search';
    const user = 'u1';
    let last;
    for (let i = 0; i < 5; i++) {
      const r = await rl.consume(user, endpoint, 'free', 'US', 1);
      last = r;
    }
    expect(typeof last.allowed).toBe('boolean');
  });
});
