// Centralized rate limiter configuration

module.exports = {
  free: {
    '/api/search': { window: 3600, max: 50, burst: 10 },
    '/api/checkout': { window: 60, max: 5, burst: 2 },
    '/api/profile': { window: 3600, max: 100, burst: 20 }
  },
  premium: {
    '/api/search': { window: 3600, max: 500, burst: 100 },
    '/api/checkout': { window: 60, max: 20, burst: 5 },
    '/api/profile': { window: 3600, max: 1000, burst: 200 }
  },
  enterprise: {
    '/api/search': { window: 3600, max: 5000, burst: 1000 },
    '/api/checkout': { window: 60, max: 100, burst: 20 },
    '/api/profile': { window: 3600, max: 10000, burst: 2000 }
  },
  // Geographic multipliers (apply as a multiplier to capacity/burst)
  GEO_LIMITS: {
    US: { multiplier: 1.0 },
    EU: { multiplier: 0.9 },
    CN: { multiplier: 0.5 },
    IN: { multiplier: 0.7 }
  }
};
