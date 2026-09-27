// Moderation category ki sari command files yahan se load hoti hain.
// Nayi command file banao to uska import aur list entry yahan add karo.
import { command as command0 } from "./modtools-tempban.js";
import { command as command1 } from "./modtools-tempbans.js";
import { command as command2 } from "./modtools-cancel-tempban.js";
import { command as command3 } from "./modtools-channel-nuke-preview.js";
import { command as command4 } from "./modtools-channel-nuke.js";
import { command as command5 } from "./modtools-server-lockdown.js";
import { command as command6 } from "./warn.js";
import { command as command7 } from "./warnings.js";
import { command as command8 } from "./clear-warnings.js";
import { command as command9 } from "./timeout.js";
import { command as command10 } from "./untimeout.js";
import { command as command11 } from "./kick.js";
import { command as command12 } from "./ban.js";
import { command as command13 } from "./unban.js";
import { command as command14 } from "./purge.js";
import { command as command15 } from "./slowmode.js";
import { command as command16 } from "./lock.js";
import { command as command17 } from "./unlock.js";
import { command as command18 } from "./nickname.js";
import { command as command19 } from "./cases.js";
import { command as command20 } from "./case.js";

import { command as chatpack } from "./chatpack.js";

export const commands = [
  chatpack,
  command0, // /modtools tempban
  command1, // /modtools tempbans
  command2, // /modtools cancel-tempban
  command3, // /modtools channel-nuke-preview
  command4, // /modtools channel-nuke
  command5, // /modtools server-lockdown
  command6, // /moderation warn
  command7, // /moderation warnings
  command8, // /moderation clear-warnings
  command9, // /moderation timeout
  command10, // /moderation untimeout
  command11, // /moderation kick
  command12, // /moderation ban
  command13, // /moderation unban
  command14, // /moderation purge
  command15, // /moderation slowmode
  command16, // /moderation lock
  command17, // /moderation unlock
  command18, // /moderation nickname
  command19, // /moderation cases
  command20, // /moderation case
];
