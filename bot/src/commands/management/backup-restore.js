/**
 * Command: /backup restore
 * Kaam: Restore snapshot fields; subscriptions stay unchanged.
 * Yeh is command ki entry file hai; slash aur prefix dono yahin aate hain.
 * Actual action ka code: bot/src/handlers/shared/scheduled-records.js
 * Group ke permission/reply checks: bot/src/handlers/shared/panel-and-record-commands.js
 * Naam aur help: shared/src/catalog/panels-and-records.js
 * Arguments/options: shared/src/catalog/panels-and-records.js
 */
import { COMMANDS_BY_ID } from "../../../../shared/src/command-catalog.js";
import { handlersByName } from "../../handlers/groups.js";

export const command = {
  id: "management.backup-restore",
  root: "backup",
  subcommand: "restore",
  definition: COMMANDS_BY_ID["management.backup-restore"],
  handlerFile: "bot/src/handlers/shared/scheduled-records.js",
  // Is command ka alag code chahiye to yahan likh sakte ho.
  // Common handler ki permissions, database aur reply checks bhi chalne do.
  execute(context) {
    return handlersByName.get("backup").execute(context);
  },
};
