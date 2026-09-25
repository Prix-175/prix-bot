import {command as day22_tickets_controls} from './controls.js';
import {command as day22_tickets_transcript} from './transcript.js';
import {command as day22_tickets_setup} from './setup.js';
// Tickets category ki sari command files yahan se load hoti hain.
// Nayi command file banao to uska import aur list entry yahan add karo.
import { command as command0 } from "./ticketpanel-create.js";
import { command as command1 } from "./ticketpanel-show.js";
import { command as command2 } from "./ticketpanel-title.js";
import { command as command3 } from "./ticketpanel-description.js";
import { command as command4 } from "./ticketpanel-button.js";
import { command as command5 } from "./ticketpanel-enable.js";
import { command as command6 } from "./ticketpanel-disable.js";
import { command as command7 } from "./ticketpanel-publish.js";
import { command as command8 } from "./ticketpanel-delete.js";
import { command as command9 } from "./ticketpanel-open.js";
import { command as command10 } from "./open.js";
import { command as command11 } from "./close.js";
import { command as command12 } from "./claim.js";
import { command as command13 } from "./unclaim.js";
import { command as command14 } from "./add.js";
import { command as command15 } from "./remove.js";
import { command as command16 } from "./rename.js";
import { command as command17 } from "./priority.js";
import { command as command18 } from "./info.js";
import { command as command19 } from "./list.js";
import { command as command20 } from "./my.js";
import { command as command21 } from "./stats.js";
import { command as command22 } from "./subject.js";
import { command as command23 } from "./reopen.js";
import { command as command24 } from "./staff.js";

export const commands = [
 day22_tickets_controls,
 day22_tickets_transcript,
 day22_tickets_setup,
  command0, // /ticketpanel create
  command1, // /ticketpanel show
  command2, // /ticketpanel title
  command3, // /ticketpanel description
  command4, // /ticketpanel button
  command5, // /ticketpanel enable
  command6, // /ticketpanel disable
  command7, // /ticketpanel publish
  command8, // /ticketpanel delete
  command9, // /ticketpanel open
  command10, // /ticket open
  command11, // /ticket close
  command12, // /ticket claim
  command13, // /ticket unclaim
  command14, // /ticket add
  command15, // /ticket remove
  command16, // /ticket rename
  command17, // /ticket priority
  command18, // /ticket info
  command19, // /ticket list
  command20, // /ticket my
  command21, // /ticket stats
  command22, // /ticket subject
  command23, // /ticket reopen
  command24, // /ticket staff
];
