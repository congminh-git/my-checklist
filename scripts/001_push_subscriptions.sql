-- Web Push subscriptions for daily deadline reminders.
-- Run this once in the Neon SQL editor (public schema).
--
-- endpoint is the unique PushSubscription.endpoint returned by the browser.
-- keys carries the p256dh/auth keys as JSON: { "p256dh": "...", "auth": "..." }.
CREATE TABLE IF NOT EXISTS push_subscriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  endpoint text NOT NULL UNIQUE,
  keys jsonb NOT NULL,
  enabled boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_push_subscriptions_user_id
  ON push_subscriptions (user_id);
