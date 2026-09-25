# Prix Day 5 — shipped command reference

450 executable actions. Prefix uses the same group/action names; replace `/` with your configured prefix. The original 615-action plan is a separate specification.

## Notes (15)

- `/notes add title:<title> text:<text>` — Save a private note. Permission: Everyone.
- `/notes show id:<id>` — Read one of your notes. Permission: Everyone.
- `/notes list` — List your active notes. Permission: Everyone.
- `/notes edit id:<id> text:<text>` — Replace note text. Permission: Everyone.
- `/notes delete id:<id>` — Permanently delete your note. Permission: Everyone.
- `/notes pin id:<id>` — Pin your note. Permission: Everyone.
- `/notes unpin id:<id>` — Unpin your note. Permission: Everyone.
- `/notes search query:<query>` — Search your note titles and text. Permission: Everyone.
- `/notes rename id:<id> title:<title>` — Rename your note. Permission: Everyone.
- `/notes append id:<id> text:<text>` — Append text to your note. Permission: Everyone.
- `/notes archive id:<id>` — Archive your note. Permission: Everyone.
- `/notes restore id:<id>` — Restore an archived note. Permission: Everyone.
- `/notes archived` — List your archived notes. Permission: Everyone.
- `/notes export` — Download your notes as JSON. Permission: Everyone.
- `/notes stats` — Count your notes and archives. Permission: Everyone.

## Reminders (15)

- `/reminders add minutes:<minutes> text:<text>` — Schedule a private reminder in minutes. Permission: Everyone.
- `/reminders list` — List your pending reminders. Permission: Everyone.
- `/reminders show id:<id>` — View one reminder. Permission: Everyone.
- `/reminders edit id:<id> text:<text>` — Change reminder text. Permission: Everyone.
- `/reminders cancel id:<id>` — Cancel a pending reminder. Permission: Everyone.
- `/reminders pause id:<id>` — Pause a reminder. Permission: Everyone.
- `/reminders resume id:<id>` — Resume a paused reminder in one minute. Permission: Everyone.
- `/reminders snooze id:<id> minutes:<minutes>` — Delay a reminder by minutes. Permission: Everyone.
- `/reminders reschedule id:<id> minutes:<minutes>` — Set minutes from now. Permission: Everyone.
- `/reminders completed` — List delivered or failed reminders. Permission: Everyone.
- `/reminders delete id:<id>` — Delete your reminder. Permission: Everyone.
- `/reminders clear` — Delete your completed reminders. Permission: Everyone.
- `/reminders search query:<query>` — Search your reminders. Permission: Everyone.
- `/reminders stats` — Count reminders by status. Permission: Everyone.
- `/reminders timezone` — Show the server display timezone. Permission: Everyone.

## Polls (15)

- `/polls create question:<question> options:<options>` — Create a poll; separate options with commas. Permission: Everyone.
- `/polls vote id:<id> choice:<choice>` — Vote for an option number. Permission: Everyone.
- `/polls unvote id:<id>` — Remove your vote. Permission: Everyone.
- `/polls results id:<id>` — Show vote totals. Permission: Everyone.
- `/polls list` — List open polls. Permission: Everyone.
- `/polls close id:<id>` — Close your poll or a poll you moderate. Permission: Everyone.
- `/polls reopen id:<id>` — Reopen a poll. Permission: Everyone.
- `/polls delete id:<id>` — Delete your poll. Permission: Everyone.
- `/polls question id:<id> text:<text>` — Change a poll question. Permission: Everyone.
- `/polls options id:<id> options:<options>` — Replace options before anyone votes. Permission: Everyone.
- `/polls anonymous id:<id>` — Hide voter identities in results. Permission: Everyone.
- `/polls public id:<id>` — Publish totals; votes stay anonymous. Permission: Everyone.
- `/polls my` — List polls you created. Permission: Everyone.
- `/polls info id:<id>` — Show poll settings and creator. Permission: Everyone.
- `/polls export id:<id>` — Download poll totals as JSON. Permission: Everyone.

## Suggestions (15)

- `/suggestions submit text:<text>` — Submit a server suggestion. Permission: Everyone.
- `/suggestions view id:<id>` — View an idea and its score. Permission: Everyone.
- `/suggestions list` — List recent suggestions. Permission: Everyone.
- `/suggestions vote id:<id> choice:<choice>` — Vote yes (1) or no (2). Permission: Everyone.
- `/suggestions unvote id:<id>` — Remove your vote. Permission: Everyone.
- `/suggestions approve id:<id> reason:<reason>` — Approve a suggestion. Permission: Manage Server.
- `/suggestions reject id:<id> reason:<reason>` — Reject a suggestion. Permission: Manage Server.
- `/suggestions implement id:<id> reason:<reason>` — Mark a suggestion implemented. Permission: Manage Server.
- `/suggestions edit id:<id> text:<text>` — Edit your pending suggestion. Permission: Everyone.
- `/suggestions withdraw id:<id>` — Withdraw your pending suggestion. Permission: Everyone.
- `/suggestions comment id:<id> text:<text>` — Add feedback to a suggestion. Permission: Everyone.
- `/suggestions comments id:<id>` — Read recent feedback. Permission: Everyone.
- `/suggestions status state:<state>` — List ideas with a chosen status. Permission: Everyone.
- `/suggestions stats` — Count ideas by status. Permission: Everyone.
- `/suggestions export` — Download recent suggestions. Permission: Manage Server.

## Tags (15)

- `/tags create name:<name> text:<text>` — Create a reusable answer. Permission: Everyone.
- `/tags get name:<name>` — Read a tag by name. Permission: Everyone.
- `/tags list` — List server tags. Permission: Everyone.
- `/tags edit name:<name> text:<text>` — Edit a tag you own. Permission: Everyone.
- `/tags delete name:<name>` — Delete a tag you own. Permission: Everyone.
- `/tags rename name:<name> new-name:<new-name>` — Rename your tag. Permission: Everyone.
- `/tags search query:<query>` — Search server tags. Permission: Everyone.
- `/tags info name:<name>` — Show tag ownership and dates. Permission: Everyone.
- `/tags raw name:<name>` — Download the literal tag text. Permission: Everyone.
- `/tags random` — Read a random tag. Permission: Everyone.
- `/tags clone name:<name> new-name:<new-name>` — Copy a tag to a new name. Permission: Everyone.
- `/tags transfer name:<name> member:<@member>` — Transfer your tag to a member. Permission: Everyone.
- `/tags lock name:<name>` — Prevent owner edits to a tag. Permission: Manage Server.
- `/tags unlock name:<name>` — Allow tag owner edits again. Permission: Manage Server.
- `/tags stats` — Count server tags. Permission: Everyone.

## Welcome (15)

- `/welcome status` — Show welcome settings. Permission: Manage Server.
- `/welcome enable` — Enable join messages. Permission: Manage Server.
- `/welcome disable` — Disable join messages. Permission: Manage Server.
- `/welcome channel channel:<#channel>` — Set the welcome channel. Permission: Manage Server.
- `/welcome message text:<text>` — Set text with {{user}} and {{server}}. Permission: Manage Server.
- `/welcome banner url:<url>` — Set an HTTPS banner URL. Permission: Manage Server.
- `/welcome color hex:<hex>` — Set a six-digit HEX accent. Permission: Manage Server.
- `/welcome preview` — Preview your welcome message privately. Permission: Manage Server.
- `/welcome test` — Send one welcome test to the configured channel. Permission: Manage Server.
- `/welcome dm enabled:<enabled>` — Enable or disable welcome DMs. Permission: Manage Server.
- `/welcome join-role role:<@role>` — Add an automatic join role. Permission: Manage Server.
- `/welcome remove-role role:<@role>` — Remove an automatic join role. Permission: Manage Server.
- `/welcome joins` — Show recorded recent joins. Permission: Manage Server.
- `/welcome reset` — Disable and reset welcome settings. Permission: Manage Server.
- `/welcome variables` — Show supported message variables. Permission: Manage Server.

## Levels (15)

- `/levels rank member:<@member>` — Show a member rank and XP. Permission: Everyone.
- `/levels leaderboard` — Show the top 15 members. Permission: Everyone.
- `/levels profile` — Show your XP progress. Permission: Everyone.
- `/levels enable` — Enable chat XP. Permission: Manage Server.
- `/levels disable` — Disable chat XP. Permission: Manage Server.
- `/levels channel channel:<#channel>` — Set the level announcement channel. Permission: Manage Server.
- `/levels xp-rate amount:<amount>` — Set XP per eligible message. Permission: Manage Server.
- `/levels cooldown seconds:<seconds>` — Set seconds between XP awards. Permission: Manage Server.
- `/levels reset confirm:<confirm>` — Reset all XP after explicit confirmation. Permission: Manage Server.
- `/levels reset-user member:<@member>` — Reset one member XP. Permission: Manage Server.
- `/levels give member:<@member> amount:<amount>` — Grant XP with an audit record. Permission: Manage Server.
- `/levels remove member:<@member> amount:<amount>` — Remove XP with an audit record. Permission: Manage Server.
- `/levels rewards` — List level role rewards. Permission: Everyone.
- `/levels reward-add level:<level> role:<@role>` — Add a role reward at a level. Permission: Manage Server.
- `/levels reward-remove level:<level>` — Remove a level reward. Permission: Manage Server.

## Logging (15)

- `/logging status` — Show event logging settings. Permission: Manage Server.
- `/logging enable` — Enable selected event logging. Permission: Manage Server.
- `/logging disable` — Disable event logging. Permission: Manage Server.
- `/logging channel channel:<#channel>` — Set an event notification channel. Permission: Manage Server.
- `/logging events` — List supported events. Permission: Manage Server.
- `/logging event-enable event:<event>` — Enable one supported event. Permission: Manage Server.
- `/logging event-disable event:<event>` — Disable one event. Permission: Manage Server.
- `/logging recent` — Show 15 recent events. Permission: Manage Server.
- `/logging search query:<query>` — Search event action names. Permission: Manage Server.
- `/logging member member:<@member>` — Show events for one member. Permission: Manage Server.
- `/logging action name:<name>` — Show events for an exact action. Permission: Manage Server.
- `/logging stats` — Count stored events. Permission: Manage Server.
- `/logging export` — Download the latest 500 event records. Permission: Manage Server.
- `/logging retention days:<days>` — Set event retention days. Permission: Manage Server.
- `/logging clear confirm:<confirm>` — Clear event logs after confirmation. Permission: Manage Server.

## Server Management (25)

- `/management channel-create name:<name>` — Create a text channel. Permission: Manage Channels.
- `/management category-create name:<name>` — Create a channel category. Permission: Manage Channels.
- `/management voice-create name:<name>` — Create a voice channel. Permission: Manage Channels.
- `/management channel-rename channel:<channel> name:<name>` — Rename a channel. Permission: Manage Channels.
- `/management channel-topic channel:<channel> text:<text>` — Set a text channel topic. Permission: Manage Channels.
- `/management channel-delete channel:<channel> confirm:<confirm>` — Delete one channel after confirmation. Permission: Manage Channels.
- `/management channel-move channel:<channel> category-id:<category-id>` — Move a channel under a category ID. Permission: Manage Channels.
- `/management slowmode channel:<channel> seconds:<seconds>` — Set channel slowmode. Permission: Manage Channels.
- `/management voice-limit channel:<channel> limit:<limit>` — Set a voice room user limit. Permission: Manage Channels.
- `/management voice-bitrate channel:<channel> kbps:<kbps>` — Set voice bitrate in kbps. Permission: Manage Channels.
- `/management thread-create channel:<channel> name:<name>` — Create a public thread. Permission: Manage Channels.
- `/management thread-archive channel:<channel>` — Archive one thread. Permission: Manage Threads.
- `/management thread-unarchive channel:<channel>` — Unarchive one thread. Permission: Manage Threads.
- `/management thread-lock channel:<channel>` — Lock one thread. Permission: Manage Threads.
- `/management thread-unlock channel:<channel>` — Unlock one thread. Permission: Manage Threads.
- `/management invites` — List active server invites. Permission: Manage Server.
- `/management invite-create channel:<channel>` — Create a one-day, ten-use invite. Permission: Create Invite.
- `/management invite-revoke code:<code>` — Revoke a server invite code. Permission: Manage Server.
- `/management emojis` — List custom server emojis. Permission: Everyone.
- `/management stickers` — List server stickers. Permission: Everyone.
- `/management channel-info channel:<channel>` — Inspect a channel configuration. Permission: Everyone.
- `/management categories` — List server channel categories. Permission: Everyone.
- `/management threads` — List cached active threads you can view. Permission: Everyone.
- `/management permissions channel:<channel>` — Show your effective channel permissions. Permission: Everyone.
- `/management boost-capacity` — Show the server boost and media limits. Permission: Everyone.

## Embeds & Announcements (25)

- `/embeds create title:<title> text:<text>` — Save a new embed draft. Permission: Manage Server.
- `/embeds list` — List saved embed drafts. Permission: Manage Server.
- `/embeds show id:<id>` — Show a saved embed preview. Permission: Manage Server.
- `/embeds title id:<id> text:<text>` — Change an embed title. Permission: Manage Server.
- `/embeds description id:<id> text:<text>` — Change an embed description. Permission: Manage Server.
- `/embeds color id:<id> hex:<hex>` — Set a six-digit HEX accent. Permission: Manage Server.
- `/embeds footer id:<id> text:<text>` — Change footer text. Permission: Manage Server.
- `/embeds author id:<id> text:<text>` — Change embed author text. Permission: Manage Server.
- `/embeds image id:<id> url:<url>` — Set the large HTTPS image URL. Permission: Manage Server.
- `/embeds thumbnail id:<id> url:<url>` — Set an HTTPS thumbnail URL. Permission: Manage Server.
- `/embeds url id:<id> url:<url>` — Set the title link. Permission: Manage Server.
- `/embeds timestamp id:<id> enabled:<enabled>` — Show or hide the send timestamp. Permission: Manage Server.
- `/embeds field-add id:<id> name:<name> value:<value>` — Append an embed field. Permission: Manage Server.
- `/embeds field-remove id:<id> position:<position>` — Remove an embed field by position. Permission: Manage Server.
- `/embeds fields-clear id:<id>` — Remove all embed fields. Permission: Manage Server.
- `/embeds button-add id:<id> label:<label> url:<url>` — Add an HTTPS link button. Permission: Manage Server.
- `/embeds button-remove id:<id> position:<position>` — Remove a link button by position. Permission: Manage Server.
- `/embeds buttons-clear id:<id>` — Remove all link buttons. Permission: Manage Server.
- `/embeds validate id:<id>` — Validate a saved Discord message. Permission: Manage Server.
- `/embeds send id:<id> channel:<channel>` — Publish an embed to a permitted channel. Permission: Manage Server.
- `/embeds history id:<id>` — List recent sends of this embed. Permission: Manage Server.
- `/embeds clone id:<id> title:<title>` — Clone a saved embed. Permission: Manage Server.
- `/embeds delete id:<id>` — Delete a saved embed. Permission: Manage Server.
- `/embeds import json:<json>` — Import a Prix message-template JSON draft. Permission: Manage Server.
- `/embeds export id:<id>` — Export an embed as template JSON. Permission: Manage Server.

## Games & Puzzles (25)

- `/games addition` — Start an addition puzzle. Permission: Everyone.
- `/games subtraction` — Start a subtraction puzzle. Permission: Everyone.
- `/games multiplication` — Start a multiplication puzzle. Permission: Everyone.
- `/games division` — Start an exact division puzzle. Permission: Everyone.
- `/games sequence` — Complete a number sequence. Permission: Everyone.
- `/games scramble` — Unscramble a word. Permission: Everyone.
- `/games binary` — Convert a binary number to decimal. Permission: Everyone.
- `/games hex` — Convert a hexadecimal number to decimal. Permission: Everyone.
- `/games square` — Find the square of a number. Permission: Everyone.
- `/games sqrt` — Find a whole-number square root. Permission: Everyone.
- `/games percent` — Solve a percentage puzzle. Permission: Everyone.
- `/games anagram` — Identify a shuffled computing word. Permission: Everyone.
- `/games missing` — Find a missing arithmetic operand. Permission: Everyone.
- `/games compare` — Choose the larger of two numbers. Permission: Everyone.
- `/games alphabet` — Find a letter position in the alphabet. Permission: Everyone.
- `/games reverse` — Type a displayed word backwards. Permission: Everyone.
- `/games length` — Count letters in a displayed word. Permission: Everyone.
- `/games remainder` — Find the remainder of a division. Permission: Everyone.
- `/games answer text:<text>` — Answer your current puzzle. Permission: Everyone.
- `/games hint` — Show a hint; this round will not score. Permission: Everyone.
- `/games skip` — Reveal the answer and end your round. Permission: Everyone.
- `/games current` — Show your current puzzle. Permission: Everyone.
- `/games stats` — Show your wins and attempts. Permission: Everyone.
- `/games leaderboard` — Show this server puzzle leaderboard. Permission: Everyone.
- `/games reset confirm:<confirm>` — Delete your own puzzle progress. Permission: Everyone.

## Economy & Collectibles (25)

- `/economy balance` — Show your virtual point balance. Permission: Everyone.
- `/economy daily` — Claim daily non-cash points. Permission: Everyone.
- `/economy weekly` — Claim weekly non-cash points. Permission: Everyone.
- `/economy work` — Complete a cooldown-limited virtual task. Permission: Everyone.
- `/economy shop` — List fixed-price cosmetic collectibles. Permission: Everyone.
- `/economy buy item:<item>` — Buy a collectible using earned virtual points. Permission: Everyone.
- `/economy inventory` — List your owned collectibles. Permission: Everyone.
- `/economy equip item:<item>` — Display one owned collectible. Permission: Everyone.
- `/economy unequip` — Clear your equipped collectible. Permission: Everyone.
- `/economy profile` — Show your economy profile. Permission: Everyone.
- `/economy leaderboard` — Show the server earned-point leaderboard. Permission: Everyone.
- `/economy history` — Show your recent point ledger. Permission: Everyone.
- `/economy item item:<item>` — Inspect one collectible. Permission: Everyone.
- `/economy catalog` — Show collectible descriptions and prices. Permission: Everyone.
- `/economy collection` — Show collection completion. Permission: Everyone.
- `/economy gift member:<member> item:<item>` — Give an owned collectible to another member. Permission: Everyone.
- `/economy transfer member:<member> amount:<amount>` — Transfer earned virtual points to a member. Permission: Everyone.
- `/economy cooldowns` — Show your next earning times. Permission: Everyone.
- `/economy rules` — Explain virtual currency rules. Permission: Everyone.
- `/economy export` — Export your own economy record. Permission: Everyone.
- `/economy reset confirm:<confirm>` — Delete your points and collection. Permission: Everyone.
- `/economy donate amount:<amount>` — Donate earned points to the server total. Permission: Everyone.
- `/economy donations` — Show the server donation leaderboard. Permission: Everyone.
- `/economy rename name:<name>` — Set a display name for your equipped item. Permission: Everyone.
- `/economy stats` — Show aggregate server economy statistics. Permission: Everyone.

## Events & Community (25)

- `/events create title:<title> date:<date> text:<text>` — Create a community event draft. Permission: Manage Server.
- `/events list` — List published upcoming events. Permission: Everyone.
- `/events show id:<id>` — Show an event and attendance totals. Permission: Everyone.
- `/events edit id:<id> text:<text>` — Change event details. Permission: Manage Server.
- `/events rename id:<id> title:<title>` — Rename an event. Permission: Manage Server.
- `/events reschedule id:<id> date:<date>` — Change an event date. Permission: Manage Server.
- `/events publish id:<id>` — Publish an event. Permission: Manage Server.
- `/events cancel id:<id>` — Cancel an event. Permission: Manage Server.
- `/events delete id:<id>` — Delete a draft or cancelled event. Permission: Manage Server.
- `/events join id:<id>` — RSVP to an event. Permission: Everyone.
- `/events leave id:<id>` — Remove your RSVP. Permission: Everyone.
- `/events attendees id:<id>` — Show event attendee mentions. Permission: Everyone.
- `/events my` — List events you joined. Permission: Everyone.
- `/events capacity id:<id> capacity:<capacity>` — Set maximum attendees. Permission: Manage Server.
- `/events location id:<id> location:<location>` — Set event location text. Permission: Manage Server.
- `/events link id:<id> url:<url>` — Set an event reference URL. Permission: Manage Server.
- `/events note id:<id> text:<text>` — Append an event note. Permission: Manage Server.
- `/events search query:<query>` — Search published events. Permission: Everyone.
- `/events upcoming` — List events in the next seven days. Permission: Everyone.
- `/events past` — List past published events. Permission: Everyone.
- `/events drafts` — List event drafts. Permission: Manage Server.
- `/events export` — Export published event details. Permission: Manage Server.
- `/events stats` — Count events by status. Permission: Manage Server.
- `/events announce id:<id> channel:<channel>` — Post a published event in a channel. Permission: Manage Server.
- `/events clone id:<id> title:<title>` — Copy an event to a new draft. Permission: Manage Server.

## Productivity & Study (25)

- `/productivity task-add title:<title> text:<text>` — Create a private task. Permission: Everyone.
- `/productivity task-list` — List your active tasks. Permission: Everyone.
- `/productivity task-show id:<id>` — Show one private task. Permission: Everyone.
- `/productivity task-edit id:<id> text:<text>` — Edit task details. Permission: Everyone.
- `/productivity task-rename id:<id> title:<title>` — Change a task title. Permission: Everyone.
- `/productivity task-done id:<id>` — Mark a task completed. Permission: Everyone.
- `/productivity task-reopen id:<id>` — Reopen your task. Permission: Everyone.
- `/productivity task-delete id:<id>` — Delete your task. Permission: Everyone.
- `/productivity task-priority id:<id> priority:<priority>` — Set priority from 1 to 5. Permission: Everyone.
- `/productivity task-due id:<id> date:<date>` — Set a task deadline (ISO with timezone). Permission: Everyone.
- `/productivity task-search query:<query>` — Search your task titles and text. Permission: Everyone.
- `/productivity task-completed` — List completed tasks. Permission: Everyone.
- `/productivity task-overdue` — List your overdue tasks. Permission: Everyone.
- `/productivity task-export` — Export your tasks as JSON. Permission: Everyone.
- `/productivity task-stats` — Count your task statuses. Permission: Everyone.
- `/productivity card-add question:<question> answer:<answer>` — Save a private study question and answer. Permission: Everyone.
- `/productivity card-list` — List your study cards. Permission: Everyone.
- `/productivity card-quiz` — Get one of your study questions. Permission: Everyone.
- `/productivity card-answer id:<id>` — Reveal a study card answer. Permission: Everyone.
- `/productivity card-delete id:<id>` — Delete a study card. Permission: Everyone.
- `/productivity focus-start minutes:<minutes> subject:<subject>` — Start a persistent focus timer. Permission: Everyone.
- `/productivity focus-status` — Show your active focus session. Permission: Everyone.
- `/productivity focus-cancel` — Cancel your active focus session. Permission: Everyone.
- `/productivity focus-finish` — Complete a focus session after its timer ends. Permission: Everyone.
- `/productivity focus-history` — Show your recent completed focus sessions. Permission: Everyone.

## Profiles & Preferences (25)

- `/profiles show member:<member>` — Show your profile or a public member profile. Permission: Everyone.
- `/profiles bio text:<text>` — Set your server profile bio. Permission: Everyone.
- `/profiles title text:<text>` — Set your profile title. Permission: Everyone.
- `/profiles color hex:<hex>` — Set a profile accent colour. Permission: Everyone.
- `/profiles banner url:<url>` — Set an HTTPS profile image. Permission: Everyone.
- `/profiles website url:<url>` — Set your public website link. Permission: Everyone.
- `/profiles timezone timezone:<timezone>` — Set an IANA display timezone. Permission: Everyone.
- `/profiles language language:<language>` — Set your preferred language label. Permission: Everyone.
- `/profiles pronouns text:<text>` — Set optional profile pronouns. Permission: Everyone.
- `/profiles interests text:<text>` — Set comma-separated interests. Permission: Everyone.
- `/profiles favorite-game text:<text>` — Set your favourite game. Permission: Everyone.
- `/profiles favorite-book text:<text>` — Set your favourite book. Permission: Everyone.
- `/profiles status text:<text>` — Set a short profile status. Permission: Everyone.
- `/profiles visibility public:<public>` — Make your profile public or private. Permission: Everyone.
- `/profiles clear-bio` — Remove your bio. Permission: Everyone.
- `/profiles clear-banner` — Remove your banner. Permission: Everyone.
- `/profiles clear-website` — Remove your website. Permission: Everyone.
- `/profiles clear-pronouns` — Remove your pronouns. Permission: Everyone.
- `/profiles export` — Export your own profile. Permission: Everyone.
- `/profiles delete confirm:<confirm>` — Delete your Prix profile. Permission: Everyone.
- `/profiles preview` — Preview your own profile. Permission: Everyone.
- `/profiles directory` — List public profiles in this server. Permission: Everyone.
- `/profiles search query:<query>` — Search public profile titles and bios. Permission: Everyone.
- `/profiles time` — Show your local time from profile settings. Permission: Everyone.
- `/profiles privacy` — Show profile privacy and storage details. Permission: Everyone.

## Knowledge & FAQ (25)

- `/knowledge create title:<title> text:<text>` — Create a server knowledge article. Permission: Manage Server.
- `/knowledge show id:<id>` — Read a published article. Permission: Everyone.
- `/knowledge list` — List published articles. Permission: Everyone.
- `/knowledge search query:<query>` — Search published articles. Permission: Everyone.
- `/knowledge edit id:<id> text:<text>` — Replace article text. Permission: Manage Server.
- `/knowledge rename id:<id> title:<title>` — Rename an article. Permission: Manage Server.
- `/knowledge delete id:<id>` — Delete an article. Permission: Manage Server.
- `/knowledge publish id:<id>` — Publish a draft article. Permission: Manage Server.
- `/knowledge unpublish id:<id>` — Return an article to drafts. Permission: Manage Server.
- `/knowledge drafts` — List staff-only draft articles. Permission: Manage Server.
- `/knowledge archive id:<id>` — Archive an article. Permission: Manage Server.
- `/knowledge restore id:<id>` — Restore an archived article as a draft. Permission: Manage Server.
- `/knowledge archived` — List archived articles. Permission: Manage Server.
- `/knowledge append id:<id> text:<text>` — Append text to an article. Permission: Manage Server.
- `/knowledge clone id:<id> title:<title>` — Copy an article into a new draft. Permission: Manage Server.
- `/knowledge pin id:<id>` — Feature an article. Permission: Manage Server.
- `/knowledge unpin id:<id>` — Unfeature an article. Permission: Manage Server.
- `/knowledge featured` — List featured published articles. Permission: Everyone.
- `/knowledge topic id:<id> topic:<topic>` — Set an article topic. Permission: Manage Server.
- `/knowledge topics` — List published article topics. Permission: Everyone.
- `/knowledge by-topic topic:<topic>` — List articles in a topic. Permission: Everyone.
- `/knowledge random` — Read a random published article. Permission: Everyone.
- `/knowledge export` — Export published articles as JSON. Permission: Manage Server.
- `/knowledge stats` — Show published knowledge statistics. Permission: Everyone.
- `/knowledge link id:<id> url:<url>` — Set a reference URL for an article. Permission: Manage Server.

## Analytics & Insights (25)

- `/analytics overview` — Summarize this server command metrics. Permission: Manage Server.
- `/analytics commands` — Rank commands by usage. Permission: Manage Server.
- `/analytics errors` — Rank commands by failed executions. Permission: Manage Server.
- `/analytics latency` — Show measured average command time. Permission: Manage Server.
- `/analytics hourly` — Show command totals by hour. Permission: Manage Server.
- `/analytics daily` — Show command totals by date. Permission: Manage Server.
- `/analytics success-rate` — Show measured command success rate. Permission: Manage Server.
- `/analytics command command:<command>` — Inspect one command metric ID. Permission: Manage Server.
- `/analytics warnings` — Count stored moderation warnings. Permission: Manage Server.
- `/analytics moderation` — Count audit actions by action name. Permission: Manage Server.
- `/analytics moderators` — Count audit actions by staff member. Permission: Manage Server.
- `/analytics tickets` — Count tickets by status. Permission: Manage Server.
- `/analytics ticket-priority` — Count tickets by priority. Permission: Manage Server.
- `/analytics ticket-staff` — Count tickets by assigned staff. Permission: Manage Server.
- `/analytics community` — Count community records by category. Permission: Manage Server.
- `/analytics polls` — Show stored poll count and vote totals. Permission: Manage Server.
- `/analytics suggestions` — Count suggestions by status. Permission: Manage Server.
- `/analytics levels` — Show aggregate XP and ranked member count. Permission: Manage Server.
- `/analytics events` — Count logged community events by action. Permission: Manage Server.
- `/analytics growth` — Summarize recorded join and leave events. Permission: Manage Server.
- `/analytics settings` — Show settings version and update time. Permission: Manage Server.
- `/analytics usage-today` — Show total metered command uses today. Permission: Manage Server.
- `/analytics export` — Export server command metrics as JSON. Permission: Manage Server.
- `/analytics retention` — Show oldest and newest metric buckets. Permission: Manage Server.
- `/analytics health` — Check this bot database and gateway. Permission: Manage Server.

## Utility (15)

- `/utility ping` — Check bot response and gateway latency. Permission: Everyone.
- `/utility choose choices:<one, two>` — Choose one item from a comma-separated list. Permission: Everyone.
- `/utility roll sides:<6> dice:<2>` — Roll virtual dice without wagers. Permission: Everyone.
- `/utility random minimum:<1> maximum:<100>` — Pick a random whole number in a range. Permission: Everyone.
- `/utility timestamp date:<2026-09-27 18:30>` — Create a Discord timestamp from India time or ISO. Permission: Everyone.
- `/utility calculate expression:<25 * 4 + 10>` — Calculate basic arithmetic safely. Permission: Everyone.
- `/utility color hex:<#ff496f>` — Preview a HEX colour and RGB value. Permission: Everyone.
- `/utility reverse text:<Prix bot>` — Reverse supplied text. Permission: Everyone.
- `/utility uppercase text:<Prix bot>` — Convert supplied text to uppercase. Permission: Everyone.
- `/utility lowercase text:<PRIX BOT>` — Convert supplied text to lowercase. Permission: Everyone.
- `/utility length text:<Prix bot>` — Count characters and UTF-8 bytes. Permission: Everyone.
- `/utility wordcount text:<your text>` — Count words, lines and characters. Permission: Everyone.
- `/utility percent percentage:<20> number:<149>` — Calculate a percentage of a number. Permission: Everyone.
- `/utility convert value:<5> from:<km> to:<mi>` — Convert common distance units. Permission: Everyone.
- `/utility format-number number:<1000000>` — Format a number using Indian grouping. Permission: Everyone.

## Information (15)

- `/info server` — Show server identity and statistics. Permission: Everyone.
- `/info user member:<@member>` — Show account and membership information. Permission: Everyone.
- `/info avatar member:<@member>` — Show a member avatar at full size. Permission: Everyone.
- `/info role role:<@role>` — Show role colour, hierarchy and member count. Permission: Everyone.
- `/info channel channel:<#channel>` — Show channel type, topic and creation date. Permission: Everyone.
- `/info membercount` — Show total and cached member counts. Permission: Everyone.
- `/info bot` — Show Prix version, uptime and shard details. Permission: Everyone.
- `/info uptime` — Show how long Prix has been online. Permission: Everyone.
- `/info permissions member:<@member>` — List important member permissions. Permission: Everyone.
- `/info snowflake id:<id>` — Decode a Discord ID creation timestamp. Permission: Everyone.
- `/info emoji emoji:<emoji>` — Inspect a custom or Unicode emoji. Permission: Everyone.
- `/info boosts` — Show server boost level and count. Permission: Everyone.
- `/info features` — List Discord features enabled for the server. Permission: Everyone.
- `/info roles` — Summarize the server role collection. Permission: Everyone.
- `/info channels` — Summarize server channels by type. Permission: Everyone.

## Moderation (15)

- `/moderation warn member:<@member> reason:<reason>` — Record a warning for a member. Permission: Moderate Members.
- `/moderation warnings member:<@member>` — List recorded warnings. Permission: Moderate Members.
- `/moderation clear-warnings member:<@member> reason:<reason> confirm:<true>` — Clear recorded warnings. Permission: Moderate Members.
- `/moderation timeout member:<@member> minutes:<10> reason:<reason>` — Temporarily restrict a member. Permission: Moderate Members.
- `/moderation untimeout member:<@member> reason:<reason>` — Remove a member timeout. Permission: Moderate Members.
- `/moderation kick member:<@member> reason:<reason> confirm:<true>` — Remove a member from the server. Permission: Kick Members.
- `/moderation ban member:<@member> reason:<reason> confirm:<true>` — Ban a member after hierarchy checks. Permission: Ban Members.
- `/moderation unban user-id:<id> reason:<reason>` — Remove a ban using a user ID. Permission: Ban Members.
- `/moderation purge amount:<25> confirm:<true for 50+>` — Delete a limited number of recent messages. Permission: Manage Messages.
- `/moderation slowmode seconds:<10>` — Set channel slowmode delay. Permission: Manage Channels.
- `/moderation lock reason:<reason>` — Prevent members from sending in a channel. Permission: Manage Channels.
- `/moderation unlock` — Restore member sending permissions. Permission: Manage Channels.
- `/moderation nickname member:<@member> name:<new name>` — Set or reset a member nickname. Permission: Manage Nicknames.
- `/moderation cases` — List recent moderation audit cases. Permission: Moderate Members.
- `/moderation case id:<case id>` — Inspect a moderation case by ID. Permission: Moderate Members.

## Roles (15)

- `/roles add member:<@member> role:<@role>` — Add a manageable role to a member. Permission: Manage Roles.
- `/roles remove member:<@member> role:<@role>` — Remove a manageable role. Permission: Manage Roles.
- `/roles toggle member:<@member> role:<@role>` — Toggle a manageable role. Permission: Manage Roles.
- `/roles info role:<@role>` — Show details for one role. Permission: Everyone.
- `/roles list` — List the server highest roles. Permission: Everyone.
- `/roles create name:<name> color:<#hex>` — Create a new server role. Permission: Manage Roles.
- `/roles delete role:<@role>` — Delete a manageable role. Permission: Manage Roles.
- `/roles rename role:<@role> name:<name>` — Rename a manageable role. Permission: Manage Roles.
- `/roles color role:<@role> hex:<#ff496f>` — Change a manageable role colour. Permission: Manage Roles.
- `/roles members role:<@role>` — Show a sample and count of role members. Permission: Everyone.
- `/roles hoist role:<@role> enabled:<true>` — Toggle separate member-list display. Permission: Manage Roles.
- `/roles mentionable role:<@role> enabled:<false>` — Toggle whether everyone can mention a role. Permission: Manage Roles.
- `/roles copy role:<@role> name:<copy name>` — Copy safe visual settings from a role. Permission: Manage Roles.
- `/roles compare first:<@role> second:<@role>` — Compare two role hierarchy positions. Permission: Everyone.
- `/roles highest member:<@member>` — Show a member highest role. Permission: Everyone.

## Tickets (15)

- `/ticket open subject:<subject>` — Open a private support ticket. Permission: Everyone.
- `/ticket close reason:<reason>` — Close the current ticket channel. Permission: Everyone.
- `/ticket claim` — Assign the ticket to yourself. Permission: Ticket staff.
- `/ticket unclaim` — Release the ticket assignment. Permission: Ticket staff.
- `/ticket add member:<@member>` — Add a member to the ticket. Permission: Ticket staff.
- `/ticket remove member:<@member>` — Remove a member from the ticket. Permission: Ticket staff.
- `/ticket rename name:<new name>` — Rename the ticket channel. Permission: Ticket staff.
- `/ticket priority level:<high>` — Set the ticket priority. Permission: Ticket staff.
- `/ticket info` — Show current ticket status. Permission: Everyone.
- `/ticket list` — List recent open tickets. Permission: Ticket staff.
- `/ticket my` — List your own recent tickets. Permission: Everyone.
- `/ticket stats` — Show server ticket status counts. Permission: Ticket staff.
- `/ticket subject text:<new subject>` — Change the current ticket subject. Permission: Everyone.
- `/ticket reopen` — Reopen a preserved closed ticket. Permission: Ticket staff.
- `/ticket staff` — Show configured ticket staff roles. Permission: Everyone.

## AutoMod (15)

- `/automod status` — Show active automatic moderation rules. Permission: Manage Server.
- `/automod enable` — Enable automatic moderation. Permission: Manage Server.
- `/automod disable` — Disable automatic moderation. Permission: Manage Server.
- `/automod add-word word:<phrase>` — Add a blocked word or phrase. Permission: Manage Server.
- `/automod remove-word word:<phrase>` — Remove a blocked phrase. Permission: Manage Server.
- `/automod words` — List configured phrases privately. Permission: Manage Server.
- `/automod links mode:<block>` — Allow or block external links. Permission: Manage Server.
- `/automod invites mode:<block>` — Allow or block Discord invites. Permission: Manage Server.
- `/automod caps percentage:<75>` — Set the excessive-capitals percentage. Permission: Manage Server.
- `/automod mentions maximum:<5>` — Set maximum mentions per message. Permission: Manage Server.
- `/automod reset` — Reset AutoMod rules to safe defaults. Permission: Manage Server.
- `/automod exempt-role role:<@role>` — Exempt a role from AutoMod. Permission: Manage Server.
- `/automod unexempt-role role:<@role>` — Remove an AutoMod role exemption. Permission: Manage Server.
- `/automod exempt-channel channel:<#channel>` — Exempt a channel from AutoMod. Permission: Manage Server.
- `/automod unexempt-channel channel:<#channel>` — Remove a channel exemption. Permission: Manage Server.

## Fun (15)

- `/fun coin` — Flip a virtual coin without wagers. Permission: Everyone.
- `/fun dice sides:<6>` — Roll a virtual die without wagers. Permission: Everyone.
- `/fun rps choice:<rock>` — Play rock-paper-scissors against Prix. Permission: Everyone.
- `/fun shuffle items:<a,b,c>` — Shuffle a comma-separated list. Permission: Everyone.
- `/fun magic8 question:<Will we ship?>` — Ask a lighthearted yes-or-no question. Permission: Everyone.
- `/fun math difficulty:<easy>` — Get a quick arithmetic challenge. Permission: Everyone.
- `/fun trivia` — Get a short general-knowledge question. Permission: Everyone.
- `/fun scramble` — Unscramble a random word. Permission: Everyone.
- `/fun number guess:<5>` — Guess Prix number from one to ten. Permission: Everyone.
- `/fun rate thing:<server banner>` — Playfully score an object or idea, not a person. Permission: Everyone.
- `/fun fact` — Show a general-knowledge fact. Permission: Everyone.
- `/fun joke` — Show a family-friendly tech joke. Permission: Everyone.
- `/fun would-you-rather` — Show a safe community icebreaker. Permission: Everyone.
- `/fun odd-even choice:<odd> number:<3>` — Make a no-stakes odd-or-even prediction. Permission: Everyone.
- `/fun teams members:<a,b,c,d> teams:<2>` — Randomly split a list into teams. Permission: Everyone.
