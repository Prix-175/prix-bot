/**
 * Command: /custom clear-channel
 * Kaam: Allow a response in any eligible channel.
 * Yeh is command ki entry file hai; slash aur prefix dono yahin aate hain.
 * Actual action ka code: bot/src/handlers/shared/scheduled-records.js
 * Group ke permission/reply checks: bot/src/handlers/shared/panel-and-record-commands.js
 * Naam aur help: shared/src/catalog/panels-and-records.js
 * Arguments/options: shared/src/catalog/panels-and-records.js
 */
import { COMMANDS_BY_ID } from "../../../../shared/src/command-catalog.js";
import { handlersByName } from "../../handlers/groups.js";

export const command = {
  id: "tags.custom-clear-channel",
  root: "custom",
  subcommand: "clear-channel",
  definition: COMMANDS_BY_ID["tags.custom-clear-channel"],
  handlerFile: "bot/src/handlers/shared/scheduled-records.js",
  // Is command ka alag code chahiye to yahan likh sakte ho.
  // Common handler ki permissions, database aur reply checks bhi chalne do.
  execute(context) {
    return handlersByName.get("custom").execute(context);
  },
};
