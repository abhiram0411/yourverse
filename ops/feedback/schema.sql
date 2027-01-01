CREATE TABLE IF NOT EXISTS feedback (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  request_id TEXT UNIQUE NOT NULL,
  display_name TEXT CHECK(length(display_name) BETWEEN 1 AND 200),
  message TEXT NOT NULL CHECK(length(message) BETWEEN 1 AND 1500),
  created INTEGER NOT NULL DEFAULT (unixepoch()),
  attempts INTEGER NOT NULL DEFAULT 0,
  retry_at INTEGER NOT NULL DEFAULT 0,
  email_id TEXT
);
CREATE INDEX IF NOT EXISTS feedback_created ON feedback(created);
CREATE INDEX IF NOT EXISTS feedback_pending ON feedback(retry_at) WHERE email_id IS NULL;
