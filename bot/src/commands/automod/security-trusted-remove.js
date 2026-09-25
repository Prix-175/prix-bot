// /security trusted-remove: Remove an automatic-containment exemption.
// Slash aur prefix dono is entry se handler par jaate hain.
import { COMMANDS_BY_ID } from "../../../../shared/src/command-catalog.js";
import { handlersByName } from "../../handlers/groups.js";
export const command = {
  id: "automod.security-trusted-remove",
  root: "security",
  subcommand: "trusted-remove",
  definition: COMMANDS_BY_ID["automod.security-trusted-remove"],
  handlerFile: "bot/src/handlers/automod/security.js",
  execute(context) {
    return handlersByName.get("security").execute(context);
  }
};
