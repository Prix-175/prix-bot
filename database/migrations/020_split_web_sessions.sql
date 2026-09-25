BEGIN;
-- Opaque browser sessions. Discord credentials remain inside encrypted cookies.
CREATE TABLE IF NOT EXISTS prix_web_sessions (
 token_hash TEXT PRIMARY KEY,
 cookies JSONB NOT NULL,
 expires_at TIMESTAMPTZ NOT NULL
);
CREATE INDEX IF NOT EXISTS prix_web_sessions_expiry_idx ON prix_web_sessions(expires_at);
CREATE TABLE IF NOT EXISTS prix_login_handoffs (
 code_hash TEXT PRIMARY KEY,
 challenge TEXT NOT NULL,
 cookies JSONB NOT NULL,
 next_path TEXT NOT NULL,
 session_expires_at TIMESTAMPTZ NOT NULL,
 expires_at TIMESTAMPTZ NOT NULL
);
CREATE INDEX IF NOT EXISTS prix_login_handoffs_expiry_idx ON prix_login_handoffs(expires_at);
COMMIT;
