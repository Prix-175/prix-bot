/**
 * Command: /productivity focus-history
 * Kaam: Show your recent completed focus sessions.
 * Yeh is command ki entry file hai; slash aur prefix dono yahin aate hain.
 * Actual action ka code: bot/src/handlers/shared/content-records.js
 * Group ke permission/reply checks: bot/src/handlers/shared/module-commands.js
 * Naam aur help: shared/src/catalog/modules.js
 * Arguments/options: shared/src/catalog/modules.js
 */
import { COMMANDS_BY_ID } from "../../../../shared/src/command-catalog.js";
import { handlersByName } from "../../handlers/groups.js";

export const command = {
  id: "productivity.focus-history",
  root: "productivity",
  subcommand: "focus-history",
  definition: COMMANDS_BY_ID["productivity.focus-history"],
  handlerFile: "bot/src/handlers/shared/content-records.js",
  // Is command ka alag code chahiye to yahan likh sakte ho.
  // Common handler ki permissions, database aur reply checks bhi chalne do.
  execute(context) {
    return handlersByName.get("productivity").execute(context);
  },
};
