# Prix Day7 command reference

512 implemented catalog actions. Replace / with your saved prefix for prefix syntax. Staff/private prefix responses may arrive in DMs.

## Notes

- `/notes add title:<title> text:<text>` — Save a private note. Permission: Everyone. ID: `notes.add`.
- `/notes show id:<id>` — Read one of your notes. Permission: Everyone. ID: `notes.show`.
- `/notes list` — List your active notes. Permission: Everyone. ID: `notes.list`.
- `/notes edit id:<id> text:<text>` — Replace note text. Permission: Everyone. ID: `notes.edit`.
- `/notes delete id:<id>` — Permanently delete your note. Permission: Everyone. ID: `notes.delete`.
- `/notes pin id:<id>` — Pin your note. Permission: Everyone. ID: `notes.pin`.
- `/notes unpin id:<id>` — Unpin your note. Permission: Everyone. ID: `notes.unpin`.
- `/notes search query:<query>` — Search your note titles and text. Permission: Everyone. ID: `notes.search`.
- `/notes rename id:<id> title:<title>` — Rename your note. Permission: Everyone. ID: `notes.rename`.
- `/notes append id:<id> text:<text>` — Append text to your note. Permission: Everyone. ID: `notes.append`.
- `/notes archive id:<id>` — Archive your note. Permission: Everyone. ID: `notes.archive`.
- `/notes restore id:<id>` — Restore an archived note. Permission: Everyone. ID: `notes.restore`.
- `/notes archived` — List your archived notes. Permission: Everyone. ID: `notes.archived`.
- `/notes export` — Download your notes as JSON. Permission: Everyone. ID: `notes.export`.
- `/notes stats` — Count your notes and archives. Permission: Everyone. ID: `notes.stats`.

## Reminders

- `/schedule create name:<Entry name> text:<Message text> channel:<Target text channel> minutes:<Minutes from now>` — Schedule a one-time channel announcement. Permission: Manage Server. ID: `reminders.schedule-create`.
- `/schedule list page:[Page number]` — List pending announcements. Permission: Manage Server. ID: `reminders.schedule-list`.
- `/schedule show id:<Full entry ID from the list command>` — Inspect an announcement and delivery status. Permission: Manage Server. ID: `reminders.schedule-show`.
- `/schedule edit id:<Full entry ID from the list command> text:<Message text>` — Edit text before delivery. Permission: Manage Server. ID: `reminders.schedule-edit`.
- `/schedule pause id:<Full entry ID from the list command>` — Pause a pending announcement. Permission: Manage Server. ID: `reminders.schedule-pause`.
- `/schedule resume id:<Full entry ID from the list command>` — Resume a paused announcement. Permission: Manage Server. ID: `reminders.schedule-resume`.
- `/schedule cancel id:<Full entry ID from the list command>` — Cancel a pending announcement. Permission: Manage Server. ID: `reminders.schedule-cancel`.
- `/schedule reschedule id:<Full entry ID from the list command> minutes:<Minutes from now>` — Choose a new delivery time for an unsent announcement. Permission: Manage Server. ID: `reminders.schedule-reschedule`.
- `/schedule delete id:<Full entry ID from the list command> confirm:<Confirm this change>` — Delete a stopped or completed announcement. Permission: Manage Server. ID: `reminders.schedule-delete`.
- `/schedule history page:[Page number]` — Show completed, cancelled or failed announcements. Permission: Manage Server. ID: `reminders.schedule-history`.
- `/reminders add minutes:<minutes> text:<text>` — Schedule a private reminder in minutes. Permission: Everyone. ID: `reminders.add`.
- `/reminders list` — List your pending reminders. Permission: Everyone. ID: `reminders.list`.
- `/reminders show id:<id>` — View one reminder. Permission: Everyone. ID: `reminders.show`.
- `/reminders edit id:<id> text:<text>` — Change reminder text. Permission: Everyone. ID: `reminders.edit`.
- `/reminders cancel id:<id>` — Cancel a pending reminder. Permission: Everyone. ID: `reminders.cancel`.
- `/reminders pause id:<id>` — Pause a reminder. Permission: Everyone. ID: `reminders.pause`.
- `/reminders resume id:<id>` — Resume a paused reminder in one minute. Permission: Everyone. ID: `reminders.resume`.
- `/reminders snooze id:<id> minutes:<minutes>` — Delay a reminder by minutes. Permission: Everyone. ID: `reminders.snooze`.
- `/reminders reschedule id:<id> minutes:<minutes>` — Set minutes from now. Permission: Everyone. ID: `reminders.reschedule`.
- `/reminders completed` — List delivered or failed reminders. Permission: Everyone. ID: `reminders.completed`.
- `/reminders delete id:<id>` — Delete your reminder. Permission: Everyone. ID: `reminders.delete`.
- `/reminders clear` — Delete your completed reminders. Permission: Everyone. ID: `reminders.clear`.
- `/reminders search query:<query>` — Search your reminders. Permission: Everyone. ID: `reminders.search`.
- `/reminders stats` — Count reminders by status. Permission: Everyone. ID: `reminders.stats`.
- `/reminders timezone` — Show the server display timezone. Permission: Everyone. ID: `reminders.timezone`.

## Polls

- `/polls create question:<question> options:<options>` — Create a poll; separate options with commas. Permission: Everyone. ID: `polls.create`.
- `/polls vote id:<id> choice:<choice>` — Vote for an option number. Permission: Everyone. ID: `polls.vote`.
- `/polls unvote id:<id>` — Remove your vote. Permission: Everyone. ID: `polls.unvote`.
- `/polls results id:<id>` — Show vote totals. Permission: Everyone. ID: `polls.results`.
- `/polls list` — List open polls. Permission: Everyone. ID: `polls.list`.
- `/polls close id:<id>` — Close your poll or a poll you moderate. Permission: Everyone. ID: `polls.close`.
- `/polls reopen id:<id>` — Reopen a poll. Permission: Everyone. ID: `polls.reopen`.
- `/polls delete id:<id>` — Delete your poll. Permission: Everyone. ID: `polls.delete`.
- `/polls question id:<id> text:<text>` — Change a poll question. Permission: Everyone. ID: `polls.question`.
- `/polls options id:<id> options:<options>` — Replace options before anyone votes. Permission: Everyone. ID: `polls.options`.
- `/polls anonymous id:<id>` — Hide voter identities in results. Permission: Everyone. ID: `polls.anonymous`.
- `/polls public id:<id>` — Publish totals; votes stay anonymous. Permission: Everyone. ID: `polls.public`.
- `/polls my` — List polls you created. Permission: Everyone. ID: `polls.my`.
- `/polls info id:<id>` — Show poll settings and creator. Permission: Everyone. ID: `polls.info`.
- `/polls export id:<id>` — Download poll totals as JSON. Permission: Everyone. ID: `polls.export`.

## Suggestions

- `/suggestions submit text:<text>` — Submit a server suggestion. Permission: Everyone. ID: `suggestions.submit`.
- `/suggestions view id:<id>` — View an idea and its score. Permission: Everyone. ID: `suggestions.view`.
- `/suggestions list` — List recent suggestions. Permission: Everyone. ID: `suggestions.list`.
- `/suggestions vote id:<id> choice:<choice>` — Vote yes (1) or no (2). Permission: Everyone. ID: `suggestions.vote`.
- `/suggestions unvote id:<id>` — Remove your vote. Permission: Everyone. ID: `suggestions.unvote`.
- `/suggestions approve id:<id> reason:<reason>` — Approve a suggestion. Permission: Manage Server. ID: `suggestions.approve`.
- `/suggestions reject id:<id> reason:<reason>` — Reject a suggestion. Permission: Manage Server. ID: `suggestions.reject`.
- `/suggestions implement id:<id> reason:<reason>` — Mark a suggestion implemented. Permission: Manage Server. ID: `suggestions.implement`.
- `/suggestions edit id:<id> text:<text>` — Edit your pending suggestion. Permission: Everyone. ID: `suggestions.edit`.
- `/suggestions withdraw id:<id>` — Withdraw your pending suggestion. Permission: Everyone. ID: `suggestions.withdraw`.
- `/suggestions comment id:<id> text:<text>` — Add feedback to a suggestion. Permission: Everyone. ID: `suggestions.comment`.
- `/suggestions comments id:<id>` — Read recent feedback. Permission: Everyone. ID: `suggestions.comments`.
- `/suggestions status state:<state>` — List ideas with a chosen status. Permission: Everyone. ID: `suggestions.status`.
- `/suggestions stats` — Count ideas by status. Permission: Everyone. ID: `suggestions.stats`.
- `/suggestions export` — Download recent suggestions. Permission: Manage Server. ID: `suggestions.export`.

## Tags

- `/custom create name:<Entry name> text:<Message text>` — Create a safe custom prefix response. Permission: Manage Server. ID: `tags.custom-create`.
- `/custom edit id:<Full entry ID from the list command> text:<Message text>` — Edit a custom response. Permission: Manage Server. ID: `tags.custom-edit`.
- `/custom delete id:<Full entry ID from the list command> confirm:<Confirm this change>` — Delete a custom response. Permission: Manage Server. ID: `tags.custom-delete`.
- `/custom list page:[Page number]` — List custom responses for this server. Permission: Everyone. ID: `tags.custom-list`.
- `/custom show id:<Full entry ID from the list command>` — Show a custom response and its trigger. Permission: Everyone. ID: `tags.custom-show`.
- `/custom enable id:<Full entry ID from the list command>` — Enable a custom response. Permission: Manage Server. ID: `tags.custom-enable`.
- `/custom disable id:<Full entry ID from the list command>` — Disable a custom response. Permission: Manage Server. ID: `tags.custom-disable`.
- `/custom rename id:<Full entry ID from the list command> name:<Entry name>` — Change the custom prefix trigger. Permission: Manage Server. ID: `tags.custom-rename`.
- `/custom channel id:<Full entry ID from the list command> channel:<Target text channel>` — Restrict a response to one channel. Permission: Manage Server. ID: `tags.custom-channel`.
- `/custom clear-channel id:<Full entry ID from the list command>` — Allow a response in any eligible channel. Permission: Manage Server. ID: `tags.custom-clear-channel`.
- `/custom preview id:<Full entry ID from the list command>` — Preview response variables without publishing. Permission: Manage Server. ID: `tags.custom-preview`.
- `/custom run id:<Full entry ID from the list command>` — Run a saved response by ID. Permission: Everyone. ID: `tags.custom-run`.
- `/tags create name:<name> text:<text>` — Create a reusable answer. Permission: Everyone. ID: `tags.create`.
- `/tags get name:<name>` — Read a tag by name. Permission: Everyone. ID: `tags.get`.
- `/tags list` — List server tags. Permission: Everyone. ID: `tags.list`.
- `/tags edit name:<name> text:<text>` — Edit a tag you own. Permission: Everyone. ID: `tags.edit`.
- `/tags delete name:<name>` — Delete a tag you own. Permission: Everyone. ID: `tags.delete`.
- `/tags rename name:<name> new-name:<new-name>` — Rename your tag. Permission: Everyone. ID: `tags.rename`.
- `/tags search query:<query>` — Search server tags. Permission: Everyone. ID: `tags.search`.
- `/tags info name:<name>` — Show tag ownership and dates. Permission: Everyone. ID: `tags.info`.
- `/tags raw name:<name>` — Download the literal tag text. Permission: Everyone. ID: `tags.raw`.
- `/tags random` — Read a random tag. Permission: Everyone. ID: `tags.random`.
- `/tags clone name:<name> new-name:<new-name>` — Copy a tag to a new name. Permission: Everyone. ID: `tags.clone`.
- `/tags transfer name:<name> member:<@member>` — Transfer your tag to a member. Permission: Everyone. ID: `tags.transfer`.
- `/tags lock name:<name>` — Prevent owner edits to a tag. Permission: Manage Server. ID: `tags.lock`.
- `/tags unlock name:<name>` — Allow tag owner edits again. Permission: Manage Server. ID: `tags.unlock`.
- `/tags stats` — Count server tags. Permission: Everyone. ID: `tags.stats`.

## Welcome

- `/welcome status` — Show welcome settings. Permission: Manage Server. ID: `welcome.status`.
- `/welcome enable` — Enable join messages. Permission: Manage Server. ID: `welcome.enable`.
- `/welcome disable` — Disable join messages. Permission: Manage Server. ID: `welcome.disable`.
- `/welcome channel channel:<#channel>` — Set the welcome channel. Permission: Manage Server. ID: `welcome.channel`.
- `/welcome message text:<text>` — Set text with {{user}} and {{server}}. Permission: Manage Server. ID: `welcome.message`.
- `/welcome banner url:<url>` — Set an HTTPS banner URL. Permission: Manage Server. ID: `welcome.banner`.
- `/welcome color hex:<hex>` — Set a six-digit HEX accent. Permission: Manage Server. ID: `welcome.color`.
- `/welcome preview` — Preview your welcome message privately. Permission: Manage Server. ID: `welcome.preview`.
- `/welcome test` — Send one welcome test to the configured channel. Permission: Manage Server. ID: `welcome.test`.
- `/welcome dm enabled:<enabled>` — Enable or disable welcome DMs. Permission: Manage Server. ID: `welcome.dm`.
- `/welcome join-role role:<@role>` — Add an automatic join role. Permission: Manage Server. ID: `welcome.join-role`.
- `/welcome remove-role role:<@role>` — Remove an automatic join role. Permission: Manage Server. ID: `welcome.remove-role`.
- `/welcome joins` — Show recorded recent joins. Permission: Manage Server. ID: `welcome.joins`.
- `/welcome reset` — Disable and reset welcome settings. Permission: Manage Server. ID: `welcome.reset`.
- `/welcome variables` — Show supported message variables. Permission: Manage Server. ID: `welcome.variables`.

## Levels

- `/levels rank member:<@member>` — Show a member rank and XP. Permission: Everyone. ID: `levels.rank`.
- `/levels leaderboard` — Show the top 15 members. Permission: Everyone. ID: `levels.leaderboard`.
- `/levels profile` — Show your XP progress. Permission: Everyone. ID: `levels.profile`.
- `/levels enable` — Enable chat XP. Permission: Manage Server. ID: `levels.enable`.
- `/levels disable` — Disable chat XP. Permission: Manage Server. ID: `levels.disable`.
- `/levels channel channel:<#channel>` — Set the level announcement channel. Permission: Manage Server. ID: `levels.channel`.
- `/levels xp-rate amount:<amount>` — Set XP per eligible message. Permission: Manage Server. ID: `levels.xp-rate`.
- `/levels cooldown seconds:<seconds>` — Set seconds between XP awards. Permission: Manage Server. ID: `levels.cooldown`.
- `/levels reset confirm:<confirm>` — Reset all XP after explicit confirmation. Permission: Manage Server. ID: `levels.reset`.
- `/levels reset-user member:<@member>` — Reset one member XP. Permission: Manage Server. ID: `levels.reset-user`.
- `/levels give member:<@member> amount:<amount>` — Grant XP with an audit record. Permission: Manage Server. ID: `levels.give`.
- `/levels remove member:<@member> amount:<amount>` — Remove XP with an audit record. Permission: Manage Server. ID: `levels.remove`.
- `/levels rewards` — List level role rewards. Permission: Everyone. ID: `levels.rewards`.
- `/levels reward-add level:<level> role:<@role>` — Add a role reward at a level. Permission: Manage Server. ID: `levels.reward-add`.
- `/levels reward-remove level:<level>` — Remove a level reward. Permission: Manage Server. ID: `levels.reward-remove`.

## Logging

- `/logging status` — Show event logging settings. Permission: Manage Server. ID: `logging.status`.
- `/logging enable` — Enable selected event logging. Permission: Manage Server. ID: `logging.enable`.
- `/logging disable` — Disable event logging. Permission: Manage Server. ID: `logging.disable`.
- `/logging channel channel:<#channel>` — Set an event notification channel. Permission: Manage Server. ID: `logging.channel`.
- `/logging events` — List supported events. Permission: Manage Server. ID: `logging.events`.
- `/logging event-enable event:<event>` — Enable one supported event. Permission: Manage Server. ID: `logging.event-enable`.
- `/logging event-disable event:<event>` — Disable one event. Permission: Manage Server. ID: `logging.event-disable`.
- `/logging recent` — Show 15 recent events. Permission: Manage Server. ID: `logging.recent`.
- `/logging search query:<query>` — Search event action names. Permission: Manage Server. ID: `logging.search`.
- `/logging member member:<@member>` — Show events for one member. Permission: Manage Server. ID: `logging.member`.
- `/logging action name:<name>` — Show events for an exact action. Permission: Manage Server. ID: `logging.action`.
- `/logging stats` — Count stored events. Permission: Manage Server. ID: `logging.stats`.
- `/logging export` — Download the latest 500 event records. Permission: Manage Server. ID: `logging.export`.
- `/logging retention days:<days>` — Set event retention days. Permission: Manage Server. ID: `logging.retention`.
- `/logging clear confirm:<confirm>` — Clear event logs after confirmation. Permission: Manage Server. ID: `logging.clear`.

## Server Management

- `/backup create name:<Entry name>` — Snapshot prefix, appearance and module switches. Permission: Manage Server. ID: `management.backup-create`.
- `/backup list page:[Page number]` — List saved configuration snapshots. Permission: Manage Server. ID: `management.backup-list`.
- `/backup show id:<Full entry ID from the list command>` — Inspect the settings in a snapshot. Permission: Manage Server. ID: `management.backup-show`.
- `/backup diff id:<Full entry ID from the list command>` — Compare a snapshot with current configuration. Permission: Manage Server. ID: `management.backup-diff`.
- `/backup restore id:<Full entry ID from the list command> confirm:<Confirm this change>` — Restore snapshot fields; subscriptions stay unchanged. Permission: Manage Server. ID: `management.backup-restore`.
- `/backup rename id:<Full entry ID from the list command> name:<Entry name>` — Rename a configuration snapshot. Permission: Manage Server. ID: `management.backup-rename`.
- `/backup delete id:<Full entry ID from the list command> confirm:<Confirm this change>` — Delete a configuration snapshot. Permission: Manage Server. ID: `management.backup-delete`.
- `/backup export id:<Full entry ID from the list command>` — Download a configuration snapshot as JSON. Permission: Manage Server. ID: `management.backup-export`.
- `/management channel-create name:<name>` — Create a text channel. Permission: Manage Channels. ID: `management.channel-create`.
- `/management category-create name:<name>` — Create a channel category. Permission: Manage Channels. ID: `management.category-create`.
- `/management voice-create name:<name>` — Create a voice channel. Permission: Manage Channels. ID: `management.voice-create`.
- `/management channel-rename channel:<channel> name:<name>` — Rename a channel. Permission: Manage Channels. ID: `management.channel-rename`.
- `/management channel-topic channel:<channel> text:<text>` — Set a text channel topic. Permission: Manage Channels. ID: `management.channel-topic`.
- `/management channel-delete channel:<channel> confirm:<confirm>` — Delete one channel after confirmation. Permission: Manage Channels. ID: `management.channel-delete`.
- `/management channel-move channel:<channel> category-id:<category-id>` — Move a channel under a category ID. Permission: Manage Channels. ID: `management.channel-move`.
- `/management slowmode channel:<channel> seconds:<seconds>` — Set channel slowmode. Permission: Manage Channels. ID: `management.slowmode`.
- `/management voice-limit channel:<channel> limit:<limit>` — Set a voice room user limit. Permission: Manage Channels. ID: `management.voice-limit`.
- `/management voice-bitrate channel:<channel> kbps:<kbps>` — Set voice bitrate in kbps. Permission: Manage Channels. ID: `management.voice-bitrate`.
- `/management thread-create channel:<channel> name:<name>` — Create a public thread. Permission: Manage Channels. ID: `management.thread-create`.
- `/management thread-archive channel:<channel>` — Archive one thread. Permission: Manage Threads. ID: `management.thread-archive`.
- `/management thread-unarchive channel:<channel>` — Unarchive one thread. Permission: Manage Threads. ID: `management.thread-unarchive`.
- `/management thread-lock channel:<channel>` — Lock one thread. Permission: Manage Threads. ID: `management.thread-lock`.
- `/management thread-unlock channel:<channel>` — Unlock one thread. Permission: Manage Threads. ID: `management.thread-unlock`.
- `/management invites` — List active server invites. Permission: Manage Server. ID: `management.invites`.
- `/management invite-create channel:<channel>` — Create a one-day, ten-use invite. Permission: Create Invite. ID: `management.invite-create`.
- `/management invite-revoke code:<code>` — Revoke a server invite code. Permission: Manage Server. ID: `management.invite-revoke`.
- `/management emojis` — List custom server emojis. Permission: Everyone. ID: `management.emojis`.
- `/management stickers` — List server stickers. Permission: Everyone. ID: `management.stickers`.
- `/management channel-info channel:<channel>` — Inspect a channel configuration. Permission: Everyone. ID: `management.channel-info`.
- `/management categories` — List server channel categories. Permission: Everyone. ID: `management.categories`.
- `/management threads` — List cached active threads you can view. Permission: Everyone. ID: `management.threads`.
- `/management permissions channel:<channel>` — Show your effective channel permissions. Permission: Everyone. ID: `management.permissions`.
- `/management boost-capacity` — Show the server boost and media limits. Permission: Everyone. ID: `management.boost-capacity`.

## Embeds & Announcements

- `/embeds create title:<title> text:<text>` — Save a new embed draft. Permission: Manage Server. ID: `embeds.create`.
- `/embeds list` — List saved embed drafts. Permission: Manage Server. ID: `embeds.list`.
- `/embeds show id:<id>` — Show a saved embed preview. Permission: Manage Server. ID: `embeds.show`.
- `/embeds title id:<id> text:<text>` — Change an embed title. Permission: Manage Server. ID: `embeds.title`.
- `/embeds description id:<id> text:<text>` — Change an embed description. Permission: Manage Server. ID: `embeds.description`.
- `/embeds color id:<id> hex:<hex>` — Set a six-digit HEX accent. Permission: Manage Server. ID: `embeds.color`.
- `/embeds footer id:<id> text:<text>` — Change footer text. Permission: Manage Server. ID: `embeds.footer`.
- `/embeds author id:<id> text:<text>` — Change embed author text. Permission: Manage Server. ID: `embeds.author`.
- `/embeds image id:<id> url:<url>` — Set the large HTTPS image URL. Permission: Manage Server. ID: `embeds.image`.
- `/embeds thumbnail id:<id> url:<url>` — Set an HTTPS thumbnail URL. Permission: Manage Server. ID: `embeds.thumbnail`.
- `/embeds url id:<id> url:<url>` — Set the title link. Permission: Manage Server. ID: `embeds.url`.
- `/embeds timestamp id:<id> enabled:<enabled>` — Show or hide the send timestamp. Permission: Manage Server. ID: `embeds.timestamp`.
- `/embeds field-add id:<id> name:<name> value:<value>` — Append an embed field. Permission: Manage Server. ID: `embeds.field-add`.
- `/embeds field-remove id:<id> position:<position>` — Remove an embed field by position. Permission: Manage Server. ID: `embeds.field-remove`.
- `/embeds fields-clear id:<id>` — Remove all embed fields. Permission: Manage Server. ID: `embeds.fields-clear`.
- `/embeds button-add id:<id> label:<label> url:<url>` — Add an HTTPS link button. Permission: Manage Server. ID: `embeds.button-add`.
- `/embeds button-remove id:<id> position:<position>` — Remove a link button by position. Permission: Manage Server. ID: `embeds.button-remove`.
- `/embeds buttons-clear id:<id>` — Remove all link buttons. Permission: Manage Server. ID: `embeds.buttons-clear`.
- `/embeds validate id:<id>` — Validate a saved Discord message. Permission: Manage Server. ID: `embeds.validate`.
- `/embeds send id:<id> channel:<channel>` — Publish an embed to a permitted channel. Permission: Manage Server. ID: `embeds.send`.
- `/embeds history id:<id>` — List recent sends of this embed. Permission: Manage Server. ID: `embeds.history`.
- `/embeds clone id:<id> title:<title>` — Clone a saved embed. Permission: Manage Server. ID: `embeds.clone`.
- `/embeds delete id:<id>` — Delete a saved embed. Permission: Manage Server. ID: `embeds.delete`.
- `/embeds import json:<json>` — Import a Prix message-template JSON draft. Permission: Manage Server. ID: `embeds.import`.
- `/embeds export id:<id>` — Export an embed as template JSON. Permission: Manage Server. ID: `embeds.export`.

## Games & Puzzles

- `/games addition` — Start an addition puzzle. Permission: Everyone. ID: `games.addition`.
- `/games subtraction` — Start a subtraction puzzle. Permission: Everyone. ID: `games.subtraction`.
- `/games multiplication` — Start a multiplication puzzle. Permission: Everyone. ID: `games.multiplication`.
- `/games division` — Start an exact division puzzle. Permission: Everyone. ID: `games.division`.
- `/games sequence` — Complete a number sequence. Permission: Everyone. ID: `games.sequence`.
- `/games scramble` — Unscramble a word. Permission: Everyone. ID: `games.scramble`.
- `/games binary` — Convert a binary number to decimal. Permission: Everyone. ID: `games.binary`.
- `/games hex` — Convert a hexadecimal number to decimal. Permission: Everyone. ID: `games.hex`.
- `/games square` — Find the square of a number. Permission: Everyone. ID: `games.square`.
- `/games sqrt` — Find a whole-number square root. Permission: Everyone. ID: `games.sqrt`.
- `/games percent` — Solve a percentage puzzle. Permission: Everyone. ID: `games.percent`.
- `/games anagram` — Identify a shuffled computing word. Permission: Everyone. ID: `games.anagram`.
- `/games missing` — Find a missing arithmetic operand. Permission: Everyone. ID: `games.missing`.
- `/games compare` — Choose the larger of two numbers. Permission: Everyone. ID: `games.compare`.
- `/games alphabet` — Find a letter position in the alphabet. Permission: Everyone. ID: `games.alphabet`.
- `/games reverse` — Type a displayed word backwards. Permission: Everyone. ID: `games.reverse`.
- `/games length` — Count letters in a displayed word. Permission: Everyone. ID: `games.length`.
- `/games remainder` — Find the remainder of a division. Permission: Everyone. ID: `games.remainder`.
- `/games answer text:<text>` — Answer your current puzzle. Permission: Everyone. ID: `games.answer`.
- `/games hint` — Show a hint; this round will not score. Permission: Everyone. ID: `games.hint`.
- `/games skip` — Reveal the answer and end your round. Permission: Everyone. ID: `games.skip`.
- `/games current` — Show your current puzzle. Permission: Everyone. ID: `games.current`.
- `/games stats` — Show your wins and attempts. Permission: Everyone. ID: `games.stats`.
- `/games leaderboard` — Show this server puzzle leaderboard. Permission: Everyone. ID: `games.leaderboard`.
- `/games reset confirm:<confirm>` — Delete your own puzzle progress. Permission: Everyone. ID: `games.reset`.

## Economy & Collectibles

- `/economy balance` — Show your virtual point balance. Permission: Everyone. ID: `economy.balance`.
- `/economy daily` — Claim daily non-cash points. Permission: Everyone. ID: `economy.daily`.
- `/economy weekly` — Claim weekly non-cash points. Permission: Everyone. ID: `economy.weekly`.
- `/economy work` — Complete a cooldown-limited virtual task. Permission: Everyone. ID: `economy.work`.
- `/economy shop` — List fixed-price cosmetic collectibles. Permission: Everyone. ID: `economy.shop`.
- `/economy buy item:<item>` — Buy a collectible using earned virtual points. Permission: Everyone. ID: `economy.buy`.
- `/economy inventory` — List your owned collectibles. Permission: Everyone. ID: `economy.inventory`.
- `/economy equip item:<item>` — Display one owned collectible. Permission: Everyone. ID: `economy.equip`.
- `/economy unequip` — Clear your equipped collectible. Permission: Everyone. ID: `economy.unequip`.
- `/economy profile` — Show your economy profile. Permission: Everyone. ID: `economy.profile`.
- `/economy leaderboard` — Show the server earned-point leaderboard. Permission: Everyone. ID: `economy.leaderboard`.
- `/economy history` — Show your recent point ledger. Permission: Everyone. ID: `economy.history`.
- `/economy item item:<item>` — Inspect one collectible. Permission: Everyone. ID: `economy.item`.
- `/economy catalog` — Show collectible descriptions and prices. Permission: Everyone. ID: `economy.catalog`.
- `/economy collection` — Show collection completion. Permission: Everyone. ID: `economy.collection`.
- `/economy gift member:<member> item:<item>` — Give an owned collectible to another member. Permission: Everyone. ID: `economy.gift`.
- `/economy transfer member:<member> amount:<amount>` — Transfer earned virtual points to a member. Permission: Everyone. ID: `economy.transfer`.
- `/economy cooldowns` — Show your next earning times. Permission: Everyone. ID: `economy.cooldowns`.
- `/economy rules` — Explain virtual currency rules. Permission: Everyone. ID: `economy.rules`.
- `/economy export` — Export your own economy record. Permission: Everyone. ID: `economy.export`.
- `/economy reset confirm:<confirm>` — Delete your points and collection. Permission: Everyone. ID: `economy.reset`.
- `/economy donate amount:<amount>` — Donate earned points to the server total. Permission: Everyone. ID: `economy.donate`.
- `/economy donations` — Show the server donation leaderboard. Permission: Everyone. ID: `economy.donations`.
- `/economy rename name:<name>` — Set a display name for your equipped item. Permission: Everyone. ID: `economy.rename`.
- `/economy stats` — Show aggregate server economy statistics. Permission: Everyone. ID: `economy.stats`.

## Events & Community

- `/events create title:<title> date:<date> text:<text>` — Create a community event draft. Permission: Manage Server. ID: `events.create`.
- `/events list` — List published upcoming events. Permission: Everyone. ID: `events.list`.
- `/events show id:<id>` — Show an event and attendance totals. Permission: Everyone. ID: `events.show`.
- `/events edit id:<id> text:<text>` — Change event details. Permission: Manage Server. ID: `events.edit`.
- `/events rename id:<id> title:<title>` — Rename an event. Permission: Manage Server. ID: `events.rename`.
- `/events reschedule id:<id> date:<date>` — Change an event date. Permission: Manage Server. ID: `events.reschedule`.
- `/events publish id:<id>` — Publish an event. Permission: Manage Server. ID: `events.publish`.
- `/events cancel id:<id>` — Cancel an event. Permission: Manage Server. ID: `events.cancel`.
- `/events delete id:<id>` — Delete a draft or cancelled event. Permission: Manage Server. ID: `events.delete`.
- `/events join id:<id>` — RSVP to an event. Permission: Everyone. ID: `events.join`.
- `/events leave id:<id>` — Remove your RSVP. Permission: Everyone. ID: `events.leave`.
- `/events attendees id:<id>` — Show event attendee mentions. Permission: Everyone. ID: `events.attendees`.
- `/events my` — List events you joined. Permission: Everyone. ID: `events.my`.
- `/events capacity id:<id> capacity:<capacity>` — Set maximum attendees. Permission: Manage Server. ID: `events.capacity`.
- `/events location id:<id> location:<location>` — Set event location text. Permission: Manage Server. ID: `events.location`.
- `/events link id:<id> url:<url>` — Set an event reference URL. Permission: Manage Server. ID: `events.link`.
- `/events note id:<id> text:<text>` — Append an event note. Permission: Manage Server. ID: `events.note`.
- `/events search query:<query>` — Search published events. Permission: Everyone. ID: `events.search`.
- `/events upcoming` — List events in the next seven days. Permission: Everyone. ID: `events.upcoming`.
- `/events past` — List past published events. Permission: Everyone. ID: `events.past`.
- `/events drafts` — List event drafts. Permission: Manage Server. ID: `events.drafts`.
- `/events export` — Export published event details. Permission: Manage Server. ID: `events.export`.
- `/events stats` — Count events by status. Permission: Manage Server. ID: `events.stats`.
- `/events announce id:<id> channel:<channel>` — Post a published event in a channel. Permission: Manage Server. ID: `events.announce`.
- `/events clone id:<id> title:<title>` — Copy an event to a new draft. Permission: Manage Server. ID: `events.clone`.

## Productivity & Study

- `/productivity task-add title:<title> text:<text>` — Create a private task. Permission: Everyone. ID: `productivity.task-add`.
- `/productivity task-list` — List your active tasks. Permission: Everyone. ID: `productivity.task-list`.
- `/productivity task-show id:<id>` — Show one private task. Permission: Everyone. ID: `productivity.task-show`.
- `/productivity task-edit id:<id> text:<text>` — Edit task details. Permission: Everyone. ID: `productivity.task-edit`.
- `/productivity task-rename id:<id> title:<title>` — Change a task title. Permission: Everyone. ID: `productivity.task-rename`.
- `/productivity task-done id:<id>` — Mark a task completed. Permission: Everyone. ID: `productivity.task-done`.
- `/productivity task-reopen id:<id>` — Reopen your task. Permission: Everyone. ID: `productivity.task-reopen`.
- `/productivity task-delete id:<id>` — Delete your task. Permission: Everyone. ID: `productivity.task-delete`.
- `/productivity task-priority id:<id> priority:<priority>` — Set priority from 1 to 5. Permission: Everyone. ID: `productivity.task-priority`.
- `/productivity task-due id:<id> date:<date>` — Set a task deadline (ISO with timezone). Permission: Everyone. ID: `productivity.task-due`.
- `/productivity task-search query:<query>` — Search your task titles and text. Permission: Everyone. ID: `productivity.task-search`.
- `/productivity task-completed` — List completed tasks. Permission: Everyone. ID: `productivity.task-completed`.
- `/productivity task-overdue` — List your overdue tasks. Permission: Everyone. ID: `productivity.task-overdue`.
- `/productivity task-export` — Export your tasks as JSON. Permission: Everyone. ID: `productivity.task-export`.
- `/productivity task-stats` — Count your task statuses. Permission: Everyone. ID: `productivity.task-stats`.
- `/productivity card-add question:<question> answer:<answer>` — Save a private study question and answer. Permission: Everyone. ID: `productivity.card-add`.
- `/productivity card-list` — List your study cards. Permission: Everyone. ID: `productivity.card-list`.
- `/productivity card-quiz` — Get one of your study questions. Permission: Everyone. ID: `productivity.card-quiz`.
- `/productivity card-answer id:<id>` — Reveal a study card answer. Permission: Everyone. ID: `productivity.card-answer`.
- `/productivity card-delete id:<id>` — Delete a study card. Permission: Everyone. ID: `productivity.card-delete`.
- `/productivity focus-start minutes:<minutes> subject:<subject>` — Start a persistent focus timer. Permission: Everyone. ID: `productivity.focus-start`.
- `/productivity focus-status` — Show your active focus session. Permission: Everyone. ID: `productivity.focus-status`.
- `/productivity focus-cancel` — Cancel your active focus session. Permission: Everyone. ID: `productivity.focus-cancel`.
- `/productivity focus-finish` — Complete a focus session after its timer ends. Permission: Everyone. ID: `productivity.focus-finish`.
- `/productivity focus-history` — Show your recent completed focus sessions. Permission: Everyone. ID: `productivity.focus-history`.

## Profiles & Preferences

- `/profiles show member:<member>` — Show your profile or a public member profile. Permission: Everyone. ID: `profiles.show`.
- `/profiles bio text:<text>` — Set your server profile bio. Permission: Everyone. ID: `profiles.bio`.
- `/profiles title text:<text>` — Set your profile title. Permission: Everyone. ID: `profiles.title`.
- `/profiles color hex:<hex>` — Set a profile accent colour. Permission: Everyone. ID: `profiles.color`.
- `/profiles banner url:<url>` — Set an HTTPS profile image. Permission: Everyone. ID: `profiles.banner`.
- `/profiles website url:<url>` — Set your public website link. Permission: Everyone. ID: `profiles.website`.
- `/profiles timezone timezone:<timezone>` — Set an IANA display timezone. Permission: Everyone. ID: `profiles.timezone`.
- `/profiles language language:<language>` — Set your preferred language label. Permission: Everyone. ID: `profiles.language`.
- `/profiles pronouns text:<text>` — Set optional profile pronouns. Permission: Everyone. ID: `profiles.pronouns`.
- `/profiles interests text:<text>` — Set comma-separated interests. Permission: Everyone. ID: `profiles.interests`.
- `/profiles favorite-game text:<text>` — Set your favourite game. Permission: Everyone. ID: `profiles.favorite-game`.
- `/profiles favorite-book text:<text>` — Set your favourite book. Permission: Everyone. ID: `profiles.favorite-book`.
- `/profiles status text:<text>` — Set a short profile status. Permission: Everyone. ID: `profiles.status`.
- `/profiles visibility public:<public>` — Make your profile public or private. Permission: Everyone. ID: `profiles.visibility`.
- `/profiles clear-bio` — Remove your bio. Permission: Everyone. ID: `profiles.clear-bio`.
- `/profiles clear-banner` — Remove your banner. Permission: Everyone. ID: `profiles.clear-banner`.
- `/profiles clear-website` — Remove your website. Permission: Everyone. ID: `profiles.clear-website`.
- `/profiles clear-pronouns` — Remove your pronouns. Permission: Everyone. ID: `profiles.clear-pronouns`.
- `/profiles export` — Export your own profile. Permission: Everyone. ID: `profiles.export`.
- `/profiles delete confirm:<confirm>` — Delete your Prix profile. Permission: Everyone. ID: `profiles.delete`.
- `/profiles preview` — Preview your own profile. Permission: Everyone. ID: `profiles.preview`.
- `/profiles directory` — List public profiles in this server. Permission: Everyone. ID: `profiles.directory`.
- `/profiles search query:<query>` — Search public profile titles and bios. Permission: Everyone. ID: `profiles.search`.
- `/profiles time` — Show your local time from profile settings. Permission: Everyone. ID: `profiles.time`.
- `/profiles privacy` — Show profile privacy and storage details. Permission: Everyone. ID: `profiles.privacy`.

## Knowledge & FAQ

- `/knowledge create title:<title> text:<text>` — Create a server knowledge article. Permission: Manage Server. ID: `knowledge.create`.
- `/knowledge show id:<id>` — Read a published article. Permission: Everyone. ID: `knowledge.show`.
- `/knowledge list` — List published articles. Permission: Everyone. ID: `knowledge.list`.
- `/knowledge search query:<query>` — Search published articles. Permission: Everyone. ID: `knowledge.search`.
- `/knowledge edit id:<id> text:<text>` — Replace article text. Permission: Manage Server. ID: `knowledge.edit`.
- `/knowledge rename id:<id> title:<title>` — Rename an article. Permission: Manage Server. ID: `knowledge.rename`.
- `/knowledge delete id:<id>` — Delete an article. Permission: Manage Server. ID: `knowledge.delete`.
- `/knowledge publish id:<id>` — Publish a draft article. Permission: Manage Server. ID: `knowledge.publish`.
- `/knowledge unpublish id:<id>` — Return an article to drafts. Permission: Manage Server. ID: `knowledge.unpublish`.
- `/knowledge drafts` — List staff-only draft articles. Permission: Manage Server. ID: `knowledge.drafts`.
- `/knowledge archive id:<id>` — Archive an article. Permission: Manage Server. ID: `knowledge.archive`.
- `/knowledge restore id:<id>` — Restore an archived article as a draft. Permission: Manage Server. ID: `knowledge.restore`.
- `/knowledge archived` — List archived articles. Permission: Manage Server. ID: `knowledge.archived`.
- `/knowledge append id:<id> text:<text>` — Append text to an article. Permission: Manage Server. ID: `knowledge.append`.
- `/knowledge clone id:<id> title:<title>` — Copy an article into a new draft. Permission: Manage Server. ID: `knowledge.clone`.
- `/knowledge pin id:<id>` — Feature an article. Permission: Manage Server. ID: `knowledge.pin`.
- `/knowledge unpin id:<id>` — Unfeature an article. Permission: Manage Server. ID: `knowledge.unpin`.
- `/knowledge featured` — List featured published articles. Permission: Everyone. ID: `knowledge.featured`.
- `/knowledge topic id:<id> topic:<topic>` — Set an article topic. Permission: Manage Server. ID: `knowledge.topic`.
- `/knowledge topics` — List published article topics. Permission: Everyone. ID: `knowledge.topics`.
- `/knowledge by-topic topic:<topic>` — List articles in a topic. Permission: Everyone. ID: `knowledge.by-topic`.
- `/knowledge random` — Read a random published article. Permission: Everyone. ID: `knowledge.random`.
- `/knowledge export` — Export published articles as JSON. Permission: Manage Server. ID: `knowledge.export`.
- `/knowledge stats` — Show published knowledge statistics. Permission: Everyone. ID: `knowledge.stats`.
- `/knowledge link id:<id> url:<url>` — Set a reference URL for an article. Permission: Manage Server. ID: `knowledge.link`.

## Analytics & Insights

- `/analytics overview` — Summarize this server command metrics. Permission: Manage Server. ID: `analytics.overview`.
- `/analytics commands` — Rank commands by usage. Permission: Manage Server. ID: `analytics.commands`.
- `/analytics errors` — Rank commands by failed executions. Permission: Manage Server. ID: `analytics.errors`.
- `/analytics latency` — Show measured average command time. Permission: Manage Server. ID: `analytics.latency`.
- `/analytics hourly` — Show command totals by hour. Permission: Manage Server. ID: `analytics.hourly`.
- `/analytics daily` — Show command totals by date. Permission: Manage Server. ID: `analytics.daily`.
- `/analytics success-rate` — Show measured command success rate. Permission: Manage Server. ID: `analytics.success-rate`.
- `/analytics command command:<command>` — Inspect one command metric ID. Permission: Manage Server. ID: `analytics.command`.
- `/analytics warnings` — Count stored moderation warnings. Permission: Manage Server. ID: `analytics.warnings`.
- `/analytics moderation` — Count audit actions by action name. Permission: Manage Server. ID: `analytics.moderation`.
- `/analytics moderators` — Count audit actions by staff member. Permission: Manage Server. ID: `analytics.moderators`.
- `/analytics tickets` — Count tickets by status. Permission: Manage Server. ID: `analytics.tickets`.
- `/analytics ticket-priority` — Count tickets by priority. Permission: Manage Server. ID: `analytics.ticket-priority`.
- `/analytics ticket-staff` — Count tickets by assigned staff. Permission: Manage Server. ID: `analytics.ticket-staff`.
- `/analytics community` — Count community records by category. Permission: Manage Server. ID: `analytics.community`.
- `/analytics polls` — Show stored poll count and vote totals. Permission: Manage Server. ID: `analytics.polls`.
- `/analytics suggestions` — Count suggestions by status. Permission: Manage Server. ID: `analytics.suggestions`.
- `/analytics levels` — Show aggregate XP and ranked member count. Permission: Manage Server. ID: `analytics.levels`.
- `/analytics events` — Count logged community events by action. Permission: Manage Server. ID: `analytics.events`.
- `/analytics growth` — Summarize recorded join and leave events. Permission: Manage Server. ID: `analytics.growth`.
- `/analytics settings` — Show settings version and update time. Permission: Manage Server. ID: `analytics.settings`.
- `/analytics usage-today` — Show total metered command uses today. Permission: Manage Server. ID: `analytics.usage-today`.
- `/analytics export` — Export server command metrics as JSON. Permission: Manage Server. ID: `analytics.export`.
- `/analytics retention` — Show oldest and newest metric buckets. Permission: Manage Server. ID: `analytics.retention`.
- `/analytics health` — Check this bot database and gateway. Permission: Manage Server. ID: `analytics.health`.

## Utility

- `/afk set reason:[Away message]` — Mark yourself away; expires after seven days. Permission: Everyone. ID: `utility.afk-set`.
- `/afk clear` — Clear your away status. Permission: Everyone. ID: `utility.afk-clear`.
- `/afk status member:[Member to check]` — Check an away status. Permission: Everyone. ID: `utility.afk-status`.
- `/afk list page:[Page number]` — List current away members. Permission: Everyone. ID: `utility.afk-list`.
- `/afk reason text:<Message text>` — Update your away message. Permission: Everyone. ID: `utility.afk-reason`.
- `/afk autoreturn enabled:<Automatically return on your next message>` — Choose whether your next message clears AFK. Permission: Everyone. ID: `utility.afk-autoreturn`.
- `/afk remove member:<Member to clear>` — Remove a member’s away status. Permission: Manage Server. ID: `utility.afk-remove`.
- `/afk clear-expired` — Remove expired AFK records from this server. Permission: Manage Server. ID: `utility.afk-clear-expired`.
- `/utility ping` — Check bot response and gateway latency. Permission: Everyone. ID: `utility.ping`.
- `/utility choose choices:<one, two>` — Choose one item from a comma-separated list. Permission: Everyone. ID: `utility.choose`.
- `/utility roll sides:<6> dice:<2>` — Roll virtual dice without wagers. Permission: Everyone. ID: `utility.roll`.
- `/utility random minimum:<1> maximum:<100>` — Pick a random whole number in a range. Permission: Everyone. ID: `utility.random`.
- `/utility timestamp date:<2026-09-27 18:30>` — Create a Discord timestamp from India time or ISO. Permission: Everyone. ID: `utility.timestamp`.
- `/utility calculate expression:<25 * 4 + 10>` — Calculate basic arithmetic safely. Permission: Everyone. ID: `utility.calculate`.
- `/utility color hex:<#ff496f>` — Preview a HEX colour and RGB value. Permission: Everyone. ID: `utility.color`.
- `/utility reverse text:<Prix bot>` — Reverse supplied text. Permission: Everyone. ID: `utility.reverse`.
- `/utility uppercase text:<Prix bot>` — Convert supplied text to uppercase. Permission: Everyone. ID: `utility.uppercase`.
- `/utility lowercase text:<PRIX BOT>` — Convert supplied text to lowercase. Permission: Everyone. ID: `utility.lowercase`.
- `/utility length text:<Prix bot>` — Count characters and UTF-8 bytes. Permission: Everyone. ID: `utility.length`.
- `/utility wordcount text:<your text>` — Count words, lines and characters. Permission: Everyone. ID: `utility.wordcount`.
- `/utility percent percentage:<20> number:<149>` — Calculate a percentage of a number. Permission: Everyone. ID: `utility.percent`.
- `/utility convert value:<5> from:<km> to:<mi>` — Convert common distance units. Permission: Everyone. ID: `utility.convert`.
- `/utility format-number number:<1000000>` — Format a number using Indian grouping. Permission: Everyone. ID: `utility.format-number`.

## Information

- `/info server` — Show server identity and statistics. Permission: Everyone. ID: `information.server`.
- `/info user member:<@member>` — Show account and membership information. Permission: Everyone. ID: `information.user`.
- `/info avatar member:<@member>` — Show a member avatar at full size. Permission: Everyone. ID: `information.avatar`.
- `/info role role:<@role>` — Show role colour, hierarchy and member count. Permission: Everyone. ID: `information.role`.
- `/info channel channel:<#channel>` — Show channel type, topic and creation date. Permission: Everyone. ID: `information.channel`.
- `/info membercount` — Show total and cached member counts. Permission: Everyone. ID: `information.membercount`.
- `/info bot` — Show Prix version, uptime and shard details. Permission: Everyone. ID: `information.bot`.
- `/info uptime` — Show how long Prix has been online. Permission: Everyone. ID: `information.uptime`.
- `/info permissions member:<@member>` — List important member permissions. Permission: Everyone. ID: `information.permissions`.
- `/info snowflake id:<id>` — Decode a Discord ID creation timestamp. Permission: Everyone. ID: `information.snowflake`.
- `/info emoji emoji:<emoji>` — Inspect a custom or Unicode emoji. Permission: Everyone. ID: `information.emoji`.
- `/info boosts` — Show server boost level and count. Permission: Everyone. ID: `information.boosts`.
- `/info features` — List Discord features enabled for the server. Permission: Everyone. ID: `information.features`.
- `/info roles` — Summarize the server role collection. Permission: Everyone. ID: `information.roles`.
- `/info channels` — Summarize server channels by type. Permission: Everyone. ID: `information.channels`.

## Moderation

- `/moderation warn member:<@member> reason:<reason>` — Record a warning for a member. Permission: Moderate Members. ID: `moderation.warn`.
- `/moderation warnings member:<@member>` — List recorded warnings. Permission: Moderate Members. ID: `moderation.warnings`.
- `/moderation clear-warnings member:<@member> reason:<reason> confirm:<true>` — Clear recorded warnings. Permission: Moderate Members. ID: `moderation.clear-warnings`.
- `/moderation timeout member:<@member> minutes:<10> reason:<reason>` — Temporarily restrict a member. Permission: Moderate Members. ID: `moderation.timeout`.
- `/moderation untimeout member:<@member> reason:<reason>` — Remove a member timeout. Permission: Moderate Members. ID: `moderation.untimeout`.
- `/moderation kick member:<@member> reason:<reason> confirm:<true>` — Remove a member from the server. Permission: Kick Members. ID: `moderation.kick`.
- `/moderation ban member:<@member> reason:<reason> confirm:<true>` — Ban a member after hierarchy checks. Permission: Ban Members. ID: `moderation.ban`.
- `/moderation unban user-id:<id> reason:<reason>` — Remove a ban using a user ID. Permission: Ban Members. ID: `moderation.unban`.
- `/moderation purge amount:<25> confirm:<true for 50+>` — Delete a limited number of recent messages. Permission: Manage Messages. ID: `moderation.purge`.
- `/moderation slowmode seconds:<10>` — Set channel slowmode delay. Permission: Manage Channels. ID: `moderation.slowmode`.
- `/moderation lock reason:<reason>` — Prevent members from sending in a channel. Permission: Manage Channels. ID: `moderation.lock`.
- `/moderation unlock` — Restore member sending permissions. Permission: Manage Channels. ID: `moderation.unlock`.
- `/moderation nickname member:<@member> name:<new name>` — Set or reset a member nickname. Permission: Manage Nicknames. ID: `moderation.nickname`.
- `/moderation cases` — List recent moderation audit cases. Permission: Moderate Members. ID: `moderation.cases`.
- `/moderation case id:<case id>` — Inspect a moderation case by ID. Permission: Moderate Members. ID: `moderation.case`.

## Roles

- `/rolemenu create name:<Entry name> text:<Message text>` — Create a self-role panel. Permission: Manage Roles. ID: `roles.rolemenu-create`.
- `/rolemenu list page:[Page number]` — List configured self-role panels. Permission: Manage Roles. ID: `roles.rolemenu-list`.
- `/rolemenu show id:<Full entry ID from the list command>` — Inspect a self-role panel. Permission: Manage Roles. ID: `roles.rolemenu-show`.
- `/rolemenu add id:<Full entry ID from the list command> role:<Self-service role>` — Allow a safe role in a panel. Permission: Manage Roles. ID: `roles.rolemenu-add`.
- `/rolemenu remove id:<Full entry ID from the list command> role:<Self-service role>` — Remove a role from a panel. Permission: Manage Roles. ID: `roles.rolemenu-remove`.
- `/rolemenu rename id:<Full entry ID from the list command> name:<Entry name>` — Rename a role panel. Permission: Manage Roles. ID: `roles.rolemenu-rename`.
- `/rolemenu description id:<Full entry ID from the list command> text:<Message text>` — Edit role panel text. Permission: Manage Roles. ID: `roles.rolemenu-description`.
- `/rolemenu enable id:<Full entry ID from the list command>` — Enable role panel interactions. Permission: Manage Roles. ID: `roles.rolemenu-enable`.
- `/rolemenu disable id:<Full entry ID from the list command>` — Disable role panel interactions. Permission: Manage Roles. ID: `roles.rolemenu-disable`.
- `/rolemenu publish id:<Full entry ID from the list command> channel:<Target text channel>` — Publish or refresh a panel in a text channel. Permission: Manage Roles. ID: `roles.rolemenu-publish`.
- `/rolemenu delete id:<Full entry ID from the list command> confirm:<Confirm this change>` — Delete a role panel and invalidate its buttons. Permission: Manage Roles. ID: `roles.rolemenu-delete`.
- `/rolemenu join id:<Full entry ID from the list command> role:<Self-service role>` — Give yourself an allowed panel role. Permission: Everyone. ID: `roles.rolemenu-join`.
- `/rolemenu leave id:<Full entry ID from the list command> role:<Self-service role>` — Remove one of your panel roles. Permission: Everyone. ID: `roles.rolemenu-leave`.
- `/roles add member:<@member> role:<@role>` — Add a manageable role to a member. Permission: Manage Roles. ID: `roles.add`.
- `/roles remove member:<@member> role:<@role>` — Remove a manageable role. Permission: Manage Roles. ID: `roles.remove`.
- `/roles toggle member:<@member> role:<@role>` — Toggle a manageable role. Permission: Manage Roles. ID: `roles.toggle`.
- `/roles info role:<@role>` — Show details for one role. Permission: Everyone. ID: `roles.info`.
- `/roles list` — List the server highest roles. Permission: Everyone. ID: `roles.list`.
- `/roles create name:<name> color:<#hex>` — Create a new server role. Permission: Manage Roles. ID: `roles.create`.
- `/roles delete role:<@role>` — Delete a manageable role. Permission: Manage Roles. ID: `roles.delete`.
- `/roles rename role:<@role> name:<name>` — Rename a manageable role. Permission: Manage Roles. ID: `roles.rename`.
- `/roles color role:<@role> hex:<#ff496f>` — Change a manageable role colour. Permission: Manage Roles. ID: `roles.color`.
- `/roles members role:<@role>` — Show a sample and count of role members. Permission: Everyone. ID: `roles.members`.
- `/roles hoist role:<@role> enabled:<true>` — Toggle separate member-list display. Permission: Manage Roles. ID: `roles.hoist`.
- `/roles mentionable role:<@role> enabled:<false>` — Toggle whether everyone can mention a role. Permission: Manage Roles. ID: `roles.mentionable`.
- `/roles copy role:<@role> name:<copy name>` — Copy safe visual settings from a role. Permission: Manage Roles. ID: `roles.copy`.
- `/roles compare first:<@role> second:<@role>` — Compare two role hierarchy positions. Permission: Everyone. ID: `roles.compare`.
- `/roles highest member:<@member>` — Show a member highest role. Permission: Everyone. ID: `roles.highest`.

## Tickets

- `/ticketpanel create name:<Entry name> text:<Message text>` — Create a ticket-opening panel. Permission: Manage Server. ID: `tickets.ticketpanel-create`.
- `/ticketpanel list page:[Page number]` — List saved ticket panels. Permission: Manage Server. ID: `tickets.ticketpanel-list`.
- `/ticketpanel show id:<Full entry ID from the list command>` — Inspect a ticket panel. Permission: Manage Server. ID: `tickets.ticketpanel-show`.
- `/ticketpanel title id:<Full entry ID from the list command> name:<Entry name>` — Change the title on a ticket panel. Permission: Manage Server. ID: `tickets.ticketpanel-title`.
- `/ticketpanel description id:<Full entry ID from the list command> text:<Message text>` — Edit the ticket panel description. Permission: Manage Server. ID: `tickets.ticketpanel-description`.
- `/ticketpanel button id:<Full entry ID from the list command> label:<Button label, up to 80 characters>` — Change the open-ticket button label. Permission: Manage Server. ID: `tickets.ticketpanel-button`.
- `/ticketpanel enable id:<Full entry ID from the list command>` — Enable ticket openings from a panel. Permission: Manage Server. ID: `tickets.ticketpanel-enable`.
- `/ticketpanel disable id:<Full entry ID from the list command>` — Disable a ticket panel. Permission: Manage Server. ID: `tickets.ticketpanel-disable`.
- `/ticketpanel publish id:<Full entry ID from the list command> channel:<Target text channel>` — Publish or refresh a ticket panel. Permission: Manage Server. ID: `tickets.ticketpanel-publish`.
- `/ticketpanel delete id:<Full entry ID from the list command> confirm:<Confirm this change>` — Delete a panel without deleting existing tickets. Permission: Manage Server. ID: `tickets.ticketpanel-delete`.
- `/ticketpanel open id:<Full entry ID from the list command> subject:<What do you need help with?>` — Open a ticket using a saved panel. Permission: Everyone. ID: `tickets.ticketpanel-open`.
- `/ticket open subject:<subject>` — Open a private support ticket. Permission: Everyone. ID: `tickets.open`.
- `/ticket close reason:<reason>` — Close the current ticket channel. Permission: Everyone. ID: `tickets.close`.
- `/ticket claim` — Assign the ticket to yourself. Permission: Ticket staff. ID: `tickets.claim`.
- `/ticket unclaim` — Release the ticket assignment. Permission: Ticket staff. ID: `tickets.unclaim`.
- `/ticket add member:<@member>` — Add a member to the ticket. Permission: Ticket staff. ID: `tickets.add`.
- `/ticket remove member:<@member>` — Remove a member from the ticket. Permission: Ticket staff. ID: `tickets.remove`.
- `/ticket rename name:<new name>` — Rename the ticket channel. Permission: Ticket staff. ID: `tickets.rename`.
- `/ticket priority level:<high>` — Set the ticket priority. Permission: Ticket staff. ID: `tickets.priority`.
- `/ticket info` — Show current ticket status. Permission: Everyone. ID: `tickets.info`.
- `/ticket list` — List recent open tickets. Permission: Ticket staff. ID: `tickets.list`.
- `/ticket my` — List your own recent tickets. Permission: Everyone. ID: `tickets.my`.
- `/ticket stats` — Show server ticket status counts. Permission: Ticket staff. ID: `tickets.stats`.
- `/ticket subject text:<new subject>` — Change the current ticket subject. Permission: Everyone. ID: `tickets.subject`.
- `/ticket reopen` — Reopen a preserved closed ticket. Permission: Ticket staff. ID: `tickets.reopen`.
- `/ticket staff` — Show configured ticket staff roles. Permission: Everyone. ID: `tickets.staff`.

## AutoMod

- `/automod status` — Show active automatic moderation rules. Permission: Manage Server. ID: `automod.status`.
- `/automod enable` — Enable automatic moderation. Permission: Manage Server. ID: `automod.enable`.
- `/automod disable` — Disable automatic moderation. Permission: Manage Server. ID: `automod.disable`.
- `/automod add-word word:<phrase>` — Add a blocked word or phrase. Permission: Manage Server. ID: `automod.add-word`.
- `/automod remove-word word:<phrase>` — Remove a blocked phrase. Permission: Manage Server. ID: `automod.remove-word`.
- `/automod words` — List configured phrases privately. Permission: Manage Server. ID: `automod.words`.
- `/automod links mode:<block>` — Allow or block external links. Permission: Manage Server. ID: `automod.links`.
- `/automod invites mode:<block>` — Allow or block Discord invites. Permission: Manage Server. ID: `automod.invites`.
- `/automod caps percentage:<75>` — Set the excessive-capitals percentage. Permission: Manage Server. ID: `automod.caps`.
- `/automod mentions maximum:<5>` — Set maximum mentions per message. Permission: Manage Server. ID: `automod.mentions`.
- `/automod reset` — Reset AutoMod rules to safe defaults. Permission: Manage Server. ID: `automod.reset`.
- `/automod exempt-role role:<@role>` — Exempt a role from AutoMod. Permission: Manage Server. ID: `automod.exempt-role`.
- `/automod unexempt-role role:<@role>` — Remove an AutoMod role exemption. Permission: Manage Server. ID: `automod.unexempt-role`.
- `/automod exempt-channel channel:<#channel>` — Exempt a channel from AutoMod. Permission: Manage Server. ID: `automod.exempt-channel`.
- `/automod unexempt-channel channel:<#channel>` — Remove a channel exemption. Permission: Manage Server. ID: `automod.unexempt-channel`.

## Fun

- `/fun coin` — Flip a virtual coin without wagers. Permission: Everyone. ID: `fun.coin`.
- `/fun dice sides:<6>` — Roll a virtual die without wagers. Permission: Everyone. ID: `fun.dice`.
- `/fun rps choice:<rock>` — Play rock-paper-scissors against Prix. Permission: Everyone. ID: `fun.rps`.
- `/fun shuffle items:<a,b,c>` — Shuffle a comma-separated list. Permission: Everyone. ID: `fun.shuffle`.
- `/fun magic8 question:<Will we ship?>` — Ask a lighthearted yes-or-no question. Permission: Everyone. ID: `fun.magic8`.
- `/fun math difficulty:<easy>` — Get a quick arithmetic challenge. Permission: Everyone. ID: `fun.math`.
- `/fun trivia` — Get a short general-knowledge question. Permission: Everyone. ID: `fun.trivia`.
- `/fun scramble` — Unscramble a random word. Permission: Everyone. ID: `fun.scramble`.
- `/fun number guess:<5>` — Guess Prix number from one to ten. Permission: Everyone. ID: `fun.number`.
- `/fun rate thing:<server banner>` — Playfully score an object or idea, not a person. Permission: Everyone. ID: `fun.rate`.
- `/fun fact` — Show a general-knowledge fact. Permission: Everyone. ID: `fun.fact`.
- `/fun joke` — Show a family-friendly tech joke. Permission: Everyone. ID: `fun.joke`.
- `/fun would-you-rather` — Show a safe community icebreaker. Permission: Everyone. ID: `fun.would-you-rather`.
- `/fun odd-even choice:<odd> number:<3>` — Make a no-stakes odd-or-even prediction. Permission: Everyone. ID: `fun.odd-even`.
- `/fun teams members:<a,b,c,d> teams:<2>` — Randomly split a list into teams. Permission: Everyone. ID: `fun.teams`.