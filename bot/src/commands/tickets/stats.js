/**
 * Command: /ticket stats
 * Kaam: Show server ticket status counts.
 * Yeh is command ki entry file hai; slash aur prefix dono yahin aate hain.
 * Actual action ka code: bot/src/handlers/tickets/commands.js
 * Group ke permission/reply checks: bot/src/handlers/tickets/commands.js
 * Naam aur help: shared/src/command-catalog.js
 * Arguments/options: shared/src/command-catalog.js
 */
import { COMMANDS_BY_ID } from "../../../../shared/src/command-catalog.js";
import { handlersByName } from "../../handlers/groups.js";

export const command = {
  id: "tickets.stats",
  root: "ticket",
  subcommand: "stats",
  definition: COMMANDS_BY_ID["tickets.stats"],
  handlerFile: "bot/src/handlers/tickets/commands.js",
  // Is command ka alag code chahiye to yahan likh sakte ho.
  // Common handler ki permissions, database aur reply checks bhi chalne do.
  execute(context) {
    return handlersByName.get("ticket").execute(context);
  },
};
