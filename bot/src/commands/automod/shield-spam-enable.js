/**
 * Command: /shield spam-enable
 * Kaam: Enable per-member message burst detection.
 * Yeh is command ki entry file hai; slash aur prefix dono yahin aate hain.
 * Actual action ka code: bot/src/handlers/automod/spam-filter.js
 * Group ke permission/reply checks: bot/src/handlers/shared/interactive-commands.js
 * Naam aur help: shared/src/catalog/interactive.js
 * Arguments/options: shared/src/catalog/interactive.js
 */
import { COMMANDS_BY_ID } from "../../../../shared/src/command-catalog.js";
import { handlersByName } from "../../handlers/groups.js";

export const command = {
  id: "automod.shield-spam-enable",
  root: "shield",
  subcommand: "spam-enable",
  definition: COMMANDS_BY_ID["automod.shield-spam-enable"],
  handlerFile: "bot/src/handlers/automod/spam-filter.js",
  // Is command ka alag code chahiye to yahan likh sakte ho.
  // Common handler ki permissions, database aur reply checks bhi chalne do.
  execute(context) {
    return handlersByName.get("shield").execute(context);
  },
};
