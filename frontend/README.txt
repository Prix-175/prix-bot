STATIC WEBSITE — upload only frontend/dist contents to InfinityFree htdocs.
The ready-built website is INCLUDED in this package at frontend/dist.

From project root: npm ci, then npm run build:split.
Edit dist/prix-config.js to point at the public Render prix-web-api URL.
Frontend public config is a URL only; NEVER add tokens or keys here.
Existing dashboard components are reused; server routes are bundled separately
into gateway/dist/routes.mjs. The frontend build rejects server-only imports.
Next Link/navigation are small static routing shims; direct routes use .htaccess.

Authentication uses a single-use login handoff bound to a browser verifier.
The browser stores an opaque one-hour session in sessionStorage. Discord access
is kept server-side. Cookies are used only for top-level OAuth state navigation.
Sessions expire and can be revoked at logout; closing the tab loses its session.
Use the same HTTPS website origin throughout login. No third-party cookie setup.
The API checks owner/server permissions independently of browser UI controls.

Future changes: keep secrets and server imports out of frontend. If adding an
app page, update frontend/src/pages.ts. New API route files are auto-discovered
by scripts/build-split.js. If adding server-only pages, create a client view
backed by an authenticated API instead of importing server-only code here.
