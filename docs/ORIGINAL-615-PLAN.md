# PRIX — SaaS Command Atlas & End-to-End Roadmap

Prepared for Siddharth • Planning version 2 • 7 September 2026

**Scope:** 24 feature categories, 6 shared platform systems and **615 planned command actions/subcommands**. Prices and exact numeric quotas are intentionally blank: the product owner will decide them later. This document defines what can be limited and where each tier should unlock depth.

> This is a product specification, not a promise to clone proprietary code. It combines common, documented Discord-bot patterns with original Prix workflows. Unsafe wagering/casino mechanics, destructive server-nuke behavior, paid randomness and unlicensed lyric reproduction are intentionally excluded.

## 1. Product rule

```text
FREE  = useful core behavior + starter limits + presets
PRO   = customization + higher quotas + scheduling
ELITE = advanced automation + teams + exports + analytics
PRIME = highest quotas + organization tools + API + white-label options

PRICES: decided separately by product owner
NUMERIC_LIMITS: decided separately in plan-catalog
SUBSCRIPTION_SCOPE: one paid entitlement belongs to one Discord server
PLAN_PERIODS: monthly / six-month / yearly
PLANS_ARE_CUMULATIVE: Prime includes Elite, Elite includes Pro, Pro includes Free
```

Do not lock essential server safety behind payment. Manual moderation, permission checks, basic anti-spam and privacy/delete controls remain usable in Free. Monetize scale, automation, customization, storage, analytics, team access and expensive providers.

## 2. Six shared platform systems

```mermaid
flowchart TD
  P(("PRIX SaaS"))
  P --> F1["F1 Runtime: registry, router, guards, cooldowns"]
  P --> F2["F2 Data & Jobs: tenant DB, scheduler, backups"]
  P --> F3["F3 UI: embeds, components, previews, locales"]
  P --> F4["F4 Integrations: providers, quotas, cache, retries"]
  P --> F5["F5 Dashboard & Billing: OAuth, RBAC, entitlements"]
  F5 --> F6["F6 Operations: health, metrics, CI, privacy, incidents"]
```

| System | Owns | Must be finished before |
|---|---|---|
| F1 Runtime | One command contract, slash/prefix adapters, permissions, hierarchy, cooldowns, feature flags | Any category command |
| F2 Data & Jobs | Guild isolation, migrations, durable jobs, leases, revisions, backups | Cases, reminders, tickets, temp roles, billing |
| F3 Shared UI | Embed themes, buttons, selects, modals, pagination, live preview, localization | Dashboard editors and polished responses |
| F4 Integrations | HTTP safety, provider adapters, quotas, caching, retries, circuit breakers | Weather, feeds, music, media, AI |
| F5 Dashboard & Billing | Discord OAuth, server picker, Manage Guild checks, RBAC, plans, subscriptions, usage meters | Paid beta |
| F6 Operations | Structured logs, health, metrics, alerts, CI, backups, privacy/delete flows, incident tools | Public launch |

## 3. Screenshot-style module and command editor

Every category appears as a dashboard module card with: icon, name, short description, enable switch, plan badge, usage meter, health badge and Settings button. A module may be Free while advanced settings inside it carry Pro/Elite/Prime badges.

Every command row supports:

- Enable/disable per server.
- Allow/deny roles, users and channels.
- Cooldown, concurrency and per-user/per-channel rate limit.
- Required staff permission and protected-role checks.
- Response type: public, ephemeral, DM or configured channel.
- Embed preset, color, footer, thumbnail, banner and safe mention policy.
- Prefix aliases, help visibility and localization.
- Audit logging, usage metrics, revision history and reset-to-default.
- Feature-specific form fields and a test/preview mode.

Canonical slash command names/options cannot be freely renamed per server because they are application registrations. The dashboard may edit enablement, permissions, behavior, messages and prefix aliases. Prix will use grouped commands so hundreds of actions stay below Discord's global command limits.

## 4. Plan restriction engine

```text
R1_ACCESS       module/subfeature availability
R2_COUNT        panels, rules, templates, feeds, roles, commands
R3_RATE         actions, provider calls, deliveries, generation
R4_RETENTION    logs, transcripts, analytics, revisions
R5_BRANDING     color, banner, footer, custom theme, white-label
R6_AUTOMATION   schedules, workflows, conditional routing
R7_INTEGRATION  provider connections, webhooks, API
R8_EXPORT       CSV/JSON/transcripts/backups
R9_TEAM         dashboard seats, RBAC roles, approvals
R10_SCALE       servers, queues, simultaneous sessions, priority workers
R11_STORAGE     uploaded assets, transcripts, backups
R12_AI_BUDGET   credits/tokens/model/provider cost
```

Plan enforcement is server-side. The dashboard never decides access by itself. Every bot command, API route, worker job and webhook calls the same entitlement/usage service.

```ts
await entitlement.require(guildId, "tickets.custom_branding");
await usage.assertWithinLimit(guildId, "tickets.panel_count", proposedCount);
await usage.record(guildId, "feeds.delivery", 1);
```

## 5. Complete 24-category command atlas

### C01 — Utility & Information (25 actions)

```mermaid
flowchart TD
  C01(("C01 Utility & Information"))
  C01 --> C01A["Help & health: /help • /commands • /ping • /doctor • /privacy"]
  C01 --> C01B["Information: /info bot • /info server • /info user • /info role • /info channel"]
  C01 --> C01C["Media: /avatar user • /avatar server • /banner user • /banner server • /emoji list"]
  C01 --> C01D["Personal: /afk set • /afk clear • /timezone set • /time • /membercount"]
  C01 --> C01E["Web tools: /calc • /convert • /weather • /search web • /shorten"]
```

| Group | Commands/actions |
|---|---|
| Help & health | `/help`, `/commands`, `/ping`, `/doctor`, `/privacy` |
| Information | `/info bot`, `/info server`, `/info user`, `/info role`, `/info channel` |
| Media | `/avatar user`, `/avatar server`, `/banner user`, `/banner server`, `/emoji list` |
| Personal | `/afk set`, `/afk clear`, `/timezone set`, `/time`, `/membercount` |
| Web tools | `/calc`, `/convert`, `/weather`, `/search web`, `/shorten` |

**Dashboard controls:** Enable individual utilities; Allowed/blocked channels; Cooldown per action; Provider fallback; Default ephemeral reply; Embed theme override.

**Restriction meters (numbers decided later):** `utility.external_api_calls`, `utility.saved_personal_preferences`, `utility.afk_duration_history`, `utility.custom_help_pages`, `utility.export_api_access`.

| Tier | What the restriction should control |
|---|---|
| Free | All local information, help, ping, privacy and basic tools. |
| Pro | Higher provider quotas, custom help branding and utility presets. |
| Elite | Team utilities, scheduled reports and longer caches/history. |
| Prime | Multi-server utility profiles, API access and highest provider quotas. |

### C02 — Moderation & Cases (25 actions)

```mermaid
flowchart TD
  C02(("C02 Moderation & Cases"))
  C02 --> C02A["Cases: /mod warn • /mod warnings • /mod clearwarn • /mod note • /case view"]
  C02 --> C02B["Removal: /mod kick • /mod ban • /mod unban • /mod softban • /mod tempban"]
  C02 --> C02C["Timeouts: /mod timeout • /mod untimeout • /mod slowmode • /mod lock • /mod unlock"]
  C02 --> C02D["Cleanup: /mod purge • /mod purge-user • /mod purge-bots • /mod purge-links • /mod purge-files"]
  C02 --> C02E["Case desk: /case history • /case edit • /case reason • /case delete • /case export"]
```

| Group | Commands/actions |
|---|---|
| Cases | `/mod warn`, `/mod warnings`, `/mod clearwarn`, `/mod note`, `/case view` |
| Removal | `/mod kick`, `/mod ban`, `/mod unban`, `/mod softban`, `/mod tempban` |
| Timeouts | `/mod timeout`, `/mod untimeout`, `/mod slowmode`, `/mod lock`, `/mod unlock` |
| Cleanup | `/mod purge`, `/mod purge-user`, `/mod purge-bots`, `/mod purge-links`, `/mod purge-files` |
| Case desk | `/case history`, `/case edit`, `/case reason`, `/case delete`, `/case export` |

**Dashboard controls:** Required staff roles; Protected roles/users; Reason requirement; DM target toggle; Confirmation threshold; Mod-log destination.

**Restriction meters (numbers decided later):** `mod.case_retention`, `mod.case_export_range`, `mod.saved_reason_templates`, `mod.bulk_action_size`, `mod.moderator_seats`.

| Tier | What the restriction should control |
|---|---|
| Free | Core manual safety actions and short case history remain available. |
| Pro | Longer case history, reason templates, filtered cleanup and custom mod embeds. |
| Elite | Appeal workflow, advanced search, exports and team permissions. |
| Prime | Cross-server case desk, longest retention, API access and organization reports. |

### C03 — Automod & Anti-Raid (25 actions)

```mermaid
flowchart TD
  C03(("C03 Automod & Anti-Raid"))
  C03 --> C03A["Module: /automod enable • /automod disable • /automod status • /automod test • /automod explain"]
  C03 --> C03B["Rules: /automod rule-create • /automod rule-edit • /automod rule-delete • /automod rule-list • /automod rule-clone"]
  C03 --> C03C["Message filters: /automod spam • /automod mentions • /automod caps • /automod repeats • /automod emojis"]
  C03 --> C03D["Content filters: /automod links • /automod invites • /automod files • /automod domains • /automod keywords"]
  C03 --> C03E["Raid control: /raid watch • /raid lockdown • /raid release • /raid whitelist • /raid escalation"]
```

| Group | Commands/actions |
|---|---|
| Module | `/automod enable`, `/automod disable`, `/automod status`, `/automod test`, `/automod explain` |
| Rules | `/automod rule-create`, `/automod rule-edit`, `/automod rule-delete`, `/automod rule-list`, `/automod rule-clone` |
| Message filters | `/automod spam`, `/automod mentions`, `/automod caps`, `/automod repeats`, `/automod emojis` |
| Content filters | `/automod links`, `/automod invites`, `/automod files`, `/automod domains`, `/automod keywords` |
| Raid control | `/raid watch`, `/raid lockdown`, `/raid release`, `/raid whitelist`, `/raid escalation` |

**Dashboard controls:** Log-only/enforce mode; Trigger threshold/window; Delete/warn/timeout action; Exempt roles/channels; Custom response embed; Rule priority.

**Restriction meters (numbers decided later):** `automod.custom_rules`, `automod.blocked_words_domains`, `automod.exception_roles_channels`, `automod.rule_hit_retention`, `automod.action_volume`.

| Tier | What the restriction should control |
|---|---|
| Free | Common anti-spam/link/invite rules, log-only testing and basic word list. |
| Pro | More custom rules, larger lists, custom responses and escalation steps. |
| Elite | Rule simulator, advanced conditions, raid workflows and longer evidence history. |
| Prime | Shared rule libraries, organization-wide policies, API and maximum retention. |

### C04 — Server Management (25 actions)

```mermaid
flowchart TD
  C04(("C04 Server Management"))
  C04 --> C04A["Setup: /setup • /module list • /module enable • /module disable • /settings view"]
  C04 --> C04B["Configuration: /settings set • /settings reset • /settings export • /settings import • /settings history"]
  C04 --> C04C["Server identity: /server name • /server icon • /server banner • /server locale • /server bot-nickname"]
  C04 --> C04D["Channels: /channel create • /channel edit • /channel clone • /channel archive • /channel permissions"]
  C04 --> C04E["Backups: /backup create • /backup list • /backup preview • /backup restore • /backup rollback"]
```

| Group | Commands/actions |
|---|---|
| Setup | `/setup`, `/module list`, `/module enable`, `/module disable`, `/settings view` |
| Configuration | `/settings set`, `/settings reset`, `/settings export`, `/settings import`, `/settings history` |
| Server identity | `/server name`, `/server icon`, `/server banner`, `/server locale`, `/server bot-nickname` |
| Channels | `/channel create`, `/channel edit`, `/channel clone`, `/channel archive`, `/channel permissions` |
| Backups | `/backup create`, `/backup list`, `/backup preview`, `/backup restore`, `/backup rollback` |

**Dashboard controls:** Module dependency checks; Preview before apply; Required confirmation; Owner-only operations; Audit every change; Rollback window.

**Restriction meters (numbers decided later):** `config.saved_presets`, `config.configuration_revisions`, `config.backup_count`, `config.backup_retention`, `config.bulk_operation_size`.

| Tier | What the restriction should control |
|---|---|
| Free | Basic setup, module toggles and manual server settings. |
| Pro | More presets, branded setup wizard and limited configuration history. |
| Elite | Scheduled backups, import/export, diff preview and partial restore. |
| Prime | Organization templates, multi-server rollout, longest history and API automation. |

### C05 — Roles & Role Menus (25 actions)

```mermaid
flowchart TD
  C05(("C05 Roles & Role Menus"))
  C05 --> C05A["Role tools: /role create • /role edit • /role delete • /role clone • /role inspect"]
  C05 --> C05B["Assignments: /role give • /role take • /role bulk-give • /role bulk-take • /role temporary"]
  C05 --> C05C["Menus: /rolemenu create • /rolemenu edit • /rolemenu delete • /rolemenu preview • /rolemenu publish"]
  C05 --> C05D["Menu rules: /rolemenu add • /rolemenu remove • /rolemenu exclusive • /rolemenu prerequisite • /rolemenu sync"]
  C05 --> C05E["Autoroles: /autorole add • /autorole remove • /autorole list • /autorole timed • /autorole reconcile"]
```

| Group | Commands/actions |
|---|---|
| Role tools | `/role create`, `/role edit`, `/role delete`, `/role clone`, `/role inspect` |
| Assignments | `/role give`, `/role take`, `/role bulk-give`, `/role bulk-take`, `/role temporary` |
| Menus | `/rolemenu create`, `/rolemenu edit`, `/rolemenu delete`, `/rolemenu preview`, `/rolemenu publish` |
| Menu rules | `/rolemenu add`, `/rolemenu remove`, `/rolemenu exclusive`, `/rolemenu prerequisite`, `/rolemenu sync` |
| Autoroles | `/autorole add`, `/autorole remove`, `/autorole list`, `/autorole timed`, `/autorole reconcile` |

**Dashboard controls:** Role hierarchy guard; Allowed managers; Exclusive/prerequisite rules; DM confirmation; Menu component style; Temporary duration.

**Restriction meters (numbers decided later):** `role.role_menus`, `role.roles_per_menu`, `role.autoroles`, `role.temporary_assignments`, `role.bulk_members`.

| Tier | What the restriction should control |
|---|---|
| Free | Basic assignments, one simple menu and essential autorole. |
| Pro | More menus, buttons/selects, custom embeds and temporary roles. |
| Elite | Conditional/exclusive roles, prerequisites, bulk tools and audit exports. |
| Prime | Multi-server role templates, very high limits, API and automated reconciliation. |

### C06 — Onboarding & Verification (25 actions)

```mermaid
flowchart TD
  C06(("C06 Onboarding & Verification"))
  C06 --> C06A["Welcome: /welcome setup • /welcome edit • /welcome preview • /welcome test • /welcome disable"]
  C06 --> C06B["Goodbye: /goodbye setup • /goodbye edit • /goodbye preview • /goodbye test • /goodbye disable"]
  C06 --> C06C["Verification: /verify setup • /verify start • /verify status • /verify reset • /verify disable"]
  C06 --> C06D["Rules: /rules setup • /rules acknowledge • /rules status • /rules reset • /rules preview"]
  C06 --> C06E["Journey: /onboard questionnaire • /onboard checklist • /onboard progress • /onboard complete • /onboard restart"]
```

| Group | Commands/actions |
|---|---|
| Welcome | `/welcome setup`, `/welcome edit`, `/welcome preview`, `/welcome test`, `/welcome disable` |
| Goodbye | `/goodbye setup`, `/goodbye edit`, `/goodbye preview`, `/goodbye test`, `/goodbye disable` |
| Verification | `/verify setup`, `/verify start`, `/verify status`, `/verify reset`, `/verify disable` |
| Rules | `/rules setup`, `/rules acknowledge`, `/rules status`, `/rules reset`, `/rules preview` |
| Journey | `/onboard questionnaire`, `/onboard checklist`, `/onboard progress`, `/onboard complete`, `/onboard restart` |

**Dashboard controls:** Channel/DM delivery; Embed and banner; Delay; Autoroles; Account-age checks; Failure/retry behavior.

**Restriction meters (numbers decided later):** `onboard.welcome_templates`, `onboard.verification_flows`, `onboard.form_questions`, `onboard.autoroles_per_flow`, `onboard.onboarding_history`.

| Tier | What the restriction should control |
|---|---|
| Free | One welcome/goodbye flow, basic rule acknowledgement and verification. |
| Pro | Custom embeds/images, more flows, questions and newcomer roles. |
| Elite | Branching onboarding, conditional routing, analytics and longer history. |
| Prime | Multi-server onboarding templates, white-label pages and API-driven journeys. |

### C07 — Logging & Audit (25 actions)

```mermaid
flowchart TD
  C07(("C07 Logging & Audit"))
  C07 --> C07A["Configuration: /logs setup • /logs status • /logs destination • /logs format • /logs preview"]
  C07 --> C07B["Event control: /logs enable • /logs disable • /logs events • /logs ignore • /logs unignore"]
  C07 --> C07C["Core events: /logs moderation • /logs messages • /logs members • /logs roles • /logs channels"]
  C07 --> C07D["More events: /logs voice • /logs invites • /logs server • /logs webhooks • /logs threads"]
  C07 --> C07E["Records: /logs search • /logs export • /logs retention • /snipe • /logs alerts"]
```

| Group | Commands/actions |
|---|---|
| Configuration | `/logs setup`, `/logs status`, `/logs destination`, `/logs format`, `/logs preview` |
| Event control | `/logs enable`, `/logs disable`, `/logs events`, `/logs ignore`, `/logs unignore` |
| Core events | `/logs moderation`, `/logs messages`, `/logs members`, `/logs roles`, `/logs channels` |
| More events | `/logs voice`, `/logs invites`, `/logs server`, `/logs webhooks`, `/logs threads` |
| Records | `/logs search`, `/logs export`, `/logs retention`, `/snipe`, `/logs alerts` |

**Dashboard controls:** Event type toggle; Destination channel; Ignore roles/channels/bots; Content redaction; Retention; Staff access.

**Restriction meters (numbers decided later):** `logs.retention_period`, `logs.search_window`, `logs.export_rows`, `logs.destinations`, `logs.alert_rules`.

| Tier | What the restriction should control |
|---|---|
| Free | Core moderation/member logs and short searchable history. |
| Pro | Custom log embeds, more event families, filters and longer retention. |
| Elite | Advanced queries, exports, alerts and separate staff destinations. |
| Prime | Cross-server audit center, longest retention, API/SIEM webhooks and legal holds. |

### C08 — Tickets, Forms & Modmail (30 actions)

```mermaid
flowchart TD
  C08(("C08 Tickets, Forms & Modmail"))
  C08 --> C08A["Panels: /ticket panel-create • /ticket panel-edit • /ticket panel-delete • /ticket panel-preview • /ticket panel-publish • /ticket panel-list"]
  C08 --> C08B["Workflow: /ticket open • /ticket claim • /ticket assign • /ticket transfer • /ticket priority • /ticket rename"]
  C08 --> C08C["People & notes: /ticket add • /ticket remove • /ticket note • /ticket tag • /ticket team • /ticket watchers"]
  C08 --> C08D["Lifecycle: /ticket close • /ticket reopen • /ticket archive • /ticket list • /ticket search • /ticket transcript"]
  C08 --> C08E["Operations: /ticket history • /ticket stats • /ticket feedback • /ticket sla • /ticket canned • /ticket export"]
```

| Group | Commands/actions |
|---|---|
| Panels | `/ticket panel-create`, `/ticket panel-edit`, `/ticket panel-delete`, `/ticket panel-preview`, `/ticket panel-publish`, `/ticket panel-list` |
| Workflow | `/ticket open`, `/ticket claim`, `/ticket assign`, `/ticket transfer`, `/ticket priority`, `/ticket rename` |
| People & notes | `/ticket add`, `/ticket remove`, `/ticket note`, `/ticket tag`, `/ticket team`, `/ticket watchers` |
| Lifecycle | `/ticket close`, `/ticket reopen`, `/ticket archive`, `/ticket list`, `/ticket search`, `/ticket transcript` |
| Operations | `/ticket history`, `/ticket stats`, `/ticket feedback`, `/ticket sla`, `/ticket canned`, `/ticket export` |

**Dashboard controls:** Panel toggle; Category/team routing; Form builder; Claim policy; Close confirmation; Transcript access/retention.

**Restriction meters (numbers decided later):** `ticket.ticket_panels`, `ticket.form_fields`, `ticket.staff_teams`, `ticket.simultaneous_open_tickets`, `ticket.transcript_retention`, `ticket.sla_policies`.

| Tier | What the restriction should control |
|---|---|
| Free | One basic panel, simple form, claim/close and short transcript retention. |
| Pro | Custom panel embeds/banners, more forms, tags, canned replies and longer transcripts. |
| Elite | Routing rules, multiple teams, SLA, feedback, analytics and exports. |
| Prime | Organization ticket desk, multi-server queue, API/webhooks, white-label and longest retention. |

### C09 — Custom Commands & Triggers (25 actions)

```mermaid
flowchart TD
  C09(("C09 Custom Commands & Triggers"))
  C09 --> C09A["Tags: /tag create • /tag edit • /tag delete • /tag show • /tag list"]
  C09 --> C09B["Commands: /custom create • /custom edit • /custom delete • /custom test • /custom list"]
  C09 --> C09C["Runtime: /custom enable • /custom disable • /custom permissions • /custom cooldown • /custom aliases"]
  C09 --> C09D["Triggers: /trigger create • /trigger edit • /trigger delete • /trigger test • /trigger list"]
  C09 --> C09E["Versions: /custom variables • /custom clone • /custom history • /custom rollback • /custom export"]
```

| Group | Commands/actions |
|---|---|
| Tags | `/tag create`, `/tag edit`, `/tag delete`, `/tag show`, `/tag list` |
| Commands | `/custom create`, `/custom edit`, `/custom delete`, `/custom test`, `/custom list` |
| Runtime | `/custom enable`, `/custom disable`, `/custom permissions`, `/custom cooldown`, `/custom aliases` |
| Triggers | `/trigger create`, `/trigger edit`, `/trigger delete`, `/trigger test`, `/trigger list` |
| Versions | `/custom variables`, `/custom clone`, `/custom history`, `/custom rollback`, `/custom export` |

**Dashboard controls:** Exact/contains/regex trigger; Allowed roles/channels; Cooldown; Response template; Mention policy; Revision rollback.

**Restriction meters (numbers decided later):** `custom.custom_commands`, `custom.tags`, `custom.triggers`, `custom.template_revisions`, `custom.executions_per_period`.

| Tier | What the restriction should control |
|---|---|
| Free | A small safe set of tags and response-only commands. |
| Pro | More commands, variables, aliases, custom embeds and permission rules. |
| Elite | Event triggers, bounded workflows, version history and exports. |
| Prime | Shared organization library, API deployment, highest execution limits and advanced integrations. |

### C10 — Embeds & Announcements (25 actions)

```mermaid
flowchart TD
  C10(("C10 Embeds & Announcements"))
  C10 --> C10A["Templates: /embed create • /embed edit • /embed clone • /embed delete • /embed list"]
  C10 --> C10B["Composer: /embed title • /embed description • /embed fields • /embed media • /embed branding"]
  C10 --> C10C["Preview: /embed preview • /embed validate • /embed test • /embed import • /embed export"]
  C10 --> C10D["Delivery: /embed send • /embed schedule • /embed reschedule • /embed cancel • /embed history"]
  C10 --> C10E["Components: /embed button • /embed select • /embed mentions • /embed webhook • /announce publish"]
```

| Group | Commands/actions |
|---|---|
| Templates | `/embed create`, `/embed edit`, `/embed clone`, `/embed delete`, `/embed list` |
| Composer | `/embed title`, `/embed description`, `/embed fields`, `/embed media`, `/embed branding` |
| Preview | `/embed preview`, `/embed validate`, `/embed test`, `/embed import`, `/embed export` |
| Delivery | `/embed send`, `/embed schedule`, `/embed reschedule`, `/embed cancel`, `/embed history` |
| Components | `/embed button`, `/embed select`, `/embed mentions`, `/embed webhook`, `/announce publish` |

**Dashboard controls:** Live Discord preview; Allowed mentions; Destination channels; Approval requirement; Schedule/timezone; Brand theme.

**Restriction meters (numbers decided later):** `embed.saved_templates`, `embed.fields_components_per_template`, `embed.scheduled_announcements`, `embed.history_retention`, `embed.asset_storage`.

| Tier | What the restriction should control |
|---|---|
| Free | Preset embeds, live preview and basic immediate sending. |
| Pro | Full colors/footer/media customization, more templates and scheduling. |
| Elite | Interactive components, approval workflow, history, import/export and teams. |
| Prime | White-label branding, organization templates, API/webhook publishing and highest storage. |

### C11 — Reminders & Scheduling (25 actions)

```mermaid
flowchart TD
  C11(("C11 Reminders & Scheduling"))
  C11 --> C11A["Reminders: /remind add • /remind list • /remind edit • /remind cancel • /remind snooze"]
  C11 --> C11B["Timers: /timer start • /timer status • /timer pause • /timer resume • /timer cancel"]
  C11 --> C11C["Schedules: /schedule create • /schedule list • /schedule edit • /schedule pause • /schedule delete"]
  C11 --> C11D["Recurrence: /schedule daily • /schedule weekly • /schedule monthly • /schedule custom • /schedule occurrences"]
  C11 --> C11E["Preferences: /schedule timezone • /schedule quiet-hours • /schedule missed • /schedule delivery • /schedule history"]
```

| Group | Commands/actions |
|---|---|
| Reminders | `/remind add`, `/remind list`, `/remind edit`, `/remind cancel`, `/remind snooze` |
| Timers | `/timer start`, `/timer status`, `/timer pause`, `/timer resume`, `/timer cancel` |
| Schedules | `/schedule create`, `/schedule list`, `/schedule edit`, `/schedule pause`, `/schedule delete` |
| Recurrence | `/schedule daily`, `/schedule weekly`, `/schedule monthly`, `/schedule custom`, `/schedule occurrences` |
| Preferences | `/schedule timezone`, `/schedule quiet-hours`, `/schedule missed`, `/schedule delivery`, `/schedule history` |

**Dashboard controls:** Timezone; DM/channel/thread delivery; Recurrence; Quiet hours; Missed-run policy; Failure notifications.

**Restriction meters (numbers decided later):** `schedule.active_reminders`, `schedule.recurring_schedules`, `schedule.schedule_horizon`, `schedule.history_retention`, `schedule.deliveries_per_period`.

| Tier | What the restriction should control |
|---|---|
| Free | Basic personal reminders and timers. |
| Pro | More active reminders, recurring schedules and channel delivery. |
| Elite | Team schedules, approval, quiet hours, history and missed-job controls. |
| Prime | Organization calendars, API/webhooks, highest horizon and delivery quotas. |

### C12 — Polls & Suggestions (25 actions)

```mermaid
flowchart TD
  C12(("C12 Polls & Suggestions"))
  C12 --> C12A["Poll creation: /poll create • /poll edit • /poll preview • /poll publish • /poll schedule"]
  C12 --> C12B["Poll control: /poll close • /poll reopen • /poll delete • /poll list • /poll results"]
  C12 --> C12C["Voting: /poll vote • /poll unvote • /poll anonymous • /poll multi-choice • /poll eligibility"]
  C12 --> C12D["Suggestions: /suggest submit • /suggest view • /suggest list • /suggest vote • /suggest comment"]
  C12 --> C12E["Review: /suggest review • /suggest accept • /suggest decline • /suggest planned • /suggest archive"]
```

| Group | Commands/actions |
|---|---|
| Poll creation | `/poll create`, `/poll edit`, `/poll preview`, `/poll publish`, `/poll schedule` |
| Poll control | `/poll close`, `/poll reopen`, `/poll delete`, `/poll list`, `/poll results` |
| Voting | `/poll vote`, `/poll unvote`, `/poll anonymous`, `/poll multi-choice`, `/poll eligibility` |
| Suggestions | `/suggest submit`, `/suggest view`, `/suggest list`, `/suggest vote`, `/suggest comment` |
| Review | `/suggest review`, `/suggest accept`, `/suggest decline`, `/suggest planned`, `/suggest archive` |

**Dashboard controls:** Anonymous/public votes; Vote-change policy; Eligible roles; Deadline; Results visibility; Review status messages.

**Restriction meters (numbers decided later):** `community.active_polls`, `community.options_per_poll`, `community.poll_history`, `community.suggestion_boards`, `community.reviewers`.

| Tier | What the restriction should control |
|---|---|
| Free | Basic polls and one suggestion board. |
| Pro | More boards, custom embeds, anonymous/multi-choice settings and scheduling. |
| Elite | Review workflows, discussion threads, eligibility rules, exports and analytics. |
| Prime | Cross-server boards, API integration, longest history and organization reporting. |

### C13 — Leveling & Reputation (25 actions)

```mermaid
flowchart TD
  C13(("C13 Leveling & Reputation"))
  C13 --> C13A["Member views: /rank • /leaderboard • /rep view • /rep give • /rep leaderboard"]
  C13 --> C13B["XP settings: /xp settings • /xp rate • /xp cooldown • /xp message • /xp voice"]
  C13 --> C13C["More XP: /xp reactions • /xp boosters • /xp channels • /xp roles • /xp privacy"]
  C13 --> C13D["Rewards: /rewards add • /rewards edit • /rewards remove • /rewards list • /rewards sync"]
  C13 --> C13E["Seasons: /season start • /season status • /season leaderboard • /season end • /season history"]
```

| Group | Commands/actions |
|---|---|
| Member views | `/rank`, `/leaderboard`, `/rep view`, `/rep give`, `/rep leaderboard` |
| XP settings | `/xp settings`, `/xp rate`, `/xp cooldown`, `/xp message`, `/xp voice` |
| More XP | `/xp reactions`, `/xp boosters`, `/xp channels`, `/xp roles`, `/xp privacy` |
| Rewards | `/rewards add`, `/rewards edit`, `/rewards remove`, `/rewards list`, `/rewards sync` |
| Seasons | `/season start`, `/season status`, `/season leaderboard`, `/season end`, `/season history` |

**Dashboard controls:** XP sources/rate/cooldown; Ignored roles/channels; Anti-spam rules; Reward stacking; Level-up message; Opt-out/privacy.

**Restriction meters (numbers decided later):** `level.reward_roles`, `level.xp_rule_sets`, `level.leaderboard_history`, `level.season_history`, `level.custom_rank_assets`.

| Tier | What the restriction should control |
|---|---|
| Free | Message XP, basic rank card, leaderboard and limited rewards. |
| Pro | Custom rank card, more rewards, voice/reaction XP and boosters. |
| Elite | Seasons, advanced anti-farm rules, exports, team controls and longer history. |
| Prime | Cross-server campaigns, white-label cards, API and highest asset/history limits. |

### C14 — Safe Economy & Collectibles (25 actions)

```mermaid
flowchart TD
  C14(("C14 Safe Economy & Collectibles"))
  C14 --> C14A["Wallet: /balance • /daily • /weekly • /ledger • /economy profile"]
  C14 --> C14B["Quests: /quest list • /quest view • /quest progress • /quest claim • /quest streak"]
  C14 --> C14C["Shop: /shop list • /shop view • /shop buy • /shop gift • /inventory"]
  C14 --> C14D["Crafting: /craft list • /craft preview • /craft make • /item use • /item favorite"]
  C14 --> C14E["Collections: /collection view • /collection progress • /collection showcase • /achievement list • /achievement claim"]
```

| Group | Commands/actions |
|---|---|
| Wallet | `/balance`, `/daily`, `/weekly`, `/ledger`, `/economy profile` |
| Quests | `/quest list`, `/quest view`, `/quest progress`, `/quest claim`, `/quest streak` |
| Shop | `/shop list`, `/shop view`, `/shop buy`, `/shop gift`, `/inventory` |
| Crafting | `/craft list`, `/craft preview`, `/craft make`, `/item use`, `/item favorite` |
| Collections | `/collection view`, `/collection progress`, `/collection showcase`, `/achievement list`, `/achievement claim` |

**Dashboard controls:** Currency name/icon; Earning sources; Deterministic reward amount; Item availability; Gift limits; Audit ledger.

**Restriction meters (numbers decided later):** `economy.shop_items`, `economy.quests`, `economy.collectibles`, `economy.inventory_slots`, `economy.ledger_retention`.

| Tier | What the restriction should control |
|---|---|
| Free | Server-local points, deterministic rewards, basic shop and collections. |
| Pro | Custom currency branding, more quests/items, crafting and profile cosmetics. |
| Elite | Seasonal progression, team quests, analytics, imports/exports and longer ledger. |
| Prime | Organization campaigns, multi-server cosmetics, API and highest catalog limits. |

**Safety/product note:** No casino, betting, paid random loot, cash-out or real-money conversion. Economy remains a transparent server game.

### C15 — Fun & Media (25 actions)

```mermaid
flowchart TD
  C15(("C15 Fun & Media"))
  C15 --> C15A["Quick fun: /fun meme • /fun joke • /fun fact • /fun choose • /fun eightball"]
  C15 --> C15B["Positive social: /fun compliment • /fun cheer • /fun highfive • /fun wave • /fun celebrate"]
  C15 --> C15C["Reactions: /action hug • /action smile • /action dance • /action clap • /action fistbump"]
  C15 --> C15D["Media: /media cat • /media dog • /media fox • /media gif • /media color"]
  C15 --> C15E["Creative: /fun caption • /fun slogan • /fun emoji-story • /fun would-you-rather • /fun prompt"]
```

| Group | Commands/actions |
|---|---|
| Quick fun | `/fun meme`, `/fun joke`, `/fun fact`, `/fun choose`, `/fun eightball` |
| Positive social | `/fun compliment`, `/fun cheer`, `/fun highfive`, `/fun wave`, `/fun celebrate` |
| Reactions | `/action hug`, `/action smile`, `/action dance`, `/action clap`, `/action fistbump` |
| Media | `/media cat`, `/media dog`, `/media fox`, `/media gif`, `/media color` |
| Creative | `/fun caption`, `/fun slogan`, `/fun emoji-story`, `/fun would-you-rather`, `/fun prompt` |

**Dashboard controls:** Allowed channels; Target opt-out; Content rating; Cooldown; Provider selection; Custom response style.

**Restriction meters (numbers decided later):** `fun.provider_calls`, `fun.saved_media_packs`, `fun.custom_prompts`, `fun.channel_cooldowns`, `fun.content_cache`.

| Tier | What the restriction should control |
|---|---|
| Free | Curated core commands with safe provider quotas. |
| Pro | Higher media quotas, custom server packs, response themes and aliases. |
| Elite | Scheduled fun events, team curation, analytics and custom prompt libraries. |
| Prime | Organization media library, API, white-label responses and highest quotas. |

### C16 — Games, Creatures & Puzzles (30 actions)

```mermaid
flowchart TD
  C16(("C16 Games, Creatures & Puzzles"))
  C16 --> C16A["Classic games: /game rps • /game tictactoe • /game connect4 • /game chess • /game checkers • /game battleship"]
  C16 --> C16B["Word & knowledge: /game trivia • /game wordchain • /game hangman • /game wordgrid • /game spelling • /game riddle"]
  C16 --> C16C["Logic & speed: /game sudoku • /game 2048 • /game minesweeper • /game memory • /game typing • /game mathduel"]
  C16 --> C16D["Creature journey: /creature explore • /creature catch • /creature zoo • /creature team • /creature train • /creature evolve"]
  C16 --> C16E["Creature battles: /creature battle • /creature quest • /creature bestiary • /creature equip • /creature collection • /creature leaderboard"]
```

| Group | Commands/actions |
|---|---|
| Classic games | `/game rps`, `/game tictactoe`, `/game connect4`, `/game chess`, `/game checkers`, `/game battleship` |
| Word & knowledge | `/game trivia`, `/game wordchain`, `/game hangman`, `/game wordgrid`, `/game spelling`, `/game riddle` |
| Logic & speed | `/game sudoku`, `/game 2048`, `/game minesweeper`, `/game memory`, `/game typing`, `/game mathduel` |
| Creature journey | `/creature explore`, `/creature catch`, `/creature zoo`, `/creature team`, `/creature train`, `/creature evolve` |
| Creature battles | `/creature battle`, `/creature quest`, `/creature bestiary`, `/creature equip`, `/creature collection`, `/creature leaderboard` |

**Dashboard controls:** Solo/challenge/team mode; Turn timeout; Difficulty; Allowed channels; Season rules; Content/age safety.

**Restriction meters (numbers decided later):** `game.simultaneous_game_sessions`, `game.daily_creature_actions`, `game.collection_slots`, `game.custom_quiz_packs`, `game.season_history`, `game.cosmetic_assets`.

| Tier | What the restriction should control |
|---|---|
| Free | Classic games, starter creature collection and basic progression. |
| Pro | More game modes, larger collection, custom quiz packs and cosmetics. |
| Elite | Guild tournaments, seasons, cooperative quests, analytics and custom creatures. |
| Prime | Cross-server leagues, organization events, API, white-label assets and highest limits. |

**Safety/product note:** OwO-style collection and battle depth without betting, casino mechanics, paid randomness or items convertible to real money.

### C17 — Music & Audio (25 actions)

```mermaid
flowchart TD
  C17(("C17 Music & Audio"))
  C17 --> C17A["Playback: /music play • /music pause • /music resume • /music stop • /music now"]
  C17 --> C17B["Queue: /music queue • /music skip • /music previous • /music remove • /music move"]
  C17 --> C17C["Queue tools: /music shuffle • /music loop • /music autoplay • /music clear • /music voteskip"]
  C17 --> C17D["Audio: /music volume • /music seek • /music filter • /music lyrics-link • /music history"]
  C17 --> C17E["Playlists: /playlist save • /playlist load • /playlist list • /playlist edit • /playlist delete"]
```

| Group | Commands/actions |
|---|---|
| Playback | `/music play`, `/music pause`, `/music resume`, `/music stop`, `/music now` |
| Queue | `/music queue`, `/music skip`, `/music previous`, `/music remove`, `/music move` |
| Queue tools | `/music shuffle`, `/music loop`, `/music autoplay`, `/music clear`, `/music voteskip` |
| Audio | `/music volume`, `/music seek`, `/music filter`, `/music lyrics-link`, `/music history` |
| Playlists | `/playlist save`, `/playlist load`, `/playlist list`, `/playlist edit`, `/playlist delete` |

**Dashboard controls:** DJ roles; Same-channel requirement; Default volume; Allowed sources; Vote-skip threshold; Now-playing embed.

**Restriction meters (numbers decided later):** `music.saved_playlists`, `music.tracks_per_playlist`, `music.queue_length`, `music.audio_quality_worker_priority`, `music.history_retention`.

| Tier | What the restriction should control |
|---|---|
| Free | Reliable basic playback and queue controls when provider support allows. |
| Pro | Saved playlists, more queue tools, custom now-playing embeds and higher quality. |
| Elite | Autoplay, advanced filters, history, DJ teams and priority workers. |
| Prime | Dedicated audio capacity, highest quality/limits, organization playlists and API. |

**Safety/product note:** Only approved playable sources; show lyrics links or licensed data instead of reproducing copyrighted lyrics.

### C18 — Temporary Voice Rooms (25 actions)

```mermaid
flowchart TD
  C18(("C18 Temporary Voice Rooms"))
  C18 --> C18A["Room basics: /voice setup • /voice create • /voice status • /voice name • /voice delete"]
  C18 --> C18B["Capacity: /voice limit • /voice bitrate • /voice region • /voice template • /voice waiting-room"]
  C18 --> C18C["Visibility: /voice lock • /voice unlock • /voice hide • /voice show • /voice invite"]
  C18 --> C18D["Members: /voice permit • /voice reject • /voice remove • /voice transfer • /voice claim"]
  C18 --> C18E["Operations: /voice list • /voice cleanup • /voice reconcile • /voice owner • /voice activity"]
```

| Group | Commands/actions |
|---|---|
| Room basics | `/voice setup`, `/voice create`, `/voice status`, `/voice name`, `/voice delete` |
| Capacity | `/voice limit`, `/voice bitrate`, `/voice region`, `/voice template`, `/voice waiting-room` |
| Visibility | `/voice lock`, `/voice unlock`, `/voice hide`, `/voice show`, `/voice invite` |
| Members | `/voice permit`, `/voice reject`, `/voice remove`, `/voice transfer`, `/voice claim` |
| Operations | `/voice list`, `/voice cleanup`, `/voice reconcile`, `/voice owner`, `/voice activity` |

**Dashboard controls:** Hub channel; Owner permissions; Room cap; Empty-room delay; Name template; Allowed roles.

**Restriction meters (numbers decided later):** `voice.simultaneous_rooms`, `voice.templates`, `voice.per_room_member_rules`, `voice.room_lifetime`, `voice.voice_analytics_retention`.

| Tier | What the restriction should control |
|---|---|
| Free | One join-to-create setup and basic owner controls. |
| Pro | More hubs/templates, custom names, visibility and higher room limits. |
| Elite | Waiting rooms, team ownership, analytics and automated reconciliation. |
| Prime | Multi-server voice templates, API, priority creation and highest capacity. |

### C19 — Events, Giveaways & Community (30 actions)

```mermaid
flowchart TD
  C19(("C19 Events, Giveaways & Community"))
  C19 --> C19A["Events: /event create • /event edit • /event list • /event cancel • /event duplicate • /event checkin"]
  C19 --> C19B["Attendance: /event rsvp • /event un-rsvp • /event waitlist • /event attendees • /event remind • /event feedback"]
  C19 --> C19C["Birthdays: /birthday set • /birthday remove • /birthday list • /birthday privacy • /birthday next • /birthday wish"]
  C19 --> C19D["Highlights: /starboard setup • /starboard threshold • /starboard ignore • /starboard remove • /starboard top • /spotlight nominate"]
  C19 --> C19E["Giveaways: /giveaway create • /giveaway preview • /giveaway list • /giveaway end • /giveaway reroll • /giveaway cancel"]
```

| Group | Commands/actions |
|---|---|
| Events | `/event create`, `/event edit`, `/event list`, `/event cancel`, `/event duplicate`, `/event checkin` |
| Attendance | `/event rsvp`, `/event un-rsvp`, `/event waitlist`, `/event attendees`, `/event remind`, `/event feedback` |
| Birthdays | `/birthday set`, `/birthday remove`, `/birthday list`, `/birthday privacy`, `/birthday next`, `/birthday wish` |
| Highlights | `/starboard setup`, `/starboard threshold`, `/starboard ignore`, `/starboard remove`, `/starboard top`, `/spotlight nominate` |
| Giveaways | `/giveaway create`, `/giveaway preview`, `/giveaway list`, `/giveaway end`, `/giveaway reroll`, `/giveaway cancel` |

**Dashboard controls:** Timezone; Eligible roles; RSVP capacity; Reminder schedule; Highlight filters; Free-entry requirement.

**Restriction meters (numbers decided later):** `event.active_events`, `event.scheduled_reminders`, `event.starboards`, `event.giveaway_history`, `event.entry_rules`, `event.community_history`.

| Tier | What the restriction should control |
|---|---|
| Free | Basic events, RSVPs, one starboard and free-entry giveaways. |
| Pro | More events/boards, custom embeds, reminders and eligibility rules. |
| Elite | Waitlists, check-in, feedback, analytics, team workflows and exports. |
| Prime | Cross-server event campaigns, organization calendar, API and highest history. |

**Safety/product note:** Giveaways must be free-entry and must not involve purchasing entries, wagering, age-restricted prizes or pay-to-win odds.

### C20 — Feeds & Integrations (25 actions)

```mermaid
flowchart TD
  C20(("C20 Feeds & Integrations"))
  C20 --> C20A["Feed control: /feed add • /feed edit • /feed remove • /feed list • /feed test"]
  C20 --> C20B["Lifecycle: /feed pause • /feed resume • /feed refresh • /feed history • /feed health"]
  C20 --> C20C["Sources: /feed rss • /feed youtube • /feed twitch • /feed github • /feed podcast"]
  C20 --> C20D["More sources: /feed reddit • /feed bluesky • /feed statuspage • /feed webhook • /feed calendar"]
  C20 --> C20E["Delivery: /feed filter • /feed template • /feed destination • /feed dedupe • /feed mentions"]
```

| Group | Commands/actions |
|---|---|
| Feed control | `/feed add`, `/feed edit`, `/feed remove`, `/feed list`, `/feed test` |
| Lifecycle | `/feed pause`, `/feed resume`, `/feed refresh`, `/feed history`, `/feed health` |
| Sources | `/feed rss`, `/feed youtube`, `/feed twitch`, `/feed github`, `/feed podcast` |
| More sources | `/feed reddit`, `/feed bluesky`, `/feed statuspage`, `/feed webhook`, `/feed calendar` |
| Delivery | `/feed filter`, `/feed template`, `/feed destination`, `/feed dedupe`, `/feed mentions` |

**Dashboard controls:** Provider credentials; Destination; Filters; Mention policy; Deduplication window; Failure backoff.

**Restriction meters (numbers decided later):** `feed.active_feeds`, `feed.polling_frequency`, `feed.deliveries_per_period`, `feed.provider_connections`, `feed.history_retention`.

| Tier | What the restriction should control |
|---|---|
| Free | Small number of standard RSS/GitHub feeds with conservative refresh. |
| Pro | More providers, templates, filters, mentions and faster refresh. |
| Elite | Webhook sources, advanced routing, failover, history and team controls. |
| Prime | Organization integrations, API, highest frequency/capacity and priority workers. |

### C21 — Analytics & Insights (25 actions)

```mermaid
flowchart TD
  C21(("C21 Analytics & Insights"))
  C21 --> C21A["Overview: /stats server • /stats memberflow • /stats messages • /stats voice • /stats activity"]
  C21 --> C21B["Breakdowns: /stats user • /stats channel • /stats role • /stats hour • /stats day"]
  C21 --> C21C["Charts: /chart messages • /chart voice • /chart members • /chart activity • /chart compare"]
  C21 --> C21D["Reports: /report daily • /report weekly • /report monthly • /report schedule • /report history"]
  C21 --> C21E["Data tools: /stats top • /stats filters • /stats counters • /stats export • /stats retention"]
```

| Group | Commands/actions |
|---|---|
| Overview | `/stats server`, `/stats memberflow`, `/stats messages`, `/stats voice`, `/stats activity` |
| Breakdowns | `/stats user`, `/stats channel`, `/stats role`, `/stats hour`, `/stats day` |
| Charts | `/chart messages`, `/chart voice`, `/chart members`, `/chart activity`, `/chart compare` |
| Reports | `/report daily`, `/report weekly`, `/report monthly`, `/report schedule`, `/report history` |
| Data tools | `/stats top`, `/stats filters`, `/stats counters`, `/stats export`, `/stats retention` |

**Dashboard controls:** Included/excluded channels; Bot/user exclusions; Metric definitions; Timezone; Report destination; Privacy/retention.

**Restriction meters (numbers decided later):** `stats.history_window`, `stats.tracked_dimensions`, `stats.scheduled_reports`, `stats.export_rows`, `stats.dashboard_viewers`.

| Tier | What the restriction should control |
|---|---|
| Free | Basic server totals, short history and privacy controls. |
| Pro | Longer charts, channel/user breakdowns, counters and scheduled summaries. |
| Elite | Comparisons, advanced filters, exports, teams and longer retention. |
| Prime | Cross-server intelligence, API/data warehouse export and maximum history. |

### C22 — Productivity & Study (25 actions)

```mermaid
flowchart TD
  C22(("C22 Productivity & Study"))
  C22 --> C22A["Tasks: /todo add • /todo edit • /todo done • /todo delete • /todo list"]
  C22 --> C22B["Sharing: /todo assign • /todo share • /todo unshare • /todo board • /todo archive"]
  C22 --> C22C["Focus: /focus start • /focus pause • /focus resume • /focus stop • /focus status"]
  C22 --> C22D["Study: /study session • /study plan • /study group • /study checkin • /study summary"]
  C22 --> C22E["Deadlines: /deadline add • /deadline edit • /deadline list • /deadline complete • /deadline cancel"]
```

| Group | Commands/actions |
|---|---|
| Tasks | `/todo add`, `/todo edit`, `/todo done`, `/todo delete`, `/todo list` |
| Sharing | `/todo assign`, `/todo share`, `/todo unshare`, `/todo board`, `/todo archive` |
| Focus | `/focus start`, `/focus pause`, `/focus resume`, `/focus stop`, `/focus status` |
| Study | `/study session`, `/study plan`, `/study group`, `/study checkin`, `/study summary` |
| Deadlines | `/deadline add`, `/deadline edit`, `/deadline list`, `/deadline complete`, `/deadline cancel` |

**Dashboard controls:** Private/shared visibility; Assignee roles; Timezone; Reminder cadence; Board permissions; History retention.

**Restriction meters (numbers decided later):** `work.active_tasks`, `work.shared_boards`, `work.focus_history`, `work.study_groups`, `work.deadline_horizon`.

| Tier | What the restriction should control |
|---|---|
| Free | Private personal tasks, basic focus timers and deadlines. |
| Pro | More tasks, shared boards, recurring study sessions and custom reminders. |
| Elite | Team assignments, analytics, exports, integrations and longer history. |
| Prime | Organization workspaces, API, cross-server boards and highest retention. |

### C23 — Profiles & Personalization (25 actions)

```mermaid
flowchart TD
  C23(("C23 Profiles & Personalization"))
  C23 --> C23A["Profile: /profile view • /profile edit • /profile bio • /profile privacy • /profile reset"]
  C23 --> C23B["Preferences: /profile timezone • /profile language • /profile notifications • /profile visibility • /profile optout"]
  C23 --> C23C["Card style: /profile theme • /profile background • /profile border • /profile color • /profile preview"]
  C23 --> C23D["Identity: /badge list • /badge equip • /badge remove • /title list • /title equip"]
  C23 --> C23E["Showcase: /profile achievements • /profile collection • /profile stats • /profile showcase • /profile export"]
```

| Group | Commands/actions |
|---|---|
| Profile | `/profile view`, `/profile edit`, `/profile bio`, `/profile privacy`, `/profile reset` |
| Preferences | `/profile timezone`, `/profile language`, `/profile notifications`, `/profile visibility`, `/profile optout` |
| Card style | `/profile theme`, `/profile background`, `/profile border`, `/profile color`, `/profile preview` |
| Identity | `/badge list`, `/badge equip`, `/badge remove`, `/title list`, `/title equip` |
| Showcase | `/profile achievements`, `/profile collection`, `/profile stats`, `/profile showcase`, `/profile export` |

**Dashboard controls:** Field visibility; Safe text/media validation; Theme; Notifications; Server/global scope; Data export/delete.

**Restriction meters (numbers decided later):** `profile.saved_themes`, `profile.uploaded_assets`, `profile.equipped_cosmetics`, `profile.profile_revisions`, `profile.export_frequency`.

| Tier | What the restriction should control |
|---|---|
| Free | Basic profile, privacy controls and preset card styles. |
| Pro | More themes, custom colors/backgrounds and expanded showcase. |
| Elite | Animated/premium cosmetics, detailed stats, revisions and exports. |
| Prime | White-label cards, organization cosmetics, API and highest asset storage. |

### C24 — Knowledge, FAQ & Optional AI (25 actions)

```mermaid
flowchart TD
  C24(("C24 Knowledge, FAQ & Optional AI"))
  C24 --> C24A["FAQ: /faq add • /faq edit • /faq remove • /faq list • /faq search"]
  C24 --> C24B["Knowledge base: /kb source-add • /kb source-remove • /kb sync • /kb status • /kb permissions"]
  C24 --> C24C["Answers: /ask • /answer sources • /answer feedback • /answer report • /answer history"]
  C24 --> C24D["Language: /define • /translate • /summarize • /explain • /rewrite"]
  C24 --> C24E["Administration: /kb import • /kb export • /kb budget • /kb usage • /kb audit"]
```

| Group | Commands/actions |
|---|---|
| FAQ | `/faq add`, `/faq edit`, `/faq remove`, `/faq list`, `/faq search` |
| Knowledge base | `/kb source-add`, `/kb source-remove`, `/kb sync`, `/kb status`, `/kb permissions` |
| Answers | `/ask`, `/answer sources`, `/answer feedback`, `/answer report`, `/answer history` |
| Language | `/define`, `/translate`, `/summarize`, `/explain`, `/rewrite` |
| Administration | `/kb import`, `/kb export`, `/kb budget`, `/kb usage`, `/kb audit` |

**Dashboard controls:** Approved sources/channels; Staff editors; Usage budget; Answer citations; Data retention; External-processing opt-in.

**Restriction meters (numbers decided later):** `knowledge.knowledge_entries`, `knowledge.approved_sources`, `knowledge.ai_credits_tokens`, `knowledge.sync_frequency`, `knowledge.answer_history`.

| Tier | What the restriction should control |
|---|---|
| Free | Curated FAQ/search works without AI and with small knowledge storage. |
| Pro | More entries, source sync, translation/summary quotas and custom answer style. |
| Elite | Advanced retrieval, team curation, analytics, exports and larger AI budget. |
| Prime | Organization knowledge bases, API, dedicated budget, highest storage and priority processing. |

**Safety/product note:** AI stays optional, read-only and budgeted; it cannot moderate autonomously or access unauthorized channels.

## 6. Dashboard information architecture

```text
ACCOUNT
├── Login with Discord
├── Server picker
├── Billing overview
└── Account security

SERVER
├── Overview and health
├── Modules (24 cards)
├── Commands (searchable command editor)
├── Server listing/profile
├── Logs and audit trail
├── Usage and plan limits
├── Team and access
├── Integrations
├── Backups and revisions
└── Billing and subscription

MODULE SETTINGS
├── General enablement
├── Feature-specific builder
├── Permissions and channels
├── Message/embed designer
├── Limits and usage
├── Test/preview
└── History/rollback
```

## 7. Production folder structure

```text
prix/
├── apps/
│   ├── bot/                 # Gateway, commands, events, shard entry
│   ├── dashboard/           # Web UI and live editors
│   ├── api/                 # OAuth, guild config, billing, public API
│   └── worker/              # Jobs, feeds, transcripts, reports, media
├── packages/
│   ├── command-kit/         # Registry, context, guards
│   ├── modules/             # 24 feature packages
│   ├── database/            # Schema, migrations, repositories
│   ├── entitlements/        # Plan catalog, quotas, usage
│   ├── discord-ui/          # Embeds/components/preview contracts
│   ├── contracts/           # Shared API/event schemas
│   ├── integrations/        # Provider adapters
│   ├── observability/       # Logs, metrics, traces
│   └── config/              # Validated environment/config
├── infrastructure/
│   ├── containers/
│   ├── deployment/
│   └── monitoring/
├── docs/
│   ├── architecture/
│   ├── product/
│   ├── legal/
│   └── runbooks/
└── tests/
    ├── unit/
    ├── integration/
    ├── permission/
    ├── billing/
    └── load/
```

## 8. Beginning-to-end build roadmap

### P00 Product specification

- [ ] 01. Freeze brand/name/domain
- [ ] 02. Freeze 24 categories and command IDs
- [ ] 03. Fill numeric plan limits separately
- [ ] 04. Define Free/Pro/Elite/Prime entitlement keys
- [ ] 05. Write privacy/retention rules
- [ ] 06. Create threat model
- [ ] 07. Define MVP and post-launch scope
- [ ] 08. Approve acceptance checklist

### P01 Runtime foundation

- [ ] 01. Create TypeScript monorepo
- [ ] 02. Validated environment config
- [ ] 03. Discord client and intents
- [ ] 04. Command/module registry
- [ ] 05. Unified command context
- [ ] 06. Permission/hierarchy guards
- [ ] 07. Error and response layer
- [ ] 08. Test-guild deploy pipeline

### P02 Data and jobs

- [ ] 01. Design guild/user/subscription schema
- [ ] 02. Database migrations
- [ ] 03. Repositories with guild isolation
- [ ] 04. Revision history
- [ ] 05. Durable scheduler
- [ ] 06. Lease/retry/deduplication
- [ ] 07. Backup format
- [ ] 08. Restore and reconciliation tests

### P03 Shared Discord UI

- [ ] 01. Embed theme engine
- [ ] 02. Buttons/selects/modals router
- [ ] 03. Pagination
- [ ] 04. Session ownership/expiry
- [ ] 05. Allowed-mentions policy
- [ ] 06. Localization contracts
- [ ] 07. Live preview JSON contract
- [ ] 08. Accessibility and mobile checks

### P04 Dashboard foundation

- [ ] 01. Discord OAuth
- [ ] 02. Server picker
- [ ] 03. Manage Guild authorization
- [ ] 04. Dashboard session security
- [ ] 05. Module-card grid
- [ ] 06. Command search/editor
- [ ] 07. Live save with revisions
- [ ] 08. Health/permission doctor

### P05 Core server suite

- [ ] 01. C01 Utility
- [ ] 02. C02 Moderation
- [ ] 03. C04 Management
- [ ] 04. C05 Roles
- [ ] 05. C06 Onboarding
- [ ] 06. C07 Logging
- [ ] 07. Permission test matrix
- [ ] 08. Private alpha release

### P06 Safety and support suite

- [ ] 01. C03 Automod
- [ ] 02. C08 Tickets
- [ ] 03. C09 Custom Commands
- [ ] 04. C10 Embeds
- [ ] 05. C11 Scheduling
- [ ] 06. C12 Polls/Suggestions
- [ ] 07. Abuse/rate-limit tests
- [ ] 08. Second alpha release

### P07 Engagement suite

- [ ] 01. C13 Leveling
- [ ] 02. C14 Safe Economy
- [ ] 03. C15 Fun
- [ ] 04. C16 Games/Creatures
- [ ] 05. C19 Events
- [ ] 06. C23 Profiles
- [ ] 07. Anti-farm/concurrency tests
- [ ] 08. Engagement beta

### P08 Advanced suite

- [ ] 01. C17 Music feasibility gate
- [ ] 02. C17 Music completion
- [ ] 03. C18 Temporary Voice
- [ ] 04. C20 Feeds
- [ ] 05. C21 Analytics
- [ ] 06. C22 Productivity
- [ ] 07. C24 Knowledge/optional AI
- [ ] 08. Provider failure tests

### P09 Plans and billing

- [ ] 01. Plan catalog without prices
- [ ] 02. Central entitlement service
- [ ] 03. Usage meter service
- [ ] 04. Checkout in provider test mode
- [ ] 05. Signed/idempotent webhooks
- [ ] 06. Upgrade/downgrade/grace/cancel
- [ ] 07. Invoices/payment history references
- [ ] 08. Billing test matrix

### P10 Security and legal

- [ ] 01. Terms of Service
- [ ] 02. Privacy Policy
- [ ] 03. Refund/cancellation policy
- [ ] 04. Data export/delete
- [ ] 05. Secret rotation and encryption
- [ ] 06. Audit logging
- [ ] 07. Dependency/security scans
- [ ] 08. Incident response runbook

### P11 Reliability and beta

- [ ] 01. Metrics and dashboards
- [ ] 02. Error tracking
- [ ] 03. Backup restore drill
- [ ] 04. Rate-limit/load tests
- [ ] 05. Shard-ready IPC contracts
- [ ] 06. Closed beta servers
- [ ] 07. Feedback/bug triage
- [ ] 08. Launch gate review

### P12 Launch and growth

- [ ] 01. Public landing/pricing/docs
- [ ] 02. Bot invite and onboarding funnel
- [ ] 03. Support server and ticket queue
- [ ] 04. Status page
- [ ] 05. Release notes/changelog
- [ ] 06. Usage/cost monitoring
- [ ] 07. Retention and conversion analytics
- [ ] 08. Monthly roadmap and safe experiments

### P13 Scale when earned

- [ ] 01. Introduce Redis/shared cache when measured
- [ ] 02. Split heavy workers
- [ ] 03. Enable recommended sharding
- [ ] 04. Multi-region read strategy if needed
- [ ] 05. Dedicated music/media workers
- [ ] 06. Public API keys and quotas
- [ ] 07. Prime organization console
- [ ] 08. Custom-bot hosting security review

## 9. Release gates

| Gate | Required result |
|---|---|
| Foundation gate | Bot starts reliably, commands register, secrets stay private, permission errors are understandable. |
| Data gate | Restart does not lose scheduled jobs, cases, votes, tickets or temporary roles. |
| Dashboard gate | Unauthorized users cannot view/change a server; every change is versioned and auditable. |
| Module gate | Each command has normal, invalid-input, missing-permission, hierarchy and restart tests where applicable. |
| Billing gate | Client redirect cannot activate premium; only verified idempotent webhook/entitlement state can. |
| Beta gate | Real test servers complete setup, moderation, ticket and rollback drills without data leakage. |
| Launch gate | Policies, backups, monitoring, support, rate limits and recovery runbooks are live. |
| Scale gate | Add shards/workers only from measured guild/event/load data, not guesses. |

## 10. Research basis and constraints

The atlas reviewed representative official/documented systems rather than claiming to enumerate every Discord bot ever made:

- [Discord application commands](https://docs.discord.com/developers/interactions/application-commands)
- [Discord Gateway, intents and sharding](https://docs.discord.com/developers/events/gateway)
- [Carl-bot documentation](https://docs.carl.gg/)
- [Dyno modules](https://docs.dyno.gg/en/modules)
- [Dyno tickets](https://docs.dyno.gg/modules/tickets)
- [MEE6 Free/Premium comparison](https://help.mee6.xyz/en/articles/710936-mee6-free-vs-premium-plans-comparison)
- [YAGPDB](https://yagpdb.xyz/)
- [Sapphire documentation](https://docs.sapph.xyz/)
- [ProBot](https://probot.io/)
- [Tatsu leveling](https://tatsu.gg/leveling)
- [Tatsu economy](https://tatsu.gg/economy)
- [Arcane leveling](https://docs.arcane.bot/plugins/leveling/)
- [Ticket Tool](https://tickettool.xyz/)
- [Reaction Roles command overview](https://www.reactionroles.com/docs/commands-overview/)
- [GiveawayBot](https://giveawaybot.party/)
- [Statbot commands](https://docs.statbot.net/docs/usage/commands/overview)
- [Jockie Music commands](https://www.jockiemusic.com/commands)

Discord currently permits up to 100 global chat-input commands, so Prix uses stable top-level groups and many subcommands/actions. Privileged Message Content access is required for broad prefix handling and message filtering; minimize its use and prepare for Discord review rules. A single shared bot can vary nickname, prefix and message branding per server, but its global account avatar/username/bio cannot be independently changed for every guild. True custom-bot identity is a later isolated-hosting product.

## 11. Diary template

```text
DATE:
PHASE: P__
SYSTEM/CATEGORY: F__ / C__
ACTION:
DASHBOARD_SETTING:
ENTITLEMENT_KEY:
LIMIT_KEY:
FILES:
EXPECTED_RESULT:
TESTS:
  [ ] normal
  [ ] invalid input
  [ ] permissions/hierarchy
  [ ] plan gate/quota
  [ ] restart/retry
  [ ] privacy/logging
RESULT: TODO / DOING / BLOCKED / DONE
NEXT:
```

**First implementation rule:** build P00–P04 and a small vertical slice of C02 Automod/Tickets before filling hundreds of commands. Every later action must plug into the same command editor, entitlement engine, audit trail and test contract.
