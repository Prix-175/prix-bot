/**
 * Command: /tags unlock
 * Kaam: Allow tag owner edits again.
 * Yeh is command ki entry file hai; slash aur prefix dono yahin aate hain.
 * Actual action ka code: bot/src/handlers/shared/community-commands.js
 * Group ke permission/reply checks: bot/src/handlers/shared/community-commands.js
 * Naam aur help: shared/src/catalog/community.js
 * Arguments/options: shared/src/catalog/community.js
 */
import { COMMANDS_BY_ID } from "../../../../shared/src/command-catalog.js";
import { handlersByName } from "../../handlers/groups.js";

export const command = {
  id: "tags.unlock",
  root: "tags",
  subcommand: "unlock",
  definition: COMMANDS_BY_ID["tags.unlock"],
  handlerFile: "bot/src/handlers/shared/community-commands.js",
  // Is command ka alag code chahiye to yahan likh sakte ho.
  // Common handler ki permissions, database aur reply checks bhi chalne do.
  execute(context) {
    return handlersByName.get("tags").execute(context);
  },
};
