-- Public read-only share links. Run once in the Neon SQL editor.
-- One stable token per user; posting /api/share/regenerate rotates it.
CREATE TABLE IF NOT EXISTS share_links (
  user_id uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  token varchar(64) NOT NULL UNIQUE,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_share_links_token ON share_links (token);
