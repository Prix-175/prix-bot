/**
 * Command: /moderation slowmode
 * Kaam: Set channel slowmode delay.
 * Yeh is command ki entry file hai; slash aur prefix dono yahin aate hain.
 * Actual action ka code: bot/src/handlers/moderation/commands.js
 * Group ke permission/reply checks: bot/src/handlers/moderation/commands.js
 * Naam aur help: shared/src/command-catalog.js
 * Arguments/options: shared/src/command-options.js
 */
import { COMMANDS_BY_ID } from "../../../../shared/src/command-catalog.js";
import { handlersByName } from "../../handlers/groups.js";

export const command = {
  id: "moderation.slowmode",
  root: "moderation",
  subcommand: "slowmode",
  definition: COMMANDS_BY_ID["moderation.slowmode"],
  handlerFile: "bot/src/handlers/moderation/commands.js",
  // Is command ka alag code chahiye to yahan likh sakte ho.
  // Common handler ki permissions, database aur reply checks bhi chalne do.
  execute(context) {
    return handlersByName.get("moderation").execute(context);
  },
};
