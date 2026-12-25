-- Visitor log for the Hilal Forecaster Worker (D1 database "hilal-forecaster-visitors", binding DB).
-- Written from the columns src/worker.js reads and writes; it was not exported from the live database.
-- IF NOT EXISTS makes it safe to apply where the table already exists.
--
-- Compare with the live table:
--   npx wrangler d1 execute hilal-forecaster-visitors --remote --command "SELECT sql FROM sqlite_master WHERE name = 'visitors'"
-- Create the table in a new or local database:
--   npx wrangler d1 migrations apply hilal-forecaster-visitors --local    (or --remote)

CREATE TABLE IF NOT EXISTS visitors (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  visited_at  TEXT NOT NULL,   -- ISO 8601 time in UTC, e.g. 2026-12-20T11:24:46.000Z
  country     TEXT,            -- Cloudflare country code, or 'Unknown'
  city        TEXT,
  region      TEXT,
  device_type TEXT,            -- from the User-Agent: iPhone, Android phone, Windows desktop, ...
  browser     TEXT,
  visit_type  TEXT             -- currently always 'browser_session'
);
