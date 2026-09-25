// /announcement cancel: input and permissions go through the shared panel-and-record-commands handler.
import {COMMANDS_BY_ID} from "../../../../shared/src/command-catalog.js";
import {handlersByName} from "../../handlers/groups.js";
export const command={id:"embeds.announcement-cancel",root:"announcement",subcommand:"cancel",definition:COMMANDS_BY_ID["embeds.announcement-cancel"],handlerFile:"bot/src/handlers/shared/panel-and-record-commands.js",execute(context){return handlersByName.get("announcement").execute(context);}};
