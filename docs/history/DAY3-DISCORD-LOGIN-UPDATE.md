# Local Discord login update

The reported `DISCORD_UNREACHABLE` occurred after the OAuth token exchange, while reading Discord account details. The earlier catch handler combined network failures and unreadable responses under the same label, so those logs alone could not prove a DNS, TLS or database cause.

This update runs the local dashboard using Vinext's Node runtime, matching the local Node/Docker setup. It preserves the bot, API, dashboard routes and database. The Cloudflare plugin is used for builds or configured Cloudflare bindings; the unneeded Worker emulator no longer runs for this project's local dashboard.

Discord response handling now separates DNS failures, certificate problems, timeouts, unreadable JSON, unexpected redirects and expired tokens. Authentication requests reject redirects without forwarding credentials to another destination. Session and permission checks remain required.

The regression tests exercise a real local Vite Node server over HTTP, including OAuth state/cookies with simulated Discord responses, session loading, concurrent settings/catalog reads, PostgreSQL prefix save/re-read, fresh permission checks, owner-only Plan Maker and error responses. Live Discord login on the user's Windows PC remains a final user check; no real Discord credentials are used in these tests.

For an existing installation, stop Prix, replace the project files with this ZIP's contents, retain .env and node_modules, and run node server.js. No dependencies were changed. Look for `Dashboard runtime: Node.js (local mode)` in the terminal.

Runtime references: [Vinext documentation](https://github.com/cloudflare/vinext), [Cloudflare request options](https://developers.cloudflare.com/workers/runtime-apis/request/).
