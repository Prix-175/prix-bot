BEGIN;
CREATE TABLE IF NOT EXISTS prix9_listings (
 id uuid PRIMARY KEY, guild_id text NOT NULL, seller_id text NOT NULL,
 item text NOT NULL, quantity integer NOT NULL CHECK(quantity BETWEEN 1 AND 100),
 price integer NOT NULL CHECK(price BETWEEN 1 AND 100000),
 state text NOT NULL DEFAULT 'open' CHECK(state IN ('open','sold','cancelled')),
 buyer_id text, created_at timestamptz NOT NULL DEFAULT now(), updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS prix9_listings_guild ON prix9_listings(guild_id,state,created_at);
CREATE TABLE IF NOT EXISTS prix9_tempbans (
 id uuid PRIMARY KEY, guild_id text NOT NULL, user_id text NOT NULL, actor_id text NOT NULL,
 marker text NOT NULL, expires_at timestamptz NOT NULL, state text NOT NULL DEFAULT 'pending',
 error text, created_at timestamptz NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS prix9_ban_active ON prix9_tempbans(guild_id,user_id) WHERE state IN ('pending','active','releasing');
CREATE INDEX IF NOT EXISTS prix9_ban_due ON prix9_tempbans(expires_at) WHERE state IN ('active','releasing');
COMMIT;
