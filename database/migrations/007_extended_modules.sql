BEGIN;
CREATE TABLE IF NOT EXISTS prix_member_state(guild_id text NOT NULL,user_id text NOT NULL,kind text NOT NULL,data jsonb NOT NULL DEFAULT '{}',updated_at timestamptz NOT NULL DEFAULT now(),PRIMARY KEY(guild_id,user_id,kind));
CREATE INDEX IF NOT EXISTS prix_member_kind_idx ON prix_member_state(guild_id,kind);
CREATE TABLE IF NOT EXISTS prix_event_rsvp(record_id uuid NOT NULL REFERENCES community_records(id) ON DELETE CASCADE,user_id text NOT NULL,created_at timestamptz NOT NULL DEFAULT now(),PRIMARY KEY(record_id,user_id));
CREATE TABLE IF NOT EXISTS prix_economy_ledger(id bigserial PRIMARY KEY,guild_id text NOT NULL,user_id text NOT NULL,amount integer NOT NULL,action text NOT NULL,created_at timestamptz NOT NULL DEFAULT now());
CREATE INDEX IF NOT EXISTS prix_ledger_member_idx ON prix_economy_ledger(guild_id,user_id,created_at);
COMMIT;
