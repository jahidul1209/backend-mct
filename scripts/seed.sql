INSERT INTO users(id, tier, country_code) VALUES
('admin','enterprise','US'),
('user_free','free','US'),
('user_premium','premium','IN'),
('user_enterprise','enterprise','EU')
ON CONFLICT DO NOTHING;
