/**
 * Command: /suggestions comments
 * Kaam: Read recent feedback.
 * Yeh is command ki entry file hai; slash aur prefix dono yahin aate hain.
 * Actual action ka code: bot/src/handlers/shared/community-commands.js
 * Group ke permission/reply checks: bot/src/handlers/shared/community-commands.js
 * Naam aur help: shared/src/catalog/community.js
 * Arguments/options: shared/src/catalog/community.js
 */
import { COMMANDS_BY_ID } from "../../../../shared/src/command-catalog.js";
import { handlersByName } from "../../handlers/groups.js";

export const command = {
  id: "suggestions.comments",
  root: "suggestions",
  subcommand: "comments",
  definition: COMMANDS_BY_ID["suggestions.comments"],
  handlerFile: "bot/src/handlers/shared/community-commands.js",
  // Is command ka alag code chahiye to yahan likh sakte ho.
  // Common handler ki permissions, database aur reply checks bhi chalne do.
  execute(context) {
    return handlersByName.get("suggestions").execute(context);
  },
};
