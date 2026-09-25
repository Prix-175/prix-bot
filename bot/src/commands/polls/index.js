// Polls category ki sari command files yahan se load hoti hain.
// Nayi command file banao to uska import aur list entry yahan add karo.
import { command as command0 } from "./create.js";
import { command as command1 } from "./vote.js";
import { command as command2 } from "./unvote.js";
import { command as command3 } from "./results.js";
import { command as command4 } from "./list.js";
import { command as command5 } from "./close.js";
import { command as command6 } from "./reopen.js";
import { command as command7 } from "./delete.js";
import { command as command8 } from "./question.js";
import { command as command9 } from "./options.js";
import { command as command10 } from "./anonymous.js";
import { command as command11 } from "./public.js";
import { command as command12 } from "./my.js";
import { command as command13 } from "./info.js";
import { command as command14 } from "./export.js";

export const commands = [
  command0, // /polls create
  command1, // /polls vote
  command2, // /polls unvote
  command3, // /polls results
  command4, // /polls list
  command5, // /polls close
  command6, // /polls reopen
  command7, // /polls delete
  command8, // /polls question
  command9, // /polls options
  command10, // /polls anonymous
  command11, // /polls public
  command12, // /polls my
  command13, // /polls info
  command14, // /polls export
];
