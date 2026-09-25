# Day3 connection patch

This updates the existing bot, API and dashboard. No database reset or command migration is required beyond the existing idempotent launcher migrations.

Changes:

- Discord server-list checks share one in-flight request per session and cache parsed results for 15 seconds. Writes always require a fresh check. Permission-check failures never grant access or fall back to stale permission data.
- OAuth login first moves to the configured callback origin, preventing the 127.0.0.1/localhost state-cookie mismatch. Failed callbacks clear the old session and return a named error code.
- API failures distinguish Discord throttling, expired sessions, invalid API credentials, API downtime and invalid upstream responses. Logs contain error codes and correlation IDs, not secrets.
- API JSON is consumed inside the error boundary. Safe reads retry once after a temporary transport/5xx failure. Saves are not automatically replayed; ambiguous saves ask the user to reload before retrying.
- Dashboard handles temporary read failures, keeps the current draft after failed saves, and ignores obsolete settings responses after changing servers. Owner catalog requests use the same request handling.
- The one-terminal launcher waits for API database health and verifies the private service key before opening the dashboard. Docker uses a fixed internal API port with an explicit host port mapping.
- The project's .env takes precedence over stale values in a reused terminal. API localhost resolves to the published IPv4 loopback interface.
- Plan Maker links remain owner-only, and .env.example is included in the replacement archive.

Verification: the dashboard build and 204 automated tests passed. See tests/day3-connection.test.mjs for the regression cases and START-HERE-WINDOWS.txt for update steps. The built dashboard handler is tested with a real local HTTP API and a PostgreSQL engine (PGlite). Discord OAuth is simulated in automated tests; use your own Discord login for the final local Windows check. One optional full Worker-emulator test is skipped by default and enabled with PRIX_TEST_WORKER=true; that run could not be completed in this environment because network approval was cancelled. Windows Docker/Desktop and live Discord login have not been tested here.

References used while checking the runtime: [Cloudflare Workers fetch](https://developers.cloudflare.com/workers/runtime-apis/fetch/) and the installed [Vinext source/documentation](https://github.com/cloudflare/vinext). No runtime dependency upgrade is required for this patch.
