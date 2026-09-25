BEGIN;
CREATE TABLE IF NOT EXISTS prix_afk (
 guild_id text NOT NULL,user_id text NOT NULL,reason text NOT NULL DEFAULT 'Away',
 auto_return boolean NOT NULL DEFAULT true,since timestamptz NOT NULL DEFAULT NOW(),
 expires_at timestamptz NOT NULL DEFAULT (NOW()+INTERVAL '7 days'),PRIMARY KEY(guild_id,user_id)
);
CREATE INDEX IF NOT EXISTS prix_afk_expiry_idx ON prix_afk(expires_at);
CREATE UNIQUE INDEX IF NOT EXISTS prix_custom_trigger_idx ON community_records(guild_id,LOWER(title)) WHERE category='custom';
CREATE INDEX IF NOT EXISTS prix_schedule_due_idx ON community_records(due_at) WHERE category='schedule' AND state IN ('active','processing');
COMMIT;
