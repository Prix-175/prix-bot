Day11: help pagination and complete usage, short/long poll options, and landing layout fixes. Start with START-DAY11.txt.

Prix Day10 includes the requested utility, fun, games, role-permission, dashboard bulk-plan and support inbox update. See START-DAY10.txt.

> **Day12 update:** start with `START-DAY12.txt`. 604 active executable catalog actions across 24 categories; 44 slash roots including the beta setup command. See `DAY12-UPDATE.md` for the audit and launch notes.

# Prix v3 Day 2

Prix v3 keeps the Dashboard, private configuration API, Discord gateway, PostgreSQL and Redis as separate runtimes in one repository. It now includes a private Plan Studio, a dynamic help center, and 105 working slash subcommands across seven categories.

## Fast Windows setup

Read `START-HERE-WINDOWS.txt` for the shortest checklist. After first-time configuration, the whole local stack starts from one Command Prompt:

```bat
node server.js
```

The launcher starts PostgreSQL and Redis, applies idempotent migrations, builds/starts the API and bot containers, deploys slash commands, then starts the Dashboard. Pressing `Ctrl+C` once safely stops every local runtime without deleting database volumes.

## First-time commands

```bat
npm install
copy .env.example .env
npm run generate:owner-secrets
notepad .env
node server.js
```

If you already have a working `.env`, keep it and add the new `OWNER_ACCESS_KEY`, `OWNER_SESSION_SECRET`, and `ENABLE_MESSAGE_FEATURES=true` values. `DASHBOARD_API_KEY` and `PRIX_DASHBOARD_API_KEY` must match exactly.

Open:

- Dashboard: `http://localhost:5173`
- Private owner page: `http://localhost:5173/owner`
- API health: `http://localhost:3100/health`

## Included today

- Seven grouped command categories: Utility, Information, Moderation, Roles, Tickets, AutoMod, and Fun.
- Exactly 15 implemented commands per category (105 total), plus top-level `/help`, `/ping`, and `/server` shortcuts.
- Searchable `/help query:` autocomplete and an interactive category menu containing purpose, syntax, permission, and live tier availability.
- Owner-key-protected `/owner` Plan Studio. It is intentionally absent from normal Dashboard navigation.
- Add, duplicate, edit, activate, schedule, and delete normal or seasonal tiers.
- Edit INR prices, feature limits, and each command/tier entitlement from a single matrix.
- Fixed 20% promo-code configuration with optional dates, redemption cap, and applicable tiers.
- Seed pricing from the supplied plan sheet: Pro ₹149/₹649/₹1,299; Elite ₹249/₹999/₹2,199; Prime ₹349/₹1,699/₹3,399.
- Server-side entitlement checks, module switches, role hierarchy checks, per-user cooldowns, error isolation, audit cases, privacy-safe metrics, and Redis cache invalidation.
- AutoMod blocked phrases, links, invites, caps, mentions, role/channel exemptions, and plan-based phrase limits.
- Tickets stored in PostgreSQL with open/close/claim/member/priority/subject/reopen/list/stat operations.

Random fun commands are strictly no-stakes: they do not accept wagers, real money, paid rewards, cash-out, or pay-to-win boosts. The playful `rate` command rejects people, bodies, and appearance.

## Private owner security

`/owner` requires a long key stored only in `.env`. A correct key creates an eight-hour signed HttpOnly, SameSite=Strict session. All catalog reads and writes are checked again on the server; hiding a button is never treated as authorization.

This is appropriate for private local development. Before a public launch, replace the shared owner key with Discord OAuth2, an owner-ID allowlist, CSRF protection, production secrets management, and operational monitoring.

## Billing boundary

`billingEnabled` is hard-locked to `false`. The current screen configures tiers, prices, limits, and promos but cannot collect money or grant a paid plan. Production billing should be added only with an eligible merchant account, signed provider webhooks, idempotency, receipts/refunds, and adult/guardian oversight where account rules require it. A screenshot or browser success page must never unlock access.

## Repository layout

```text
prix-v3/
├─ app/                    Dashboard, private owner UI, server-only proxies
├─ services/api/           Validated settings/catalog API and audit writes
├─ services/bot/           Discord commands, caches, AutoMod and metrics
├─ packages/core/          Shared command/catalog/settings contracts
├─ database/migrations/    Idempotent PostgreSQL schema
├─ server.js               Cross-platform one-terminal launcher
├─ docker-compose.yml      PostgreSQL, Redis, API, bot and migrations
└─ START-HERE-WINDOWS.txt  Beginner setup checklist
```

## Verification

```bat
npm run lint
npm run test:services
npm run build
```

The delivery was checked with syntax validation, lint, a verified Dashboard production build, and 22 automated tests. A live Discord/Docker smoke test still needs your own token and local Docker engine.

## Important notes

- Never share or upload `.env`, `BOT_TOKEN`, the owner key, session secret, API key, or database password.
- Keep Message Content Intent enabled in Discord Developer Portal while prefix commands or AutoMod message inspection are enabled.
- A personal PC is suitable for development and early private trials, not as a production database for large servers. Use managed PostgreSQL/Redis, backups, object storage, and sharding before scale.
