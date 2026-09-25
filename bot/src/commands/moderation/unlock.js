/**
 * Command: /moderation unlock
 * Kaam: Restore member sending permissions.
 * Yeh is command ki entry file hai; slash aur prefix dono yahin aate hain.
 * Actual action ka code: bot/src/handlers/moderation/commands.js
 * Group ke permission/reply checks: bot/src/handlers/moderation/commands.js
 * Naam aur help: shared/src/command-catalog.js
 * Arguments/options: shared/src/command-catalog.js
 */
import { COMMANDS_BY_ID } from "../../../../shared/src/command-catalog.js";
import { handlersByName } from "../../handlers/groups.js";

export const command = {
  id: "moderation.unlock",
  root: "moderation",
  subcommand: "unlock",
  definition: COMMANDS_BY_ID["moderation.unlock"],
  handlerFile: "bot/src/handlers/moderation/commands.js",
  // Is command ka alag code chahiye to yahan likh sakte ho.
  // Common handler ki permissions, database aur reply checks bhi chalne do.
  execute(context) {
    return handlersByName.get("moderation").execute(context);
  },
};
