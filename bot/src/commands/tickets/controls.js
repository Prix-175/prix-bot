// /ticket controls: Post ticket controls in the current ticket.
// Slash aur prefix dono is entry se handler par jaate hain.
import { COMMANDS_BY_ID } from "../../../../shared/src/command-catalog.js";
import { handlersByName } from "../../handlers/groups.js";
export const command = {
  id: "tickets.controls",
  root: "ticket",
  subcommand: "controls",
  definition: COMMANDS_BY_ID["tickets.controls"],
  handlerFile: "bot/src/handlers/tickets/commands.js",
  execute(context) {
    return handlersByName.get("ticket").execute(context);
  }
};
