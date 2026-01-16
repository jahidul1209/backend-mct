require('dotenv').config();
const express = require('express');
const bodyParser = require('body-parser');
const cors = require('cors');
const RateLimiter = require('./lib/rateLimiter');
const Redis = require('ioredis');
const { Pool } = require('pg');

const app = express();
app.use(cors());
app.use(bodyParser.json());

const redis = new Redis({ host: process.env.REDIS_HOST || '127.0.0.1', port: process.env.REDIS_PORT || 6379 });
const pg = new Pool({
  host: process.env.POSTGRES_HOST || 'localhost',
  port: process.env.POSTGRES_PORT || 5432,
  user: process.env.POSTGRES_USER || 'postgres',
  password: process.env.POSTGRES_PASSWORD || 'postgres',
  database: process.env.POSTGRES_DB || 'rate_limiter'
});

const limiter = new RateLimiter(redis, pg);

// simple auth middleware for admin actions (JWT optional)
app.post('/api/:endpoint', async (req, res) => {
  const endpoint = '/' + req.params.endpoint;
  const { userId, tier, countryCode, cost } = req.body;
  try {
    const result = await limiter.consume(userId, endpoint, tier, countryCode, cost || 1);
    res.json(result);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'internal_error' });
  }
});

app.get('/health', (req, res) => res.send({ status: 'ok' }));

const port = process.env.PORT || 3000;
app.listen(port, () => console.log('Server started on', port));
