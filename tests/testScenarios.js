// Test scenarios imported from provided javascript files
const scenarios = [
  {
    description: "Free user in China hits search limit gradually",
    requests: Array(60).fill().map((_, i) => ({
      userId: 'user1',
      endpoint: '/api/search',
      tier: 'free',
      countryCode: 'CN',
      timeOffset: i * 10 // 10 seconds apart
    })),
    // expected is illustrative; tests should compute expected based on config
    expected: null
  },
  {
    description: "Premium user burst then steady",
    requests: [
      // 50 rapid requests (burst)
      ...Array(50).fill().map(() => ({
        userId: 'user2',
        endpoint: '/api/checkout',
        tier: 'premium',
        countryCode: 'US'
      })),
      // Then 1 per second
      ...Array(100).fill().map((_, i) => ({
        userId: 'user2',
        endpoint: '/api/checkout',
        tier: 'premium',
        countryCode: 'US',
        timeOffset: 1000 + (i * 1000)
      }))
    ]
  }
];

module.exports = scenarios;
