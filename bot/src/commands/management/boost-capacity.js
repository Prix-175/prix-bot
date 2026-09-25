/**
 * Command: /management boost-capacity
 * Kaam: Show the server boost and media limits.
 * Yeh is command ki entry file hai; slash aur prefix dono yahin aate hain.
 * Actual action ka code: bot/src/handlers/management/server-tools.js
 * Group ke permission/reply checks: bot/src/handlers/shared/module-commands.js
 * Naam aur help: shared/src/catalog/modules.js
 * Arguments/options: shared/src/catalog/modules.js
 */
import { COMMANDS_BY_ID } from "../../../../shared/src/command-catalog.js";
import { handlersByName } from "../../handlers/groups.js";

export const command = {
  id: "management.boost-capacity",
  root: "management",
  subcommand: "boost-capacity",
  definition: COMMANDS_BY_ID["management.boost-capacity"],
  handlerFile: "bot/src/handlers/management/server-tools.js",
  // Is command ka alag code chahiye to yahan likh sakte ho.
  // Common handler ki permissions, database aur reply checks bhi chalne do.
  execute(context) {
    return handlersByName.get("management").execute(context);
  },
};
