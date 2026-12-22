-- Share links can expose only selected task groups.
-- Run once in the Neon SQL editor (or scripts/run-sql.mjs).
ALTER TABLE share_links
  ADD COLUMN IF NOT EXISTS shared_group_ids jsonb;

-- Existing links keep NULL, which keeps sharing the whole board.
