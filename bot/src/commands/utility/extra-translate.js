/**
 * Command: /extra translate
 * Kaam: Translate text with MyMemory; text goes to that provider.
 * Yeh is command ki entry file hai; slash aur prefix dono yahin aate hain.
 * Actual action ka code: bot/src/handlers/shared/extra-commands.js
 * Group ke permission/reply checks: bot/src/handlers/shared/extra-commands.js
 * Naam aur help: shared/src/catalog/extras.js
 * Arguments/options: shared/src/catalog/extras.js
 */
import { COMMANDS_BY_ID } from "../../../../shared/src/command-catalog.js";
import { handlersByName } from "../../handlers/groups.js";

export const command = {
  id: "utility.extra-translate",
  root: "extra",
  subcommand: "translate",
  definition: COMMANDS_BY_ID["utility.extra-translate"],
  handlerFile: "bot/src/handlers/shared/extra-commands.js",
  // Is command ka alag code chahiye to yahan likh sakte ho.
  // Common handler ki permissions, database aur reply checks bhi chalne do.
  execute(context) {
    return handlersByName.get("extra").execute(context);
  },
};
