/**
 * Command: /profiles visibility
 * Kaam: Make your profile public or private.
 * Yeh is command ki entry file hai; slash aur prefix dono yahin aate hain.
 * Actual action ka code: bot/src/handlers/shared/member-records.js
 * Group ke permission/reply checks: bot/src/handlers/shared/module-commands.js
 * Naam aur help: shared/src/catalog/modules.js
 * Arguments/options: shared/src/catalog/modules.js
 */
import { COMMANDS_BY_ID } from "../../../../shared/src/command-catalog.js";
import { handlersByName } from "../../handlers/groups.js";

export const command = {
  id: "profiles.visibility",
  root: "profiles",
  subcommand: "visibility",
  definition: COMMANDS_BY_ID["profiles.visibility"],
  handlerFile: "bot/src/handlers/shared/member-records.js",
  // Is command ka alag code chahiye to yahan likh sakte ho.
  // Common handler ki permissions, database aur reply checks bhi chalne do.
  execute(context) {
    return handlersByName.get("profiles").execute(context);
  },
};
