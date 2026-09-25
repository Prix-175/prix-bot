-- Local no-money checkout records. Real payment/provider records do not belong in this table.
BEGIN;
CREATE TABLE IF NOT EXISTS checkout_sandbox_orders (
  id uuid PRIMARY KEY,
  actor_lookup text NOT NULL,
  guild_lookup text NOT NULL,
  encrypted_details text NOT NULL,
  promo_lookup text,
  status text NOT NULL DEFAULT 'PENDING' CHECK(status IN ('PENDING','SIMULATED','FAILED','CANCELLED')),
  event_lookup text UNIQUE,
  created_at timestamptz NOT NULL DEFAULT NOW(),
  expires_at timestamptz NOT NULL,
  settled_at timestamptz,
  access_expires_at timestamptz
);
CREATE INDEX IF NOT EXISTS checkout_sandbox_actor_idx ON checkout_sandbox_orders(actor_lookup, created_at DESC);
CREATE INDEX IF NOT EXISTS checkout_sandbox_retention_idx ON checkout_sandbox_orders(created_at);
COMMIT;
