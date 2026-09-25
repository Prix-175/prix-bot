/**
 * Command: /ticket list
 * Kaam: List recent open tickets.
 * Yeh is command ki entry file hai; slash aur prefix dono yahin aate hain.
 * Actual action ka code: bot/src/handlers/tickets/commands.js
 * Group ke permission/reply checks: bot/src/handlers/tickets/commands.js
 * Naam aur help: shared/src/command-catalog.js
 * Arguments/options: shared/src/command-catalog.js
 */
import { COMMANDS_BY_ID } from "../../../../shared/src/command-catalog.js";
import { handlersByName } from "../../handlers/groups.js";

export const command = {
  id: "tickets.list",
  root: "ticket",
  subcommand: "list",
  definition: COMMANDS_BY_ID["tickets.list"],
  handlerFile: "bot/src/handlers/tickets/commands.js",
  // Is command ka alag code chahiye to yahan likh sakte ho.
  // Common handler ki permissions, database aur reply checks bhi chalne do.
  execute(context) {
    return handlersByName.get("ticket").execute(context);
  },
};
