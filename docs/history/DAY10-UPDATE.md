# Prix Day10 update

Day10 applies the requested command cleanup and adds the new utility, fun and games commands. The active catalog is **604 executable actions** across 24 categories. The count is lower than the old 615 target because the requested AFK, text conversion, ticket-panel list and old Games puzzle actions were removed; no removed action is registered by the bot.

## Added

- Fun: kill and shoot (non-graphic SFW reaction text), 8ball, ratewaifu, howsimp, howgay, pickup, random banner/PFP and facts.
- Games: Connect4, coinflip, quiz, Truth or Dare, Word Chain, Unscramble, Wordle and Match Challenge. Match Challenge is a safe memory matching prompt; it does not use wagers.
- Utility: translate, weather, suggest, emoji list, shorten, calculator and persistent timer.
- Roles: `/roles permissions` applies add/remove/set permission changes to a manageable role. The actor, Prix hierarchy and Administrator grants are checked.

## Contact and email

`/contact` now allows a signed-in Discord user to submit query/help, report or feedback with a reply email. The old verification-code gate applies only when a user opts into product updates. Requests are stored in `support_requests` before email is queued. A unique reference ID prevents double submission. The owner inbox displays reports, queue state and delivery failures. Configure `BREVO_API_KEY`, verified `BREVO_SENDER_EMAIL` and `SUPPORT_EMAIL`; provider errors remain visible in `/owner/email`.

## Dashboard

Plan Maker includes category presets, selected-category bulk access/customization/cooldown/daily-use controls, source-tier copy and undo. Individual command overrides are collapsed until opened. Every route has a Back control. Owner-only View as can preview Owner, Normal user or Visitor; preview mode is enforced by server-side session checks and cannot open owner routes.

## External services

Weather uses Open-Meteo geocoding/forecast; translation uses the MyMemory API; shorten uses is.gd. Each request has input limits, HTTPS/redirect restrictions where applicable and a timeout. Do not send passwords, tokens or private text to external tools.

## Validation

- Dashboard `npm run build`: passed.
- Bot routing and registry tests: 46 passed.
- Catalog: 604 unique actions, no removed IDs, compact slash groups remain within Discord option limits.
- Live Discord, Brevo delivery and external provider uptime still require testing with your own `.env` and test server.
