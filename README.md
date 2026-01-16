# Smart Rate Limiter

A minimal, production-oriented implementation of a smart rate limiting service (token-bucket with burst, tier & geo multipliers, Redis atomic Lua script, in-memory fallback, analytics to Postgres). Use this repository to run a local demo, run tests, or adapt for production.

## Services
- API: Node.js + Express (default port 3000)
- Admin UI: placeholder (3001)
- Redis: 6379
- Postgres: 5432

## Prerequisites
- Docker & Docker Compose (recommended) or Node.js 18+ for local runs
- Optional: nvm for Node version management

## Quick start (Docker, recommended)
1. Copy env template and edit if needed:
   - copy `.env.example` to `.env` and set POSTGRES_USER, POSTGRES_PASSWORD, POSTGRES_DB
2. Start the stack:
   - `docker-compose up -d`
3. Apply DB migrations and seed (run on host with docker available):
   - `docker cp migrations/init.sql $(docker-compose ps -q db):/tmp/init.sql`
   - `docker exec -i $(docker-compose ps -q db) psql -U $POSTGRES_USER -d $POSTGRES_DB -f /tmp/init.sql`
   - `docker cp scripts/seed.sql $(docker-compose ps -q db):/tmp/seed.sql`
   - `docker exec -i $(docker-compose ps -q db) psql -U $POSTGRES_USER -d $POSTGRES_DB -f /tmp/seed.sql`
4. Verify API is running:
   - `curl -X GET http://localhost:3000/health`

## Quick start (Local Node)
1. Install Node 18 via nvm: `nvm install 18.14.0 && nvm use 18.14.0`
2. Install deps: `npm install`
3. Ensure Redis and Postgres are running and `.env` points to them (or run docker-compose for services only)
4. Run app: `npm start` (dev: `npm run dev`)

## Environment variables (.env)
- PORT=3000
- POSTGRES_USER=postgres
- POSTGRES_PASSWORD=postgres
- POSTGRES_DB=rate_limiter
- POSTGRES_PORT=5432
- REDIS_HOST=redis
- REDIS_PORT=6379
- JWT_SECRET=replace_this_secret
- NODE_ENV=development

## Endpoints
### POST /api/:endpoint
Generic endpoint used by demo to perform a rate-limit check.
- URL example: `POST http://localhost:3000/api/checkout`
- Headers: `Content-Type: application/json`
- Body JSON:
  {
    "userId": "user2",
    "tier": "premium",
    "countryCode": "US",
    "cost": 1
  }
- Response JSON:
  {
    "allowed": true|false,
    "remaining": <number>,
    "retryAfter": <number> // number of ms (or seconds) until request allowed
  }

Notes:
- `endpoint` path is used as the logical key (e.g. `/api/search`, `/api/checkout`, `/api/profile`).
- `tier` controls limits (free, premium, enterprise). Enterprise unlimited can be added to `unlimitedTiers`.
- `cost` optionally represents request weight (checkout could cost >1).

### GET /health
- Simple liveness check. Returns `{ status: 'ok' }`.

## Database
- Migrations: `migrations/init.sql` creates `rate_hits` and `users` tables.
- Seed: `scripts/seed.sql` inserts sample users.
- Analytics: `src/lib/rateLimiter.js` writes per-request rows to `rate_hits` (best-effort).

## Tests
- Unit tests and mocks use Jest.
- Run tests inside container (recommended):
  - `docker-compose exec api sh -c "npm test --runInBand"`
- Or run locally (after `npm install`):
  - `npm test`

## Key files and responsibilities
- `src/lib/rateLimiter.js` — core limiter: builds token-bucket params, executes atomic Lua in Redis, has in-memory fallback, and records analytics.
- `src/config/index.js` — centralized runtime configuration for tiers/endpoints and geo multipliers.
- `src/index.js` — Express server and route wiring.
- `src/mocks/redisMock.js` — test Redis mock; used by unit tests.
- `tests/` — test suites and scenario definitions.
- `migrations/init.sql` & `scripts/seed.sql` — DB setup and sample data.

## Design summary
- Algorithm: token-bucket with sliding refill implemented atomically in a Redis Lua script. Burst allowance implemented by letting tokens go up to (capacity + burst).
- Slow-start: new keys start with a fraction of capacity to avoid sudden bursts from new users.
- Fallback: coarse in-memory token-bucket if Redis is unavailable.
- Analytics: per-request rows written to Postgres (best-effort) for downstream analysis.
- Config: tier and geo multipliers live in `src/config/index.js`. For production, move to Postgres and publish changes via Redis pub/sub.

## How to present to a client
- Provide GitHub repo or ZIP with README and Postman collection.
- Demo steps:
  - `docker-compose up -d`
  - run migrations & seed
  - run a few curl or Postman requests to `/api/checkout` and show allowed/blocking behavior

## Troubleshooting
- Port conflicts: if `5432` or `3000` are in use on host, either stop local services or modify `docker-compose.yml` to use different host ports.
- Redis DNS: when running Node locally, `REDIS_HOST` should be `127.0.0.1` if you expose Redis to host.
- Tests failing: ensure dev dependencies installed and that you are on Node 18+.

## Next improvements (suggested)
- Build Admin React UI to edit configs and view usage.
- Add runtime config reload (Redis pub/sub) and secure admin endpoints.
- Add Prometheus metrics + Grafana dashboard.
- Harden analytics pipeline (batch writes, Redis stream)
- Add stress tests and CI pipeline.

---

If you want, I can also:
- create a Postman collection and add it to the repo,
- push the repo to GitHub (I can init and push with your confirmation), or
- create a deployable ZIP for sharing.
