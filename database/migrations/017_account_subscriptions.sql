BEGIN;
-- Access belongs to one Discord account. A slot is one linked server.
CREATE TABLE IF NOT EXISTS account_subscriptions (
 user_id text PRIMARY KEY CHECK (user_id ~ '^[0-9]{17,20}$'),
 tier_code text NOT NULL CHECK (tier_code <> 'FREE' AND length(tier_code) BETWEEN 1 AND 40),
 status text NOT NULL CHECK (status IN ('ACTIVE','REVOKED')),
 source text NOT NULL DEFAULT 'COMPLIMENTARY' CHECK (source = 'COMPLIMENTARY'),
 expires_at timestamptz NOT NULL,
 version integer NOT NULL DEFAULT 1 CHECK (version > 0),
 updated_at timestamptz NOT NULL DEFAULT NOW()
);
CREATE TABLE IF NOT EXISTS subscription_servers (
 guild_id text PRIMARY KEY CHECK (guild_id ~ '^[0-9]{17,20}$'),
 user_id text NOT NULL REFERENCES account_subscriptions(user_id),
 slot smallint NOT NULL CHECK (slot BETWEEN 1 AND 10),
 linked_at timestamptz NOT NULL DEFAULT NOW(),
 UNIQUE(user_id,slot)
);
CREATE TABLE IF NOT EXISTS subscription_events (
 id bigserial PRIMARY KEY,
 user_id text NOT NULL,
 actor_id text NOT NULL,
 action text NOT NULL,
 guild_id text,
 created_at timestamptz NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS subscription_events_user_idx ON subscription_events(user_id,created_at DESC);
-- Both bot and API read the same effective plan. Expiry never deletes saved settings.
CREATE OR REPLACE VIEW guild_effective_settings AS
 SELECT g.guild_id,g.version,g.updated_at,
 CASE WHEN s.guild_id IS NULL THEN g.settings ELSE g.settings || jsonb_build_object(
   'plan', CASE WHEN a.status='ACTIVE' AND a.expires_at>NOW() THEN a.tier_code ELSE 'FREE' END,
   'planExpiresAt',a.expires_at
 ) END AS settings
 FROM guild_settings g LEFT JOIN subscription_servers s ON s.guild_id=g.guild_id
 LEFT JOIN account_subscriptions a ON a.user_id=s.user_id;
COMMIT;
