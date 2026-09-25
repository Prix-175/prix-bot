/**
 * Command: /embeds button-remove
 * Kaam: Remove a link button by position.
 * Yeh is command ki entry file hai; slash aur prefix dono yahin aate hain.
 * Actual action ka code: bot/src/handlers/embeds/editor.js
 * Group ke permission/reply checks: bot/src/handlers/shared/module-commands.js
 * Naam aur help: shared/src/catalog/modules.js
 * Arguments/options: shared/src/catalog/modules.js
 */
import { COMMANDS_BY_ID } from "../../../../shared/src/command-catalog.js";
import { handlersByName } from "../../handlers/groups.js";

export const command = {
  id: "embeds.button-remove",
  root: "embeds",
  subcommand: "button-remove",
  definition: COMMANDS_BY_ID["embeds.button-remove"],
  handlerFile: "bot/src/handlers/embeds/editor.js",
  // Is command ka alag code chahiye to yahan likh sakte ho.
  // Common handler ki permissions, database aur reply checks bhi chalne do.
  execute(context) {
    return handlersByName.get("embeds").execute(context);
  },
};
