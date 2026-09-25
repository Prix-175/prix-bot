BEGIN;
ALTER TABLE tickets ADD COLUMN IF NOT EXISTS control_message_id TEXT;
CREATE TABLE IF NOT EXISTS prix_security_events (
 guild_id TEXT NOT NULL,event_id TEXT NOT NULL,kind TEXT NOT NULL,actor_id TEXT NOT NULL,
 created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),PRIMARY KEY(guild_id,event_id)
);
CREATE INDEX IF NOT EXISTS prix_security_window_idx ON prix_security_events(guild_id,kind,created_at,actor_id);
CREATE TABLE IF NOT EXISTS prix_security_cooldowns (
 guild_id TEXT NOT NULL,action_key TEXT NOT NULL,until_at TIMESTAMPTZ NOT NULL,
 PRIMARY KEY(guild_id,action_key)
);
COMMIT;
