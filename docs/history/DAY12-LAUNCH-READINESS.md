# Day12 launch readiness

Use this checklist before sharing Prix outside a private test server.

## Local smoke test

- [ ] Docker Desktop is running.
- [ ] The working `.env` is beside `server.js` and contains rotated secrets.
- [ ] `BOT_TOKEN`, `CLIENT_ID`, `DASHBOARD_API_KEY`, `PRIX_DASHBOARD_API_KEY`, `OWNER_USER_ID`, `OWNER_ACCESS_KEY`, `OWNER_SESSION_SECRET` and PostgreSQL values are set.
- [ ] `node server.js` starts the database, Redis, API, bot and dashboard in one window.
- [ ] `http://127.0.0.1:5173/` loads and Discord OAuth returns to the dashboard.
- [ ] `/api/public/config` exposes only the intended public contact/legal values; it must never contain tokens or passwords.

## Discord QA

- [ ] Check `/help`, `!help`, category navigation, search and a full command usage view.
- [ ] Check `/setup` or the configured prefix + `setup` in a test guild.
- [ ] Check a member command and a moderator command with the correct and incorrect permissions.
- [ ] Check one enabled feature, one disabled feature and one labelled limited/in-development command.
- [ ] Confirm bot error messages do not echo tokens, database URLs or stack traces.

## Website and support QA

- [ ] Visit `/legal`, `/terms`, `/privacy`, `/refunds`, `/cookies`, `/acceptable-use`, `/beta`, `/security` and `/contact`.
- [ ] Test the beta notice Ignore and Contact us buttons.
- [ ] Submit a test support request for query, report, feedback, privacy, billing and security. Verify the configured support inbox receives it only after Brevo is configured.
- [ ] Confirm the owner-only catalog and tier tools are unavailable to a normal Discord user.
- [ ] Keep live billing disabled until provider webhooks, refunds, cancellation, age/eligibility rules, fraud controls and reconciliation are independently tested.

## Production hardening

- [ ] Use a managed PostgreSQL and Redis deployment with backups, TLS and restricted network access.
- [ ] Set `TRUST_PROXY=true` only behind a correctly configured trusted proxy; otherwise leave it false.
- [ ] Put the dashboard behind HTTPS and configure the exact Discord OAuth redirect URI.
- [ ] Configure Brevo sender/domain authentication and a monitored support mailbox.
- [ ] Replace local development URLs and operator placeholders before publishing policies.
- [ ] Arrange a separate security and legal review before accepting real payments or storing production member data.
