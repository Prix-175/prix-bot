// Logging category ki sari command files yahan se load hoti hain.
// Nayi command file banao to uska import aur list entry yahan add karo.
import { command as command0 } from "./status.js";
import { command as command1 } from "./enable.js";
import { command as command2 } from "./disable.js";
import { command as command3 } from "./channel.js";
import { command as command4 } from "./events.js";
import { command as command5 } from "./event-enable.js";
import { command as command6 } from "./event-disable.js";
import { command as command7 } from "./recent.js";
import { command as command8 } from "./search.js";
import { command as command9 } from "./member.js";
import { command as command10 } from "./action.js";
import { command as command11 } from "./stats.js";
import { command as command12 } from "./export.js";
import { command as command13 } from "./retention.js";
import { command as command14 } from "./clear.js";

export const commands = [
  command0, // /logging status
  command1, // /logging enable
  command2, // /logging disable
  command3, // /logging channel
  command4, // /logging events
  command5, // /logging event-enable
  command6, // /logging event-disable
  command7, // /logging recent
  command8, // /logging search
  command9, // /logging member
  command10, // /logging action
  command11, // /logging stats
  command12, // /logging export
  command13, // /logging retention
  command14, // /logging clear
];
