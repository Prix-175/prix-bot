PRIX DAY17 — PRODUCTION HOST STRUCTURE

Purpose: provide a reviewable single-host stack, separate from Windows development.
This is a template for an ALREADY provisioned, authorized Linux Docker host. It does
not open a hosting account, create an Oracle instance, attach billing or publish DNS.
Any age-restricted hosting/merchant account must be operated by a provider-eligible
adult/business. No borrowed-account workaround is part of this project.

HOST SERVICES
- PostgreSQL 17: durable source of truth, named production-only volume.
- Redis 7.4: cache/invalidation, 256 MB cap, no eviction of existing entries.
- API: private service credential, bounded DB pool, no direct public host port.
- Bot: persistent Discord Gateway; prefix/slash commands and bounded work queue.
- Worker: durable PostgreSQL email outbox + maintenance; no Gateway connection.
- Caddy: only published service (80/443), automatic HTTPS for configured API hostname.
- Dashboard: separate existing Cloudflare Worker build, same-origin auth/proxy routes.

Production .env is ROOT .env.production, copied from deployment/production/env.example.
It is separate from the working local .env. Use independent credentials and passwords.
APP_DB_PASSWORD is a URL-safe random string (32+ characters). The migrate service alone
uses the DB administrator; runtime uses prix_app without schema/role creation rights.
No database URL or Redis port is published to the internet.

After an operator configures DNS, host firewall, secrets and environment:
  node scripts/production.js check
  node scripts/production.js up
  node scripts/production.js status
The up command starts storage, applies migrations/grants, builds apps and starts Caddy.
No destructive reset/down -v command is included. Services restart unless explicitly stopped.
Slash command registration is explicit, because global registration changes real bot commands:
  node scripts/production.js deploy-commands
Use a separate test bot for local development; do not run two unsharded copies of the
same bot token against separate dev/prod databases.

Only Caddy ingress is published. Host operator must still restrict SSH, apply OS patches,
protect Docker access (Docker group is privileged), configure firewall and protect backups.
Caddy TLS needs correct public DNS and reachable challenge ports. TRUST_PROXY stays false;
for service-authenticated requests the API limiter uses the verified service/actor key.
Do not put an unauthenticated proxy in front of the API that accepts arbitrary actor IDs.
Public traffic never receives DASHBOARD_API_KEY; every dashboard guild request rechecks access.
Runtime app containers run as node, read-only, no added Linux capabilities. PostgreSQL/Redis
images manage their own storage user; they are not claimed to be sandboxed from the host.

BACKUP AND RECOVERY
  node scripts/backup.js init --production
  node scripts/backup.js create --production
  node scripts/backup.js status --production
  node scripts/backup.js verify backups/production/FILE.prixbak --production
init writes a dedicated encryption key to .env.production; it does not print it.
Backup uses pg_dump custom format streamed through AES-256-GCM. Keep the key separately.
verify first authenticates/decrypts the complete file to a private temporary directory,
then restores into a UNIQUE disposable database, queries core tables and drops that
scratch database. It NEVER overwrites the live database. Only verify trusted own backups.

Daily backup timer examples are included, NOT installed. An operator must set the actual
service user, node path, working directory, Docker access and schedule. Docker access is
privileged. Off-host copy is separate: copy encrypted .prixbak files to controlled storage;
keep an independent weekly copy and test recovery. This code does not assert a remote copy
exists, automatically upload to OCI/R2, delete old backups, or invent backup health.
Monitor free disk and retain enough space for temporary full restore drills. Until retention
is configured, archives accumulate. Restoring a LIVE service is a separately reviewed outage
procedure: stop writers, restore a new database, verify, switch credentials/target, restart.

MONITORING / CAPACITY
/owner/operations: heartbeat freshness, event-loop p95, memory, command queue counts,
mail pending/failed count and DB pool waiters. Guild Overview shows only guild-scoped usage.
Fresh means <45 seconds; missing/stale heartbeat is Unknown, never Online.
Host disk space, independent uptime probes, alerts and off-host backup age are operator tasks.
  npm run benchmark:queue
Only synthetic 10ms local tasks at 25/50/100/200 burst; NOT a Discord capacity benchmark.
Do not load-test real Discord by mass spam. Tune on staging with real command mixes and
measure ACK deadlines, errors, queue age and PostgreSQL load before capacity claims.

GROWTH
This release is one logical bot process, not a ready multi-shard deployment. Worker mail
rows use SKIP LOCKED; runtime global heartbeat keys assume one bot/one worker for launch.
Plan a coordinated sharding/rate-limiting migration when measured guild/event load requires
it. A single free VM is not high availability. Heavy media processing needs its own bounded
worker before adding expensive features; no image/music/AI throughput claim is made.

Sources used for implementation choices:
https://developers.cloudflare.com/workers/framework-guides/web-apps/nextjs/
https://caddyserver.com/docs/caddyfile/directives/reverse_proxy
https://www.postgresql.org/docs/17/app-pgrestore.html
