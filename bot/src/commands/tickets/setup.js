// /ticket setup: Post or refresh the Create ticket panel.
// Slash aur prefix dono is entry se handler par jaate hain.
import { COMMANDS_BY_ID } from "../../../../shared/src/command-catalog.js";
import { handlersByName } from "../../handlers/groups.js";
export const command = {
  id: "tickets.setup",
  root: "ticket",
  subcommand: "setup",
  definition: COMMANDS_BY_ID["tickets.setup"],
  handlerFile: "bot/src/handlers/tickets/commands.js",
  execute(context) {
    return handlersByName.get("ticket").execute(context);
  }
};
