# Prix Day9

Day9 extends the existing bot/API/dashboard and uses the existing Docker data volumes.
No new paid provider or secrets are required.

## Scope and command count

There are **604 executable catalog actions**, up from 512. The **103 additions** are:

| Dashboard category | Slash group | New actions |
|---|---|---:|
| Utility | tools | 10 |
| Fun | react | 24 |
| Games | play | 23 |
| Economy | market | 20 |
| Economy | expedition | 12 |
| Moderation | modtools | 6 |
| AutoMod | shield | 8 |

This count includes game controls, preferences and configuration actions; it is not
604 separate game types or slash roots. Discord registers 41 roots, each with bounded
subcommands. These additions are not a claim that every item in the original 604-item
wishlist is finished: music, temporary voice automation, advanced verification and other
integrations are still listed in docs/IMPLEMENTATION-STATUS.md.

## New behavior

- Economy prefix and slash replies now appear in the invoking server channel.
- Date/day/calendar/timezone/countdown, Google search link, mail draft, own nickname.
  Existing reminder and channel-information functions have short prefix routes.
- SFW anime reaction images from the fixed waifu.pics SFW endpoint, with bounded request
  timeout and an explicit image-unavailable response. No NSFW endpoint or fallback.
  External content is not bundled or licensed by this project; provider availability and
  classification are external. Opt-out blocks targeted reactions; kiss/lick/cuddle/roast
  require the recipient to opt in. Text humour is original and non-graphic.
- Solo or joinable multiplayer trivia, word/number guesses, XO, RPS, flags, typing,
  word-reveal games and first-type/first-tap. Word-reveal games show letters/miss counts,
  with no depiction of injury. Scores, rounds, moves, guesses and expiry persist.
- XO board buttons, Join/Refresh controls and first-tap button. Stale round IDs are
  rejected; access/module/command/tier checks apply again to every command and button.
  Multiplayer RPS choices use private slash replies until both players choose.
- Marketplace with fixed shop prices, escrow listings, atomic point/item transfer,
  inventory, buyback, crafting, salvage, wishlist and ledger. Twenty items total,
  including fifteen new materials/cards/crafted collectibles. No wagers, cash-out,
  purchasable currency or random paid rewards.
- Free gathering at forest/coast/cavern destinations. Sixty-second persistent cooldown
  per activity, creature discovery and one five-gather daily quest (UTC) worth 50 points.
- Temporary bans persisted before Discord action, marker-checked auto-release roughly
  every 15 seconds, one-minute retry after provider errors. Manual replacement bans
  with a different reason are preserved. Permission/hierarchy/protected-role checks apply.
- Owner-only text-channel reset, with a one-use 60-second preview token. It does not
  recover messages. Clone and delete cannot be atomic with Discord; if deletion fails,
  both channels remain for manual review. No server-wide deletion command is included.
- Owner-only reversible @everyone Send Messages lockdown, max 50 normal text channels.
  Snapshot is committed before Discord writes. Restore retains the snapshot on failures.
  It is not a full anti-raid system; explicit role/member allows can bypass @everyone.
- Burst/duplicate detection honors staff and AutoMod exemptions. Configuration persists;
  rolling detection windows are bounded memory and reset on restart. Rules synchronize
  on other processes within ten seconds. Existing words/links/invites/caps filters remain.

## Limits and integration details

Max balance 10,000,000 earned points; max 100 units/item/account; max 20 open listings/member.
Listings reserve inventory and do not expire automatically: sellers cancel them explicitly.
Cancelling may require inventory space. Games allow 10 players, or two for XO/RPS. No wagers.
The quiz/flag bank is small and local; this is an initial arcade, not a large content service.
One round per channel prevents simultaneous overlapping games. Fast-game timing measures
accepted server requests, not equal network latency. Multiplayer hints disable scoring for
the round; only the creator can stop it. Completed rounds remain as the last channel state.

The mail command creates a mailto draft. It never sends mail from Discord. Google generates
a search URL and does not scrape or summarize Google. Channel info/reminders already existed.
The API and dashboard URLs/auth flow stay the same. The earlier Day8 CSP was narrowed to
framing/object/base protections so it does not block legitimate hydration/inline styling.
The production build command now works without a Bash-only wrapper on Windows.

Migrations 011 and 012 add listing/tempban tables and grant the new action IDs once to
standard tiers. Existing user data is not reset. Custom tiers stay under owner control.
Back up PostgreSQL separately; the bot's configuration snapshots are not database backups.

## Verification

Build and TypeScript checks passed. API/bot/core suites passed (69 tests). Full regression
passed 590 tests with one optional Worker-runtime skip. A subsequent targeted Day9 run
passed 114 tests including the 103 new command handlers, atomic market behavior, shared
recipe rollback, gathering cooldowns, scoring, permissions, prefix reply location, ban release,
confirmation-token reuse and stale/unauthorized game buttons. Discord, anime-image and mail
provider calls are mocked in tests; these are not live Discord/provider/load-test guarantees.

Sources used for API behavior: Discord guild/ban and permission documentation:
https://docs.discord.com/developers/resources/guild
https://docs.discord.com/developers/topics/permissions
