/**
 * Command: /roles permissions
 * Kaam: Add, remove or replace a role’s permissions safely.
 * Yeh is command ki entry file hai; slash aur prefix dono yahin aate hain.
 * Actual action ka code: bot/src/handlers/roles/commands.js
 * Group ke permission/reply checks: bot/src/handlers/roles/commands.js
 * Naam aur help: shared/src/command-catalog.js
 * Arguments/options: shared/src/command-options.js
 */
import { COMMANDS_BY_ID } from "../../../../shared/src/command-catalog.js";
import { handlersByName } from "../../handlers/groups.js";

export const command = {
  id: "roles.permissions",
  root: "roles",
  subcommand: "permissions",
  definition: COMMANDS_BY_ID["roles.permissions"],
  handlerFile: "bot/src/handlers/roles/commands.js",
  // Is command ka alag code chahiye to yahan likh sakte ho.
  // Common handler ki permissions, database aur reply checks bhi chalne do.
  execute(context) {
    return handlersByName.get("roles").execute(context);
  },
};
