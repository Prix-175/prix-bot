import {command as day22_automod_security_log_channel} from './security-log-channel.js';
import {command as day22_automod_security_trusted_remove} from './security-trusted-remove.js';
import {command as day22_automod_security_trusted_add} from './security-trusted-add.js';
import {command as day22_automod_security_anti_nuke} from './security-anti-nuke.js';
import {command as day22_automod_security_anti_raid} from './security-anti-raid.js';
import {command as day22_automod_security_status} from './security-status.js';
import {command as day22_automod_emojis} from './emojis.js';
// AutoMod category ki sari command files yahan se load hoti hain.
// Nayi command file banao to uska import aur list entry yahan add karo.
import { command as command0 } from "./shield-spam-enable.js";
import { command as command1 } from "./shield-spam-disable.js";
import { command as command2 } from "./shield-spam-limit.js";
import { command as command3 } from "./shield-spam-window.js";
import { command as command4 } from "./shield-spam-status.js";
import { command as command5 } from "./shield-duplicates-enable.js";
import { command as command6 } from "./shield-duplicates-disable.js";
import { command as command7 } from "./shield-test.js";
import { command as command8 } from "./status.js";
import { command as command9 } from "./enable.js";
import { command as command10 } from "./disable.js";
import { command as command11 } from "./add-word.js";
import { command as command12 } from "./remove-word.js";
import { command as command13 } from "./words.js";
import { command as command14 } from "./links.js";
import { command as command15 } from "./invites.js";
import { command as command16 } from "./caps.js";
import { command as command17 } from "./mentions.js";
import { command as command18 } from "./reset.js";
import { command as command19 } from "./exempt-role.js";
import { command as command20 } from "./unexempt-role.js";
import { command as command21 } from "./exempt-channel.js";
import { command as command22 } from "./unexempt-channel.js";

export const commands = [
 day22_automod_security_log_channel,
 day22_automod_security_trusted_remove,
 day22_automod_security_trusted_add,
 day22_automod_security_anti_nuke,
 day22_automod_security_anti_raid,
 day22_automod_security_status,
 day22_automod_emojis,
  command0, // /shield spam-enable
  command1, // /shield spam-disable
  command2, // /shield spam-limit
  command3, // /shield spam-window
  command4, // /shield spam-status
  command5, // /shield duplicates-enable
  command6, // /shield duplicates-disable
  command7, // /shield test
  command8, // /automod status
  command9, // /automod enable
  command10, // /automod disable
  command11, // /automod add-word
  command12, // /automod remove-word
  command13, // /automod words
  command14, // /automod links
  command15, // /automod invites
  command16, // /automod caps
  command17, // /automod mentions
  command18, // /automod reset
  command19, // /automod exempt-role
  command20, // /automod unexempt-role
  command21, // /automod exempt-channel
  command22, // /automod unexempt-channel
];
