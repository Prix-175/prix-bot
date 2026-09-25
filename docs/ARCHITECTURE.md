# Prix v3 architecture

## Runtime boundaries

- **Dashboard**: React/Vinext UI. Browser requests only its same-origin API route; service credentials never enter browser JavaScript.
- **API service**: validates settings, uses optimistic version checks, writes PostgreSQL audit events, and publishes cache invalidations.
- **Discord bot**: consumes guild settings, serves slash commands and optional prefix commands, batches privacy-safe metrics, and isolates command failures.
- **Background worker**: processes durable PostgreSQL mail jobs separately from API requests, cleans expired synthetic receipts and optionally applies operator-configured aggregate retention, and reports heartbeats.
- **PostgreSQL**: source of truth for durable configuration, tickets, audit events, and aggregated command metrics.
- **Redis**: optional low-latency invalidation channel. If unavailable, the bot safely falls back to the short database-backed cache TTL.

## Live settings update

1. An administrator edits one category page and clicks **Save changes**.
2. The dashboard's server-only route authenticates to the API.
3. The API validates the full settings document and checks its version inside a database transaction.
4. PostgreSQL commits settings and an audit event together.
5. The API publishes the guild ID to Redis.
6. Every bot process evicts that guild's cache; the next command reads the new prefix, modules, appearance, and policy values.

## Reliability rules

- Slash commands are the default; prefix commands can be disabled to avoid the privileged Message Content intent.
- Cooldowns are per guild, member, and command—never a global server sleep.
- Commands use one failure boundary and return a request ID; a command error does not stop the process.
- Fatal process errors exit after graceful cleanup so Docker or a production supervisor can restart the service.
- Queries are parameterized, API bodies are size-limited, credentials are redacted from logs, and settings use optimistic concurrency.
- Message bodies and private conversation content are not stored in analytics.

## Scaling path

The local launcher retains the same development database volumes. Day17 adds a separate production Compose/Caddy template and encrypted backup/restore-drill tools; deployment, off-host copies and recovery drills must be verified on the actual host. Production growth should add a managed PostgreSQL service, managed Redis, separate bot shards/workers, connection pooling, object storage for ticket transcripts, monitoring, and automated backups. A personal PC or external hard drive is not a production database or reliable backup.

## Billing boundary

Billing is intentionally off. Plans are represented as server entitlements. The explicitly marked private owner test grants temporary access without money. Future live access must be granted only after a supported merchant provider's signed webhook is verified and processed idempotently. Screenshots or client-side payment success messages must never unlock a tier.

## Day17 operational boundaries

- Server Overview exposes own-guild counts/activity plus limited bot health. Global resource and mail queue information requires owner authorization at both dashboard and API.
- Slash replies are deferred before command work. A bounded queue caps concurrent commands and pending jobs; a per-guild cap lets other guilds make progress. Running work retains its slot until completion; queue wait timeout never releases an active task early.
- PostgreSQL outbox remains authoritative. Redis failure does not erase jobs or plans. The separate worker shares existing leasing/retry behavior; provider delivery is not guaranteed by an accepted API request.
- Runtime production DB role can read/write app tables but cannot create roles or schema. Administrator credentials are used by migrations and backup tooling only.
- One logical bot and worker are supported in the launch template. Sharding, active-active replicas, remote backup automation and live merchant billing require further verified deployment work.
- Full blueprint decisions and pending external operations: `DAY17-BLUEPRINT-MAP.txt`.
