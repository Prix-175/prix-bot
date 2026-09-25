/**
 * Command: /react highfive
 * Kaam: Send a SFW anime highfive reaction.
 * Yeh is command ki entry file hai; slash aur prefix dono yahin aate hain.
 * Actual action ka code: bot/src/handlers/fun/reactions.js
 * Group ke permission/reply checks: bot/src/handlers/shared/interactive-commands.js
 * Naam aur help: shared/src/catalog/interactive.js
 * Arguments/options: shared/src/catalog/interactive.js
 */
import { COMMANDS_BY_ID } from "../../../../shared/src/command-catalog.js";
import { handlersByName } from "../../handlers/groups.js";

export const command = {
  id: "fun.react-highfive",
  root: "react",
  subcommand: "highfive",
  definition: COMMANDS_BY_ID["fun.react-highfive"],
  handlerFile: "bot/src/handlers/fun/reactions.js",
  // Is command ka alag code chahiye to yahan likh sakte ho.
  // Common handler ki permissions, database aur reply checks bhi chalne do.
  execute(context) {
    return handlersByName.get("react").execute(context);
  },
};
