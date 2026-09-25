/**
 * Command: /moderation cases
 * Kaam: List recent moderation audit cases.
 * Yeh is command ki entry file hai; slash aur prefix dono yahin aate hain.
 * Actual action ka code: bot/src/handlers/moderation/commands.js
 * Group ke permission/reply checks: bot/src/handlers/moderation/commands.js
 * Naam aur help: shared/src/command-catalog.js
 * Arguments/options: shared/src/command-catalog.js
 */
import { COMMANDS_BY_ID } from "../../../../shared/src/command-catalog.js";
import { handlersByName } from "../../handlers/groups.js";

export const command = {
  id: "moderation.cases",
  root: "moderation",
  subcommand: "cases",
  definition: COMMANDS_BY_ID["moderation.cases"],
  handlerFile: "bot/src/handlers/moderation/commands.js",
  // Is command ka alag code chahiye to yahan likh sakte ho.
  // Common handler ki permissions, database aur reply checks bhi chalne do.
  execute(context) {
    return handlersByName.get("moderation").execute(context);
  },
};
