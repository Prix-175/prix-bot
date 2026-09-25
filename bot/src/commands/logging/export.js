/**
 * Command: /logging export
 * Kaam: Download the latest 500 event records.
 * Yeh is command ki entry file hai; slash aur prefix dono yahin aate hain.
 * Actual action ka code: bot/src/handlers/shared/community-settings.js
 * Group ke permission/reply checks: bot/src/handlers/shared/community-commands.js
 * Naam aur help: shared/src/catalog/community.js
 * Arguments/options: shared/src/catalog/community.js
 */
import { COMMANDS_BY_ID } from "../../../../shared/src/command-catalog.js";
import { handlersByName } from "../../handlers/groups.js";

export const command = {
  id: "logging.export",
  root: "logging",
  subcommand: "export",
  definition: COMMANDS_BY_ID["logging.export"],
  handlerFile: "bot/src/handlers/shared/community-settings.js",
  // Is command ka alag code chahiye to yahan likh sakte ho.
  // Common handler ki permissions, database aur reply checks bhi chalne do.
  execute(context) {
    return handlersByName.get("logging").execute(context);
  },
};
