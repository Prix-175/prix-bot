/**
 * Command: /fun fact
 * Kaam: Show a general-knowledge fact.
 * Yeh is command ki entry file hai; slash aur prefix dono yahin aate hain.
 * Actual action ka code: bot/src/handlers/fun/commands.js
 * Group ke permission/reply checks: bot/src/handlers/fun/commands.js
 * Naam aur help: shared/src/command-catalog.js
 * Arguments/options: shared/src/command-catalog.js
 */
import { COMMANDS_BY_ID } from "../../../../shared/src/command-catalog.js";
import { handlersByName } from "../../handlers/groups.js";

export const command = {
  id: "fun.fact",
  root: "fun",
  subcommand: "fact",
  definition: COMMANDS_BY_ID["fun.fact"],
  handlerFile: "bot/src/handlers/fun/commands.js",
  // Is command ka alag code chahiye to yahan likh sakte ho.
  // Common handler ki permissions, database aur reply checks bhi chalne do.
  execute(context) {
    return handlersByName.get("fun").execute(context);
  },
};
