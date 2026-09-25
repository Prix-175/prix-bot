# Prix v3 — Day6 update

Day6 is intentionally a dashboard-only polish pass. The existing bot/API
architecture, guild isolation, Discord auth and database migrations remain
unchanged.

## Dashboard changes

- Redesigned `/servers` workspace cards with Prix branding, connected/available
  state pills, member/online/status metrics, server ID and clear Manage/Add
  actions.
- Added a collapsible, animated command-category drawer in the dashboard
  sidebar. It opens and closes without changing the selected guild.
- Reworked Embed editor selection into category-first navigation with command
  counts, a live catalog badge and a compact command selector.
- Upgraded Message Studio preview with:
  - Discord and Showcase preview modes
  - content, field and button usage meters
  - local animated counter/timer panel
  - live status chrome and Prix visual language
- Added the Prix logo to the dashboard wordmark and server workspace area.
- Added min-width/overflow safeguards for the sidebar, workspace, selector and
  fixed save bar.

## Verification

- TypeScript check: passed.
- `bash scripts/build-verified.sh`: passed.
- No secrets or `.env` files are included in the release archive.

## Scope note

This release does not add or remove commands and does not change tier or
payment logic. The existing Day5 catalog and command behavior are retained.
