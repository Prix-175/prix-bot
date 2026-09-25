# Prix Day 5 — implementation update

**Shipped command catalog: 450 actions, 24 current dashboard categories, 28 top-level registrations including compatibility/help commands.** Day 4 had 225 actions in 15 categories. This update adds nine modules with 25 implemented actions each.

**The original 615-action atlas is not finished.** The 24 runtime categories are not a one-to-one match for the original 24 product categories: existing notes, reminders, polls and suggestions were already split into separate modules. `docs/ORIGINAL-615-PLAN.md` preserves the actual plan; it is a specification, not a list of implemented handlers. No placeholder handler is counted as working. See `docs/IMPLEMENTATION-STATUS.md` for outstanding areas.

## New modules

| Module | Implemented scope |
|---|---|
| Server management | Text/category/voice channel creation, topic/name/parent settings, slowmode, thread controls, invite management and channel information |
| Embeds & announcements | Persistent templates, title/description/color/author/footer/media, fields, link buttons, validation, import/export, preview and immediate channel publishing |
| Games & puzzles | Persistent arithmetic, number, word and encoding puzzles; answers, hints, attempts, expiry and leaderboard |
| Economy & collectibles | Daily/weekly/work points, fixed-price cosmetics, inventory, equip, gift, transfers, donations and ledger; no cash value or wagering |
| Events & community | Draft/publish, dates, descriptions, RSVP/capacity, attendee lists, locations, search, history and channel announcements |
| Productivity & study | Private tasks, deadlines, priorities, completion, study cards and persistent focus timers |
| Profiles & preferences | Per-server profiles, colors/media, interests, timezone, public/private visibility and export/delete |
| Knowledge & FAQ | Staff drafts, publishing, search, topics, featured articles, reference links, cloning and export |
| Analytics & insights | Stored command activity, errors, latency, moderation, tickets, community, XP and metric export |

All are integrated with slash/prefix routing, dynamic help, module toggles and Plan Maker. Embed module access defaults to Pro/Elite/Prime. Other new modules default to Free on the built-in tiers, and can be reassigned by the owner. Custom tiers keep their existing access until the owner enables new commands. The migration runs once and does not undo subsequent owner edits.

## Website and email

The supplied Prix logo is used in the public navigation, feature preview and owner area. The site uses its black/navy canvas, cyan highlights, violet and magenta accents across public and dashboard surfaces.

Brevo support includes authenticated contact/bug/feedback forms, email verification, private owner report inbox, automatic report acknowledgements, forwarding to `SUPPORT_EMAIL`, opt-in product update emails and unsubscribe. The sender and API key are only used in the API service. Discord OAuth remains the login mechanism; email verification does not bypass Discord or owner authorization.

Codes are six digits, HMAC-hashed in PostgreSQL, bound to the requesting Discord account, valid for ten minutes, limited to five guesses and rate limited. Reports are saved before mail is queued. Outbound requests have a timeout; temporary errors are retried through the PostgreSQL outbox, with bounded attempts. A crash after provider acceptance can cause a duplicate email; delivery is not claimed to be exactly-once. The owner queue shows pending/sent/failed/cancelled counts. `sent` means Brevo accepted the request, not proof of inbox delivery.

Stored report retention is 90 days; completed mail-job retention is 30 days; old verification challenges are pruned after two days while the configured mail worker runs. Verification codes never appear in application responses. Update sends require explicit owner confirmation and go only to verified, opted-in addresses; consent is checked again before delivery. One broadcast per hour, up to 1,000 subscribers per broadcast in this local version.

Brevo API/sender reference: [Send a transactional email](https://developers.brevo.com/reference/send-transac-email).

## Validation and limits

- Production build and TypeScript check pass.
- New module suite invokes all 225 new handlers with PostgreSQL-backed records and simulated Discord objects, and checks private-record access, staff denial, earning cooldowns, overdrafts and migration replay.
- Brevo is simulated in automated tests: request format, code hashing, scope, replay rejection, reporting, consent, queue retry and unsubscribe are covered. No actual email was sent during development.
- Existing API/OAuth/owner/guild isolation and prefix/settings regressions are covered against Node and Vite Node. Optional Worker emulator test is skipped.
- Live Windows startup, actual Discord role/channel permissions and real Brevo inbox delivery still need your local test. Automated tests are not a production load test or a promise of zero crashes.
- Focus timers persist their end time but do not send automatic DMs. Use `focus-status` or `focus-finish`. Events are stored Prix events, not synchronized Discord Scheduled Event objects.
- Analytics describe stored records only. Profile directory/economy aggregate reads are bounded to 1,000 records; exports have explicit bounds.
- This release does not add live payment collection. Existing checkout preview remains non-charging.

Use `START-DAY5.txt` for the short Windows steps and `docs/COMMANDS-DAY5.md` for exact command options.
