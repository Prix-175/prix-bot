// Roles category ki sari command files yahan se load hoti hain.
// Nayi command file banao to uska import aur list entry yahan add karo.
import { command as command0 } from "./rolemenu-create.js";
import { command as command1 } from "./rolemenu-list.js";
import { command as command2 } from "./rolemenu-show.js";
import { command as command3 } from "./rolemenu-add.js";
import { command as command4 } from "./rolemenu-remove.js";
import { command as command5 } from "./rolemenu-rename.js";
import { command as command6 } from "./rolemenu-description.js";
import { command as command7 } from "./rolemenu-enable.js";
import { command as command8 } from "./rolemenu-disable.js";
import { command as command9 } from "./rolemenu-publish.js";
import { command as command10 } from "./rolemenu-delete.js";
import { command as command11 } from "./rolemenu-join.js";
import { command as command12 } from "./rolemenu-leave.js";
import { command as command13 } from "./permissions.js";
import { command as command14 } from "./add.js";
import { command as command15 } from "./remove.js";
import { command as command16 } from "./toggle.js";
import { command as command17 } from "./info.js";
import { command as command18 } from "./list.js";
import { command as command19 } from "./create.js";
import { command as command20 } from "./delete.js";
import { command as command21 } from "./rename.js";
import { command as command22 } from "./color.js";
import { command as command23 } from "./members.js";
import { command as command24 } from "./hoist.js";
import { command as command25 } from "./mentionable.js";
import { command as command26 } from "./copy.js";
import { command as command27 } from "./compare.js";
import { command as command28 } from "./highest.js";
import { command as command29 } from "./create-alias.js";

export const commands = [
  command0, // /rolemenu create
  command1, // /rolemenu list
  command2, // /rolemenu show
  command3, // /rolemenu add
  command4, // /rolemenu remove
  command5, // /rolemenu rename
  command6, // /rolemenu description
  command7, // /rolemenu enable
  command8, // /rolemenu disable
  command9, // /rolemenu publish
  command10, // /rolemenu delete
  command11, // /rolemenu join
  command12, // /rolemenu leave
  command13, // /roles permissions
  command14, // /roles add
  command15, // /roles remove
  command16, // /roles toggle
  command17, // /roles info
  command18, // /roles list
  command19, // /roles create
  command20, // /roles delete
  command21, // /roles rename
  command22, // /roles color
  command23, // /roles members
  command24, // /roles hoist
  command25, // /roles mentionable
  command26, // /roles copy
  command27, // /roles compare
  command28, // /roles highest
  command29, // /create role
];
