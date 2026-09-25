// /automod emojis: Set maximum emoji per message; zero disables this filter.
// Slash aur prefix dono is entry se handler par jaate hain.
import { COMMANDS_BY_ID } from "../../../../shared/src/command-catalog.js";
import { handlersByName } from "../../handlers/groups.js";
export const command = {
  id: "automod.emojis",
  root: "automod",
  subcommand: "emojis",
  definition: COMMANDS_BY_ID["automod.emojis"],
  handlerFile: "bot/src/handlers/automod/commands.js",
  execute(context) {
    return handlersByName.get("automod").execute(context);
  }
};
