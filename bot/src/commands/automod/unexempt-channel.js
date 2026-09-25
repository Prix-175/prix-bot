/**
 * Command: /automod unexempt-channel
 * Kaam: Remove a channel exemption.
 * Yeh is command ki entry file hai; slash aur prefix dono yahin aate hain.
 * Actual action ka code: bot/src/handlers/automod/commands.js
 * Group ke permission/reply checks: bot/src/handlers/automod/commands.js
 * Naam aur help: shared/src/command-catalog.js
 * Arguments/options: shared/src/command-options.js
 */
import { COMMANDS_BY_ID } from "../../../../shared/src/command-catalog.js";
import { handlersByName } from "../../handlers/groups.js";

export const command = {
  id: "automod.unexempt-channel",
  root: "automod",
  subcommand: "unexempt-channel",
  definition: COMMANDS_BY_ID["automod.unexempt-channel"],
  handlerFile: "bot/src/handlers/automod/commands.js",
  // Is command ka alag code chahiye to yahan likh sakte ho.
  // Common handler ki permissions, database aur reply checks bhi chalne do.
  execute(context) {
    return handlersByName.get("automod").execute(context);
  },
};
