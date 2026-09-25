# Prix Day7

Updated on 2026-09-12. Extends Day6; existing architecture, authentication routes,
service URLs, owner isolation, Brevo support and single-terminal launcher retained.

## Delivered

- `!help` / `!commands` work as universal help shortcuts when prefix commands are enabled,
  even if the server prefix is `p!`. Other commands keep the saved prefix.
- Help pages use bounded embeds, Previous/Next navigation, category selection and search.
  A plain-text prefix fallback handles missing Embed Links permission. Menu clicks acknowledge
  before loading the catalog. Command examples use each command's own syntax.
- Owner Plan Maker -> Promo codes accepts an integer discount from 1% through 100%.
  UI, TypeScript model, API validation and checkout quotation all use the saved percentage.
  Existing 20% codes are unchanged. Invalid stored percentages cannot be priced.
- 62 new command actions: AFK (8), custom responses (12), configuration snapshots (8),
  self-role panels (13), scheduled announcements (10), ticket panels (11).
- 512 catalog actions in 24 dashboard categories, exposed through 30 grouped slash commands
  plus the existing help/ping/server/create roots. `Deployed 34` is expected, not 512 roots.
- Every new action appears in the command catalog, per-category switches, Help, embed selection
  and the owner tier command-access editor. New actions are initially enabled in standard tiers;
  custom tiers are unchanged. The one-time migration preserves existing choices for old actions
  and does not re-enable later owner edits on restart.

## Runtime behavior

AFK data expires after seven days. Ordinary messages can clear it automatically; commands do not.
Custom responses use exact prefix triggers and safe text variables (`{{username}}`, `{{user}}`,
`{{server}}`); no code evaluation or external URL fetching. Built-in commands and aliases are reserved.

Self-role panels accept editable roles without server-wide permissions, excluding configured staff
roles and roles with privileged channel overrides. Each click checks the stored panel, message ID,
guild, current role, command switch and tier access. Buttons toggle one role. Publish again after
appearance changes; disabling/deleting a panel makes old buttons unusable immediately after the
current settings cache refresh. Existing roles/tickets are not removed when a panel is deleted.

Ticket panels open private tickets through the shared ticket-opening function. Per-member database
locking prevents simultaneous opens from bypassing the open-ticket limit. Discord channel creation
and database commits cannot form one atomic transaction; live permission/network errors still need
operational monitoring. This release does not promise zero crashes or guaranteed latency.

Backups are intentionally scoped settings snapshots: prefix, accent color, footer, timezone and
module switches. They do not include credentials, messages, users, command designs or database data.
Restore checks configuration version and preserves billing entitlements. Keep separate database backups.

Announcements are durable one-time channel jobs, checked roughly every 15 seconds. Delivery rechecks
creator permissions, channel access, tier entitlement and command overrides. Uncertain/interrupted
sends become failed for manual review rather than automatically repeating a potentially delivered
message. Finished records are pruned after 90 days. No recurrence engine is included.

Limits: custom responses 100/server; snapshots 25/server; announcement records 100/server;
role/ticket panel count follows the selected tier's rolePanels/ticketPanels setting, up to a service
cap of 250; up to 20 safe roles/panel. Per-action daily-use/cooldown policies continue to apply.

## Database changes

009_day7.sql adds expiring AFK state and custom-trigger/schedule indexes.
010_day7_catalog.sql adds new action IDs to existing standard tiers once.
Existing PostgreSQL/Redis Docker volumes are reused; no database reset is required.

## Verification

Production dashboard build and TypeScript check passed. Local service/core and PostgreSQL-compatible
regression suites cover help size/pagination, prefix routing, promo ranges and rounding, all 62 new
handlers, staff restrictions, cross-server IDs, entitlement checks, safe restore, role buttons,
AFK persistence, announcement restart behavior and one-time migrations. Discord APIs are mocked
in automated tests; this is not a live Discord or live-payment verification.

## Remaining work

The original 615-action plan is still a specification, not a completed catalog. Music/provider
integrations, temporary voice automation, verification, advanced anti-raid, recurring workflows,
multiplayer adventures and other entries remain in docs/IMPLEMENTATION-STATUS.md. No placeholder
handlers are counted as finished. Real payment collection remains disabled.
