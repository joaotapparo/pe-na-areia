CREATE TABLE trip (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  version INTEGER NOT NULL DEFAULT 1
);

CREATE TABLE people (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  nickname TEXT NOT NULL,
  character TEXT NOT NULL,
  position INTEGER NOT NULL,
  is_admin INTEGER NOT NULL DEFAULT 0,
  pix_key TEXT,
  pin_hash TEXT
);

CREATE TABLE sessions (
  token_hash TEXT PRIMARY KEY,
  person_id TEXT REFERENCES people (id),
  expires_at TEXT NOT NULL
);

CREATE TABLE attempts (
  key TEXT PRIMARY KEY,
  count INTEGER NOT NULL,
  reset_at TEXT NOT NULL
);

CREATE TABLE expenses (
  id TEXT PRIMARY KEY,
  day TEXT NOT NULL,
  description TEXT NOT NULL,
  payer_id TEXT NOT NULL REFERENCES people (id),
  items TEXT NOT NULL,
  created_by TEXT NOT NULL REFERENCES people (id),
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT
);

CREATE TABLE payments (
  id TEXT PRIMARY KEY,
  from_id TEXT NOT NULL REFERENCES people (id),
  to_id TEXT NOT NULL REFERENCES people (id),
  amount_cents INTEGER NOT NULL CHECK (amount_cents > 0),
  created_by TEXT NOT NULL REFERENCES people (id),
  created_at TEXT NOT NULL,
  deleted_at TEXT
);
