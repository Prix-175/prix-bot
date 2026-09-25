# Prix Day2 command and dashboard patch

This edits the existing Day2 project, using the Sites skill to preserve its framework and build path. It is not a new architecture or a production-complete release.

## Fixed

- The old message handler connected only ping/help/server. All 105 catalog commands now have a typed prefix route to the same execution and authorization path as slash commands.
- /create role and p!create role are aliases of roles.create; they share tier checks, switches and cooldowns with /roles create.
- Missing arguments, ambiguous short names, missing permissions, disabled modules/commands and tier locks return actionable errors.
- Early slash acknowledgement and safe reply/edit handling reduce response failures. See [Discord's interaction response deadline](https://docs.discord.com/developers/interactions/receiving-and-responding).
- Role creation/copy grants zero additional permissions. Allowed self-role management still checks the target role hierarchy; moderation self-target protection remains.
- Windows launcher runs the installed Vite entrypoint directly with Node, avoiding npm.cmd spawning. It stays single-terminal and binds the local dashboard to loopback. See [Node child-process documentation](https://nodejs.org/api/child_process.html).
- Redis publisher errors are handled; catalog outages do not restore permissive defaults. AutoMod rule writes use optimistic version checks; failed cache notifications no longer report a saved rule as failed.
- Ticket claims use conditional updates; unclaim cannot reopen closed tickets; removal protects the opener, bot and staff.

## Dashboard

- Purple/blue category-first control center; 7 categories and 105 command entries.
- Per-command switches, cooldowns, prefix aliases, channel/role allowlists and embed title/colour/footer overrides stored in existing guild settings JSONB.
- Inline editors include purpose, syntax, typed arguments, required Discord permission and current tier status.
- Category configuration stays on the same page. Prefix and default embeds have an appearance screen.
- Save/reload/discard, unsaved-change warning, validation errors and responsive layouts.
- Discoverable private Plan Maker: tier/pricing edits, bulk allow/block shown commands, seasonal dates and fixed 20% promo configuration.
- Owner session required server-side for settings and catalog routes; no fake saves when the API is missing. Cross-origin mutations rejected. Local owner login is rate-limited.
- FREE cannot be removed through the UI; saved tier codes cannot be renamed there to avoid orphaning server assignments.

## Verification and boundaries

- Automated routing coverage for all 105 definitions, handler smoke tests for 30 Utility/Fun commands, mocked prefix/slash role creation, permissions/tier/allowlist checks, response decoration, API persistence/validation, and built-dashboard owner-session/CSRF/proxy tests.
- Full dashboard build validated. No live Discord account, PostgreSQL/Redis containers or Windows runtime were used here. Test in a private guild before wider use.
- Plain tsc --noEmit reports missing starter Cloudflare ambient types (cloudflare:workers, Fetcher and D1Database); the supported dashboard build succeeds. Generated platform types are not included.
- Payments, OAuth customer login, payment entitlement granting, ticket panels/transcripts/auto-close and self-role panels are not implemented by this patch.
- Commercial limits other than blockedWords remain reserved configuration. This does not implement all 615 proposed commands.
- Production work remains: concurrency/load testing, bounded caches, durable jobs, audit/action reconciliation, public authorization, monitoring and recovery/backups.

See START-HERE-DAY2-FIX.txt for the short Windows upgrade steps. Keep your existing environment, installed dependencies and Docker volumes.
