# Prix v3 delivery roadmap

## September 7 — foundation

- Separate dashboard, API, bot, shared core, PostgreSQL and Redis boundaries.
- Per-server live prefix, appearance and base module settings.
- Ticket, role and moderation settings grouped by category on one scrollable page.
- Health checks, cache invalidation, error isolation, audit trail and starter tests.

## September 8–11 — identity and commercial core

- Discord OAuth2 login, server ownership/permission checks and CSRF protection.
- Plan catalogue, entitlements, usage counters, grace periods and admin overrides.
- Select a supported merchant payment provider only after API/webhook and account eligibility are verified.
- Signed webhooks, idempotency, invoices/receipts, subscription state machine and billing audit events.

## September 12–18 — command systems

- Complete moderation, automod, roles, tickets, logging, utilities and announcements first.
- Add command permissions, cooldown policies, localization, response templates and Dashboard editors.
- Build games only as non-gambling entertainment with no cash-out or pay-to-win mechanics.

## September 19–23 — operations

- Bot sharding design, worker queues, transcript object storage, database indexes and backup/restore drills.
- Load tests, rate-limit tests, fault injection, metrics dashboards and alerts.

## September 24–27 — release candidate

- Test every command in a private test server with a command acceptance checklist.
- Remove or revise weak commands only after usage and test evidence.
- Security review, accessibility pass, privacy/terms pages, rollback plan and Prix v3 patch notes.
