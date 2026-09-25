/**
 * Command: /tools nickname-reset
 * Kaam: Reset your own server nickname.
 * Yeh is command ki entry file hai; slash aur prefix dono yahin aate hain.
 * Actual action ka code: bot/src/handlers/utility/tools.js
 * Group ke permission/reply checks: bot/src/handlers/shared/interactive-commands.js
 * Naam aur help: shared/src/catalog/interactive.js
 * Arguments/options: shared/src/catalog/interactive.js
 */
import { COMMANDS_BY_ID } from "../../../../shared/src/command-catalog.js";
import { handlersByName } from "../../handlers/groups.js";

export const command = {
  id: "utility.tools-nickname-reset",
  root: "tools",
  subcommand: "nickname-reset",
  definition: COMMANDS_BY_ID["utility.tools-nickname-reset"],
  handlerFile: "bot/src/handlers/utility/tools.js",
  // Is command ka alag code chahiye to yahan likh sakte ho.
  // Common handler ki permissions, database aur reply checks bhi chalne do.
  execute(context) {
    return handlersByName.get("tools").execute(context);
  },
};
