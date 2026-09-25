// /reminders channel: input and permissions go through the shared community-commands handler.
import {COMMANDS_BY_ID} from "../../../../shared/src/command-catalog.js";
import {handlersByName} from "../../handlers/groups.js";
export const command={id:"reminders.channel",root:"reminders",subcommand:"channel",definition:COMMANDS_BY_ID["reminders.channel"],handlerFile:"bot/src/handlers/shared/community-commands.js",execute(context){return handlersByName.get("reminders").execute(context);}};
