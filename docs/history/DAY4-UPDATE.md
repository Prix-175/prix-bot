# Prix v3 Day4

This updates the existing Day3 project. No command categories or dependencies were added. The 15 categories and 225 command definitions remain in place.

## Changes
- Public Prix landing page, purple/blue styling, navigation, account switch, footer and contact/legal routes.
- Public plan comparison reads the saved owner catalog: active tiers, saved period prices, command counts, per-category availability, response customization and AutoMod word limits. No promo codes or unpublished legal drafts appear publicly.
- Owner-only Website & test access section controls landing copy, community invite, contact email and legal drafts. Existing owner permissions remain enforced server-side.
- Account-specific server directory: installed Prix servers and eligible servers to add. Manage Server, Administrator, owner or explicitly delegated dashboard access is required. Approximate member/online counts come from Discord. These counts do not claim that the bot's Gateway connection is online.
- Discord login remembers a validated internal destination while preserving canonical localhost handling, encrypted sessions and CSRF state checks.
- Free setup: prefix, update channel, optional upgrade with No thanks, and exploration. Premium setup preview: prefix, update channel and exploration. Saved settings are version checked. Choosing Free does not overwrite an existing paid entitlement.
- Dashboard now groups Modules, Commands & help, Embed editor and Logs. Logs are restricted to the selected authorized guild.
- Embed editor has visual controls, manual template JSON validation, fields, banner/thumbnail URLs, content, authors/footers, accent, timestamp and supported buttons. Editing a visual value activates the template; Apply JSON updates the draft and Save changes persists it.
- Message customization denial no longer appears as an API-key failure. Unchanged templates compare structurally after PostgreSQL jsonb reorders keys, allowing prefix changes after a downgrade.
- Follow-up command responses receive the same custom template rules. Saved designs remain stored when a tier stops permitting them.
- Owner may activate a saved tier for 24 hours only on the configured TEST_GUILD_ID, with a fresh permission check and an audit entry. Expiry returns effective access to Free. Ordinary settings requests cannot grant/extend that entitlement.

## Deliberate limits
- No live payment gateway is connected. The owner-only checkout preview calculates saved prices and exactly 20% promo discounts, records an idempotent simulated order, charges nothing and grants no tier. Rs 10 minus 20% previews Rs 8; actual charge is Rs 0.
- Real merchant access must be handled by an eligible adult/business operator. Provider terms require merchant registration at 18 or above: https://razorpay.com/terms/ . This build does not provide a gateway signup or payment collection shortcut.
- Update channel selection is persisted. Automated Prix release announcements are not connected; existing moderation/community logs are separate.
- Operator legal text and contact information must be supplied in the private owner screen. Publishing drafts is explicit; generated interface pages do not certify legal compliance.
- Native Discord embeds expose an accent colour, not arbitrary embed background colours. Use a banner for designed imagery.
- The optional Cloudflare Worker emulator test is skipped. The default local Node dashboard runtime is retained.

## Validation
- Production build and TypeScript check passed.
- 58 existing bot/API/core checks, 4 targeted Day4 core checks, 128 PostgreSQL/community integration checks, and 33 dashboard/auth/connection checks passed (223 checks total).
- The dashboard regression suite uses the actual local Node HTTP server and PostgreSQL-compatible PGlite, with simulated Discord responses. It covers private server access, OAuth destination/state, CSRF, prefix save, template save and denial, JSON validity, owner test grants, preserved expiry, public catalog privacy, no-money checkout, API diagnostics and read/write retry behavior.
- Windows Docker Desktop, live Discord network access and interactive browser clicks on the user's PC were not exercised here. Follow START-DAY4.txt for that final check.

## Upgrade
Read START-DAY4.txt. Replace project files inside your current working folder, retain .env and node_modules, leave Docker Desktop running, and run node server.js. Existing named database volumes are preserved. No new credentials, migrations or npm install are required for this update.
