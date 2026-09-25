BEGIN;

CREATE TABLE IF NOT EXISTS guild_settings (
  guild_id TEXT PRIMARY KEY CHECK (guild_id ~ '^[0-9]{17,20}$'),
  version BIGINT NOT NULL DEFAULT 1 CHECK (version > 0),
  settings JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS audit_events (
  id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
  guild_id TEXT NOT NULL,
  actor_id TEXT NOT NULL,
  action TEXT NOT NULL,
  target_type TEXT NOT NULL,
  target_id TEXT,
  request_id UUID NOT NULL,
  metadata JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS audit_events_guild_created_idx
  ON audit_events (guild_id, created_at DESC);

CREATE TABLE IF NOT EXISTS command_metrics_hourly (
  bucket_start TIMESTAMPTZ NOT NULL,
  guild_id TEXT NOT NULL,
  command_name TEXT NOT NULL,
  success_count BIGINT NOT NULL DEFAULT 0,
  error_count BIGINT NOT NULL DEFAULT 0,
  total_latency_ms BIGINT NOT NULL DEFAULT 0,
  PRIMARY KEY (bucket_start, guild_id, command_name)
);

CREATE INDEX IF NOT EXISTS command_metrics_guild_bucket_idx
  ON command_metrics_hourly (guild_id, bucket_start DESC);

COMMIT;
