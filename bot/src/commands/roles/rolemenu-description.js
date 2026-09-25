/**
 * Command: /rolemenu description
 * Kaam: Edit role panel text.
 * Yeh is command ki entry file hai; slash aur prefix dono yahin aate hain.
 * Actual action ka code: bot/src/handlers/shared/panels.js
 * Group ke permission/reply checks: bot/src/handlers/shared/panel-and-record-commands.js
 * Naam aur help: shared/src/catalog/panels-and-records.js
 * Arguments/options: shared/src/catalog/panels-and-records.js
 */
import { COMMANDS_BY_ID } from "../../../../shared/src/command-catalog.js";
import { handlersByName } from "../../handlers/groups.js";

export const command = {
  id: "roles.rolemenu-description",
  root: "rolemenu",
  subcommand: "description",
  definition: COMMANDS_BY_ID["roles.rolemenu-description"],
  handlerFile: "bot/src/handlers/shared/panels.js",
  // Is command ka alag code chahiye to yahan likh sakte ho.
  // Common handler ki permissions, database aur reply checks bhi chalne do.
  execute(context) {
    return handlersByName.get("rolemenu").execute(context);
  },
};
