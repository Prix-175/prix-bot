// Server Management category ki sari command files yahan se load hoti hain.
// Nayi command file banao to uska import aur list entry yahan add karo.
import { command as command0 } from "./backup-create.js";
import { command as command1 } from "./backup-list.js";
import { command as command2 } from "./backup-show.js";
import { command as command3 } from "./backup-diff.js";
import { command as command4 } from "./backup-restore.js";
import { command as command5 } from "./backup-rename.js";
import { command as command6 } from "./backup-delete.js";
import { command as command7 } from "./backup-export.js";
import { command as command8 } from "./channel-create.js";
import { command as command9 } from "./category-create.js";
import { command as command10 } from "./voice-create.js";
import { command as command11 } from "./channel-rename.js";
import { command as command12 } from "./channel-topic.js";
import { command as command13 } from "./channel-delete.js";
import { command as command14 } from "./channel-move.js";
import { command as command15 } from "./slowmode.js";
import { command as command16 } from "./voice-limit.js";
import { command as command17 } from "./voice-bitrate.js";
import { command as command18 } from "./thread-create.js";
import { command as command19 } from "./thread-archive.js";
import { command as command20 } from "./thread-unarchive.js";
import { command as command21 } from "./thread-lock.js";
import { command as command22 } from "./thread-unlock.js";
import { command as command23 } from "./invites.js";
import { command as command24 } from "./invite-create.js";
import { command as command25 } from "./invite-revoke.js";
import { command as command26 } from "./emojis.js";
import { command as command27 } from "./stickers.js";
import { command as command28 } from "./channel-info.js";
import { command as command29 } from "./categories.js";
import { command as command30 } from "./threads.js";
import { command as command31 } from "./permissions.js";
import { command as command32 } from "./boost-capacity.js";
import { command as command33 } from "./setup.js";

export const commands = [
  command0, // /backup create
  command1, // /backup list
  command2, // /backup show
  command3, // /backup diff
  command4, // /backup restore
  command5, // /backup rename
  command6, // /backup delete
  command7, // /backup export
  command8, // /management channel-create
  command9, // /management category-create
  command10, // /management voice-create
  command11, // /management channel-rename
  command12, // /management channel-topic
  command13, // /management channel-delete
  command14, // /management channel-move
  command15, // /management slowmode
  command16, // /management voice-limit
  command17, // /management voice-bitrate
  command18, // /management thread-create
  command19, // /management thread-archive
  command20, // /management thread-unarchive
  command21, // /management thread-lock
  command22, // /management thread-unlock
  command23, // /management invites
  command24, // /management invite-create
  command25, // /management invite-revoke
  command26, // /management emojis
  command27, // /management stickers
  command28, // /management channel-info
  command29, // /management categories
  command30, // /management threads
  command31, // /management permissions
  command32, // /management boost-capacity
  command33, // /setup
];
