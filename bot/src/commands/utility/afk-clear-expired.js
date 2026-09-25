/**
 * Command: /afk clear-expired
 * Kaam: Remove expired AFK records from this server.
 * Yeh is command ki entry file hai; slash aur prefix dono yahin aate hain.
 * Actual action ka code: bot/src/handlers/utility/afk.js
 * Group ke permission/reply checks: bot/src/handlers/shared/panel-and-record-commands.js
 * Naam aur help: shared/src/catalog/panels-and-records.js
 * Arguments/options: shared/src/catalog/panels-and-records.js
 */
import { COMMANDS_BY_ID } from "../../../../shared/src/command-catalog.js";
import { handlersByName } from "../../handlers/groups.js";

export const command = {
  id: "utility.afk-clear-expired",
  root: "afk",
  subcommand: "clear-expired",
  definition: COMMANDS_BY_ID["utility.afk-clear-expired"],
  handlerFile: "bot/src/handlers/utility/afk.js",
  // Is command ka alag code chahiye to yahan likh sakte ho.
  // Common handler ki permissions, database aur reply checks bhi chalne do.
  execute(context) {
    return handlersByName.get("afk").execute(context);
  },
};
