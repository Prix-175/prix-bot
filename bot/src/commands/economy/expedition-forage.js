/**
 * Command: /expedition forage
 * Kaam: Collect free forage rewards, with persistent cooldowns.
 * Yeh is command ki entry file hai; slash aur prefix dono yahin aate hain.
 * Actual action ka code: bot/src/handlers/economy/marketplace.js
 * Group ke permission/reply checks: bot/src/handlers/shared/interactive-commands.js
 * Naam aur help: shared/src/catalog/interactive.js
 * Arguments/options: shared/src/catalog/interactive.js
 */
import { COMMANDS_BY_ID } from "../../../../shared/src/command-catalog.js";
import { handlersByName } from "../../handlers/groups.js";

export const command = {
  id: "economy.expedition-forage",
  root: "expedition",
  subcommand: "forage",
  definition: COMMANDS_BY_ID["economy.expedition-forage"],
  handlerFile: "bot/src/handlers/economy/marketplace.js",
  // Is command ka alag code chahiye to yahan likh sakte ho.
  // Common handler ki permissions, database aur reply checks bhi chalne do.
  execute(context) {
    return handlersByName.get("expedition").execute(context);
  },
};
