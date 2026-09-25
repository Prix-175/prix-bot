// /ticket transcript: Download up to 500 recent ticket messages.
// Slash aur prefix dono is entry se handler par jaate hain.
import { COMMANDS_BY_ID } from "../../../../shared/src/command-catalog.js";
import { handlersByName } from "../../handlers/groups.js";
export const command = {
  id: "tickets.transcript",
  root: "ticket",
  subcommand: "transcript",
  definition: COMMANDS_BY_ID["tickets.transcript"],
  handlerFile: "bot/src/handlers/tickets/commands.js",
  execute(context) {
    return handlersByName.get("ticket").execute(context);
  }
};
