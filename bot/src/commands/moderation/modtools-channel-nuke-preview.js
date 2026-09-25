/**
 * Command: /modtools channel-nuke-preview
 * Kaam: Preview permanent message loss from recreating a text channel.
 * Yeh is command ki entry file hai; slash aur prefix dono yahin aate hain.
 * Actual action ka code: bot/src/handlers/moderation/tools.js
 * Group ke permission/reply checks: bot/src/handlers/shared/interactive-commands.js
 * Naam aur help: shared/src/catalog/interactive.js
 * Arguments/options: shared/src/catalog/interactive.js
 */
import { COMMANDS_BY_ID } from "../../../../shared/src/command-catalog.js";
import { handlersByName } from "../../handlers/groups.js";

export const command = {
  id: "moderation.modtools-channel-nuke-preview",
  root: "modtools",
  subcommand: "channel-nuke-preview",
  definition: COMMANDS_BY_ID["moderation.modtools-channel-nuke-preview"],
  handlerFile: "bot/src/handlers/moderation/tools.js",
  // Is command ka alag code chahiye to yahan likh sakte ho.
  // Common handler ki permissions, database aur reply checks bhi chalne do.
  execute(context) {
    return handlersByName.get("modtools").execute(context);
  },
};
