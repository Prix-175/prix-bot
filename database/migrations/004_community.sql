BEGIN;
CREATE TABLE IF NOT EXISTS community_records (
 id UUID PRIMARY KEY, guild_id TEXT NOT NULL, category TEXT NOT NULL, owner_id TEXT NOT NULL,
 title TEXT NOT NULL DEFAULT '', body TEXT NOT NULL DEFAULT '', state TEXT NOT NULL DEFAULT 'active',
 data JSONB NOT NULL DEFAULT '{}', due_at TIMESTAMPTZ, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(), updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS community_records_scope_idx ON community_records(guild_id,category,owner_id,created_at DESC);
CREATE INDEX IF NOT EXISTS community_due_idx ON community_records(due_at) WHERE category='reminders' AND state='active';
CREATE UNIQUE INDEX IF NOT EXISTS community_tag_name_idx ON community_records(guild_id,LOWER(title)) WHERE category='tags';
CREATE TABLE IF NOT EXISTS community_votes (record_id UUID REFERENCES community_records(id) ON DELETE CASCADE, user_id TEXT NOT NULL, choice INTEGER NOT NULL, PRIMARY KEY(record_id,user_id));
CREATE TABLE IF NOT EXISTS community_comments (id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY, record_id UUID REFERENCES community_records(id) ON DELETE CASCADE, user_id TEXT NOT NULL, body TEXT NOT NULL, created_at TIMESTAMPTZ NOT NULL DEFAULT NOW());
CREATE TABLE IF NOT EXISTS member_xp (guild_id TEXT NOT NULL,user_id TEXT NOT NULL,xp BIGINT NOT NULL DEFAULT 0,last_award TIMESTAMPTZ NOT NULL DEFAULT NOW(),PRIMARY KEY(guild_id,user_id));
CREATE INDEX IF NOT EXISTS member_xp_rank_idx ON member_xp(guild_id,xp DESC);
CREATE TABLE IF NOT EXISTS community_events (id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,guild_id TEXT NOT NULL,action TEXT NOT NULL,target_id TEXT,metadata JSONB NOT NULL DEFAULT '{}',created_at TIMESTAMPTZ NOT NULL DEFAULT NOW());
CREATE INDEX IF NOT EXISTS community_events_guild_idx ON community_events(guild_id,created_at DESC);
CREATE TABLE IF NOT EXISTS command_daily_usage (guild_id TEXT NOT NULL,user_id TEXT NOT NULL,command_id TEXT NOT NULL,day DATE NOT NULL,uses INTEGER NOT NULL,PRIMARY KEY(guild_id,user_id,command_id,day));
CREATE TABLE IF NOT EXISTS billing_test_orders (id UUID PRIMARY KEY,guild_id TEXT NOT NULL,actor_id TEXT NOT NULL,mode TEXT NOT NULL CHECK(mode='TEST'),status TEXT NOT NULL CHECK(status='SIMULATED'),tier_id TEXT NOT NULL,amount_paise INTEGER NOT NULL,promo_code TEXT,created_at TIMESTAMPTZ NOT NULL DEFAULT NOW());
COMMIT;
