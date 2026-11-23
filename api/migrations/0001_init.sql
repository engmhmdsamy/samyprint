CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT NOT NULL UNIQUE,
  customer_name TEXT NOT NULL,
  phone TEXT NOT NULL,
  notes TEXT NOT NULL DEFAULT '',
  file_key TEXT NOT NULL,
  file_name TEXT NOT NULL,
  file_size INTEGER NOT NULL,
  pages INTEGER NOT NULL,
  pages_estimated INTEGER NOT NULL DEFAULT 0,
  size TEXT NOT NULL CHECK (size IN ('A4','A3')),
  color TEXT NOT NULL CHECK (color IN ('bw','color')),
  copies INTEGER NOT NULL CHECK (copies > 0),
  duplex INTEGER NOT NULL DEFAULT 0,
  est_price REAL NOT NULL,
  final_price REAL,
  status TEXT NOT NULL DEFAULT 'new' CHECK (status IN ('new','printing','ready','delivered','canceled')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);
CREATE INDEX IF NOT EXISTS idx_orders_status ON orders (status);
CREATE INDEX IF NOT EXISTS idx_orders_created ON orders (created_at);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT NOT NULL
);

-- Sample, non-binding prices (EGP per printed page). The shop owner edits
-- these from the admin panel before relying on any estimate.
INSERT OR IGNORE INTO settings (key, value) VALUES
  ('rate_bw_a4', '1'),
  ('rate_color_a4', '5'),
  ('rate_bw_a3', '2'),
  ('rate_color_a3', '10'),
  ('shop_open', '1');
