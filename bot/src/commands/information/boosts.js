/**
 * Command: /info boosts
 * Kaam: Show server boost level and count.
 * Yeh is command ki entry file hai; slash aur prefix dono yahin aate hain.
 * Actual action ka code: bot/src/handlers/information/commands.js
 * Group ke permission/reply checks: bot/src/handlers/information/commands.js
 * Naam aur help: shared/src/command-catalog.js
 * Arguments/options: shared/src/command-catalog.js
 */
import { COMMANDS_BY_ID } from "../../../../shared/src/command-catalog.js";
import { handlersByName } from "../../handlers/groups.js";

export const command = {
  id: "information.boosts",
  root: "info",
  subcommand: "boosts",
  definition: COMMANDS_BY_ID["information.boosts"],
  handlerFile: "bot/src/handlers/information/commands.js",
  // Is command ka alag code chahiye to yahan likh sakte ho.
  // Common handler ki permissions, database aur reply checks bhi chalne do.
  execute(context) {
    return handlersByName.get("info").execute(context);
  },
};
