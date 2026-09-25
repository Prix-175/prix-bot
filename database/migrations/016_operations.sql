BEGIN;
CREATE TABLE IF NOT EXISTS service_heartbeats (
 service text PRIMARY KEY CHECK(service IN ('bot','worker')),
 checked_at timestamptz NOT NULL DEFAULT NOW(),
 details jsonb NOT NULL DEFAULT '{}'::jsonb
);
COMMIT;
