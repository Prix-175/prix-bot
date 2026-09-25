/**
 * Command: /arcade coinflip
 * Kaam: Flip a coin, without bets or points.
 * Yeh is command ki entry file hai; slash aur prefix dono yahin aate hain.
 * Actual action ka code: bot/src/handlers/shared/extra-commands.js
 * Group ke permission/reply checks: bot/src/handlers/shared/extra-commands.js
 * Naam aur help: shared/src/catalog/extras.js
 * Arguments/options: shared/src/catalog/extras.js
 */
import { COMMANDS_BY_ID } from "../../../../shared/src/command-catalog.js";
import { handlersByName } from "../../handlers/groups.js";

export const command = {
  id: "games.arcade-coinflip",
  root: "arcade",
  subcommand: "coinflip",
  definition: COMMANDS_BY_ID["games.arcade-coinflip"],
  handlerFile: "bot/src/handlers/shared/extra-commands.js",
  // Is command ka alag code chahiye to yahan likh sakte ho.
  // Common handler ki permissions, database aur reply checks bhi chalne do.
  execute(context) {
    return handlersByName.get("arcade").execute(context);
  },
};
