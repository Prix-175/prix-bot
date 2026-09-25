BEGIN;

CREATE TABLE IF NOT EXISTS ticket_panels (
  id UUID PRIMARY KEY,
  guild_id TEXT NOT NULL,
  name TEXT NOT NULL,
  channel_id TEXT,
  message_id TEXT,
  config JSONB NOT NULL DEFAULT '{}'::jsonb,
  enabled BOOLEAN NOT NULL DEFAULT TRUE,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS ticket_panels_guild_idx ON ticket_panels (guild_id, enabled);

CREATE TABLE IF NOT EXISTS tickets (
  id UUID PRIMARY KEY,
  guild_id TEXT NOT NULL,
  opener_id TEXT NOT NULL,
  channel_id TEXT UNIQUE,
  status TEXT NOT NULL CHECK (status IN ('OPEN', 'CLAIMED', 'CLOSED', 'ARCHIVED')),
  claimed_by TEXT,
  priority TEXT NOT NULL DEFAULT 'NORMAL',
  form_answers JSONB NOT NULL DEFAULT '[]'::jsonb,
  opened_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  closed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS tickets_guild_status_idx ON tickets (guild_id, status, opened_at DESC);
CREATE INDEX IF NOT EXISTS tickets_opener_status_idx ON tickets (guild_id, opener_id, status);

COMMIT;
