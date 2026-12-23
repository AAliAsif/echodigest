-- Additive migration: saves user-generated summaries without changing existing tables or records.
CREATE TABLE IF NOT EXISTS saved_summaries (
  saved_summary_id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(user_id) ON DELETE CASCADE,
  title VARCHAR(200) NOT NULL,
  source_url TEXT,
  summary_text TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE INDEX IF NOT EXISTS saved_summaries_user_created_idx
  ON saved_summaries (user_id, created_at DESC);
