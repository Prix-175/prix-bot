> **Free beta deployment:** Start with `START-HERE.txt`. Manual Render Free Web Service uses `npm run start:render-free`; paid `render.yaml` is an optional alternative. Database must be hosted separately.

> **InfinityFree + Render edition:** Start with `DEPLOY-START-HERE.txt`. The full static frontend goes to InfinityFree; Render runs the web API, private API, bot and PostgreSQL. Render resources are PAID. No account has been deployed automatically. Existing local `node server.js` usage is retained.

# Prix v3 — Day22

Prix is a free-to-use Discord bot. This release adds quick ticket setup, persistent ticket controls, emoji filtering, and owner-configured raid/nuke protection.
Start with `START-DAY22.txt`; protection setup and practical limits are in `docs/DAY22-USAGE.txt`.
Billing code and saved commercial configuration are preserved but disabled.
Historical daily notes describe earlier releases.

Day17 added server Overview, mobile navigation, command
filters/pagination, safer draft navigation, an isolated mail worker, bounded command
execution, service telemetry, encrypted backup/restore-drill tools and separate production
Compose/Caddy templates. Real cloud deployment and live billing are not performed.

The earlier setup is retained in `START-DAY17.txt`. The exact comparison with both supplied PDFs, including
external setup and intentionally retained choices, is in `docs/DAY17-BLUEPRINT-MAP.txt`.

| Folder | What belongs here |
| --- | --- |
| `frontend/` | Static website entry, public API URL and InfinityFree build |
| `gateway/` | Render public API, login handoff and server-side sessions |
| `dashboard/` | Website pages, UI components, CSS and server-side OAuth/proxy routes |
| `backend/` | Private API, database access, settings, plans and support email |
| `bot/` | Discord commands, handlers, background workers and bot startup |
| `shared/` | Command metadata, argument rules and common settings used by all apps |
| `database/` | Existing PostgreSQL migrations |
| `scripts/` | Launcher, audit, encrypted backup and production helpers |
| `deployment/` | Separate host Compose/Caddy, restricted DB grants and backup timer templates |
| `tests/` | Integration and organization regression tests |
| `docs/` | File map, audit results and earlier release notes |

For an existing working setup: copy the existing `.env` beside `server.js`, run `npm install` once in this root folder, open Docker Desktop, then run `node server.js`.

`npm install` now installs dashboard, backend and bot dependencies together using npm workspaces. Each daily start still needs one command: `node server.js` (or double-click `START-PRIX.bat`).

Existing optional public support details in the root .env are unchanged. No database reset is required. Live payment collection remains unchanged and disabled in this build.
