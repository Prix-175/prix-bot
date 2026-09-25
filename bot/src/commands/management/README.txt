SERVER MANAGEMENT COMMANDS

Ek command = ek .js entry file. index.js sab files load karta hai.
Entry ke comments me actual handler aur help/options ka path diya hai.
Shared handlers ek jaise database/reply checks ko reuse karte hain.

/backup create -> backup-create.js
  Actual code: bot/src/handlers/shared/scheduled-records.js
/backup list -> backup-list.js
  Actual code: bot/src/handlers/shared/scheduled-records.js
/backup show -> backup-show.js
  Actual code: bot/src/handlers/shared/scheduled-records.js
/backup diff -> backup-diff.js
  Actual code: bot/src/handlers/shared/scheduled-records.js
/backup restore -> backup-restore.js
  Actual code: bot/src/handlers/shared/scheduled-records.js
/backup rename -> backup-rename.js
  Actual code: bot/src/handlers/shared/scheduled-records.js
/backup delete -> backup-delete.js
  Actual code: bot/src/handlers/shared/scheduled-records.js
/backup export -> backup-export.js
  Actual code: bot/src/handlers/shared/scheduled-records.js
/management channel-create -> channel-create.js
  Actual code: bot/src/handlers/management/server-tools.js
/management category-create -> category-create.js
  Actual code: bot/src/handlers/management/server-tools.js
/management voice-create -> voice-create.js
  Actual code: bot/src/handlers/management/server-tools.js
/management channel-rename -> channel-rename.js
  Actual code: bot/src/handlers/management/server-tools.js
/management channel-topic -> channel-topic.js
  Actual code: bot/src/handlers/management/server-tools.js
/management channel-delete -> channel-delete.js
  Actual code: bot/src/handlers/management/server-tools.js
/management channel-move -> channel-move.js
  Actual code: bot/src/handlers/management/server-tools.js
/management slowmode -> slowmode.js
  Actual code: bot/src/handlers/management/server-tools.js
/management voice-limit -> voice-limit.js
  Actual code: bot/src/handlers/management/server-tools.js
/management voice-bitrate -> voice-bitrate.js
  Actual code: bot/src/handlers/management/server-tools.js
/management thread-create -> thread-create.js
  Actual code: bot/src/handlers/management/server-tools.js
/management thread-archive -> thread-archive.js
  Actual code: bot/src/handlers/management/server-tools.js
/management thread-unarchive -> thread-unarchive.js
  Actual code: bot/src/handlers/management/server-tools.js
/management thread-lock -> thread-lock.js
  Actual code: bot/src/handlers/management/server-tools.js
/management thread-unlock -> thread-unlock.js
  Actual code: bot/src/handlers/management/server-tools.js
/management invites -> invites.js
  Actual code: bot/src/handlers/management/server-tools.js
/management invite-create -> invite-create.js
  Actual code: bot/src/handlers/management/server-tools.js
/management invite-revoke -> invite-revoke.js
  Actual code: bot/src/handlers/management/server-tools.js
/management emojis -> emojis.js
  Actual code: bot/src/handlers/management/server-tools.js
/management stickers -> stickers.js
  Actual code: bot/src/handlers/management/server-tools.js
/management channel-info -> channel-info.js
  Actual code: bot/src/handlers/management/server-tools.js
/management categories -> categories.js
  Actual code: bot/src/handlers/management/server-tools.js
/management threads -> threads.js
  Actual code: bot/src/handlers/management/server-tools.js
/management permissions -> permissions.js
  Actual code: bot/src/handlers/management/server-tools.js
/management boost-capacity -> boost-capacity.js
  Actual code: bot/src/handlers/management/server-tools.js
/setup  -> setup.js
  Actual code: bot/src/handlers/management/beta-notice.js
