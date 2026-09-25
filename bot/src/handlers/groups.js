import {securityCommand} from "./automod/security.js";
/* Original root command handlers ki list. Category files inhi handlers ko call karti hain. */
import { setupCommand } from "./management/beta-notice.js";
import { day9Commands } from "./shared/interactive-commands.js";
import { day10Commands } from "./shared/extra-commands.js";
import { day7Commands } from "./shared/panel-and-record-commands.js";
import { extendedCommands } from "./shared/module-commands.js";
import { communityCommands } from "./shared/community-commands.js";
import { helpCommand } from "./information/help.js";
import { pingCommand } from "./utility/ping.js";
import { serverCommand } from "./information/server.js";
import { utilityCommand } from "./utility/commands.js";
import { informationCommand } from "./information/commands.js";
import { moderationCommand } from "./moderation/commands.js";
import { rolesCommand } from "./roles/commands.js";
import { ticketsCommand } from "./tickets/commands.js";
import { automodCommand } from "./automod/commands.js";
import { funCommand } from "./fun/commands.js";
import { createCommand } from "./management/create.js";

// Yahan original command groups ikatthe hote hain. Inke andar actual kaam ka code hai.
// Individual command files commands/<category>/ me hain.
export const rootHandlers = [securityCommand,setupCommand, pingCommand, helpCommand, serverCommand, utilityCommand, informationCommand, moderationCommand, rolesCommand, ticketsCommand, automodCommand, funCommand, createCommand, ...communityCommands, ...extendedCommands, ...day7Commands, ...day9Commands, ...day10Commands];
export const handlersByName = new Map(rootHandlers.map(handler => [handler.data.name, handler]));
