-
CREATE TABLE IF NOT EXISTS customers (
  id               INTEGER PRIMARY KEY AUTOINCREMENT,
  first_name       TEXT    NOT NULL CHECK(length(first_name) >= 2),
  last_name        TEXT    NOT NULL CHECK(length(last_name)  >= 2),
  email            TEXT    NOT NULL UNIQUE COLLATE NOCASE,
  phone            TEXT,
  city             TEXT    NOT NULL,
  country          TEXT    NOT NULL,
  is_active        INTEGER NOT NULL DEFAULT 1,   -- 1 = active, 0 = inactive
  created_at       TEXT    NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%SZ','now')),
  last_modified_at TEXT
);

CREATE INDEX IF NOT EXISTS idx_customers_email     ON customers(email);
CREATE INDEX IF NOT EXISTS idx_customers_is_active ON customers(is_active);
CREATE INDEX IF NOT EXISTS idx_customers_city      ON customers(city);
CREATE INDEX IF NOT EXISTS idx_customers_country   ON customers(country);
CREATE INDEX IF NOT EXISTS idx_customers_name      ON customers(first_name, last_name);
