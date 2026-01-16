CREATE TABLE IF NOT EXISTS rate_hits (
  id SERIAL PRIMARY KEY,
  user_id TEXT,
  endpoint TEXT,
  tier TEXT,
  country TEXT,
  allowed BOOLEAN,
  cost INT,
  ts TIMESTAMP DEFAULT now()
);

CREATE TABLE IF NOT EXISTS users (
  id TEXT PRIMARY KEY,
  tier TEXT DEFAULT 'free',
  country_code TEXT DEFAULT 'US'
);
