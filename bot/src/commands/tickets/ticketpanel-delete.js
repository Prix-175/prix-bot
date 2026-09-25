/**
 * Command: /ticketpanel delete
 * Kaam: Delete a panel without deleting existing tickets.
 * Yeh is command ki entry file hai; slash aur prefix dono yahin aate hain.
 * Actual action ka code: bot/src/handlers/shared/panels.js
 * Group ke permission/reply checks: bot/src/handlers/shared/panel-and-record-commands.js
 * Naam aur help: shared/src/catalog/panels-and-records.js
 * Arguments/options: shared/src/catalog/panels-and-records.js
 */
import { COMMANDS_BY_ID } from "../../../../shared/src/command-catalog.js";
import { handlersByName } from "../../handlers/groups.js";

export const command = {
  id: "tickets.ticketpanel-delete",
  root: "ticketpanel",
  subcommand: "delete",
  definition: COMMANDS_BY_ID["tickets.ticketpanel-delete"],
  handlerFile: "bot/src/handlers/shared/panels.js",
  // Is command ka alag code chahiye to yahan likh sakte ho.
  // Common handler ki permissions, database aur reply checks bhi chalne do.
  execute(context) {
    return handlersByName.get("ticketpanel").execute(context);
  },
};
