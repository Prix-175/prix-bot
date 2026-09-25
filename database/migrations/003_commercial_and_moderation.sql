BEGIN;
CREATE TABLE IF NOT EXISTS commercial_catalog (id BOOLEAN PRIMARY KEY DEFAULT TRUE CHECK (id = TRUE), version BIGINT NOT NULL DEFAULT 1 CHECK (version > 0), catalog JSONB NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW());
CREATE TABLE IF NOT EXISTS moderation_warnings (id UUID PRIMARY KEY, guild_id TEXT NOT NULL, member_id TEXT NOT NULL, moderator_id TEXT NOT NULL, reason TEXT NOT NULL, active BOOLEAN NOT NULL DEFAULT TRUE, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), cleared_at TIMESTAMPTZ, cleared_by TEXT);
CREATE INDEX IF NOT EXISTS moderation_warnings_member_idx ON moderation_warnings (guild_id, member_id, active, created_at DESC);
COMMIT;
