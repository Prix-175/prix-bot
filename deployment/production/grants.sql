-- Migrations use the admin account; runtime apps cannot create/drop schema or roles.
\getenv app_password APP_DB_PASSWORD
SELECT 'CREATE ROLE prix_app LOGIN' WHERE NOT EXISTS (SELECT FROM pg_roles WHERE rolname='prix_app') \gexec
SELECT format('ALTER ROLE prix_app PASSWORD %L', :'app_password') \gexec
REVOKE CREATE ON SCHEMA public FROM PUBLIC;
GRANT CONNECT ON DATABASE prix TO prix_app;
GRANT USAGE ON SCHEMA public TO prix_app;
GRANT SELECT,INSERT,UPDATE,DELETE ON ALL TABLES IN SCHEMA public TO prix_app;
GRANT USAGE,SELECT ON ALL SEQUENCES IN SCHEMA public TO prix_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT,INSERT,UPDATE,DELETE ON TABLES TO prix_app;
ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT USAGE,SELECT ON SEQUENCES TO prix_app;
ALTER ROLE prix_app SET statement_timeout = '15s';
ALTER ROLE prix_app SET idle_in_transaction_session_timeout = '30s';
