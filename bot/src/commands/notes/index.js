// Notes category ki sari command files yahan se load hoti hain.
// Nayi command file banao to uska import aur list entry yahan add karo.
import { command as command0 } from "./add.js";
import { command as command1 } from "./show.js";
import { command as command2 } from "./list.js";
import { command as command3 } from "./edit.js";
import { command as command4 } from "./delete.js";
import { command as command5 } from "./pin.js";
import { command as command6 } from "./unpin.js";
import { command as command7 } from "./search.js";
import { command as command8 } from "./rename.js";
import { command as command9 } from "./append.js";
import { command as command10 } from "./archive.js";
import { command as command11 } from "./restore.js";
import { command as command12 } from "./archived.js";
import { command as command13 } from "./export.js";
import { command as command14 } from "./stats.js";

export const commands = [
  command0, // /notes add
  command1, // /notes show
  command2, // /notes list
  command3, // /notes edit
  command4, // /notes delete
  command5, // /notes pin
  command6, // /notes unpin
  command7, // /notes search
  command8, // /notes rename
  command9, // /notes append
  command10, // /notes archive
  command11, // /notes restore
  command12, // /notes archived
  command13, // /notes export
  command14, // /notes stats
];
