/**
 * Command: /social facts
 * Kaam: Read a general-knowledge fact.
 * Yeh is command ki entry file hai; slash aur prefix dono yahin aate hain.
 * Actual action ka code: bot/src/handlers/shared/extra-commands.js
 * Group ke permission/reply checks: bot/src/handlers/shared/extra-commands.js
 * Naam aur help: shared/src/catalog/extras.js
 * Arguments/options: shared/src/catalog/extras.js
 */
import { COMMANDS_BY_ID } from "../../../../shared/src/command-catalog.js";
import { handlersByName } from "../../handlers/groups.js";

export const command = {
  id: "fun.social-facts",
  root: "social",
  subcommand: "facts",
  definition: COMMANDS_BY_ID["fun.social-facts"],
  handlerFile: "bot/src/handlers/shared/extra-commands.js",
  // Is command ka alag code chahiye to yahan likh sakte ho.
  // Common handler ki permissions, database aur reply checks bhi chalne do.
  execute(context) {
    return handlersByName.get("social").execute(context);
  },
};
