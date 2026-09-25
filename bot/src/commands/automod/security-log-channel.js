// /security log-channel: Choose the private security alert channel.
// Slash aur prefix dono is entry se handler par jaate hain.
import { COMMANDS_BY_ID } from "../../../../shared/src/command-catalog.js";
import { handlersByName } from "../../handlers/groups.js";
export const command = {
  id: "automod.security-log-channel",
  root: "security",
  subcommand: "log-channel",
  definition: COMMANDS_BY_ID["automod.security-log-channel"],
  handlerFile: "bot/src/handlers/automod/security.js",
  execute(context) {
    return handlersByName.get("security").execute(context);
  }
};
