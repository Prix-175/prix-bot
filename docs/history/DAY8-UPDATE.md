# Prix Day8

Updated 2026-09-12. This is a dashboard/security update on top of Day7; the bot
catalog and database model are unchanged.

## Dashboard changes

- The command-category drawer now contains every catalog category, has a search
  box, and uses its own scroll area so lower categories are reachable on short
  screens. Selecting a category keeps the drawer open and shows its ON/OFF state.
- Added a workspace-protection status strip: server-scoped Discord authorization,
  API proxying and private owner tools are visible without exposing secrets.
- Added more module icon coverage while retaining a safe fallback for future
  categories. The existing command and embed pickers continue to use the full
  catalog rather than a hard-coded short list.
- Development responses now include basic browser security headers. Production
  Vinext/Next responses include the same headers plus a restrictive CSP.

## API/security changes

- API trust-proxy handling is now explicit. `TRUST_PROXY=false` is the safe local
  default; enable it only when a known HTTPS reverse proxy overwrites forwarding
  headers.
- API responses send `nosniff`, `DENY` framing, no-referrer/permissions policy and
  no-store cache headers. Existing body limits, request IDs, validation, CSRF and
  rate limiting remain enabled.
- Owner catalog/command routes have API-side owner verification when
  `OWNER_USER_ID` is configured. The dashboard still performs the Discord OAuth
  and guild authorization checks first.
- Startup API verification now supplies the configured owner actor ID, so the
  protected owner catalog check works during the one-terminal launcher flow.

## Verification

- `npm run build` passed.
- `npm run test:services` passed (14 API, 47 bot, 8 core tests).
- `node --test tests/day3-connection.test.mjs` passed (32, 1 optional Worker skip).
- The full suite passed 475 tests with 1 optional Worker skip; one earlier run
  failed only because the test intentionally used a mismatched dashboard key,
  then passed after the startup check included the owner actor header.

The catalog remains **512 implemented actions in 24 categories**. The original
615-action wishlist is not silently counted as complete. Real billing remains
disabled and no payment credentials are included.
