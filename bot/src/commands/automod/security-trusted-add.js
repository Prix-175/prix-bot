// /security trusted-add: Exclude a trusted member from automatic containment.
// Slash aur prefix dono is entry se handler par jaate hain.
import { COMMANDS_BY_ID } from "../../../../shared/src/command-catalog.js";
import { handlersByName } from "../../handlers/groups.js";
export const command = {
  id: "automod.security-trusted-add",
  root: "security",
  subcommand: "trusted-add",
  definition: COMMANDS_BY_ID["automod.security-trusted-add"],
  handlerFile: "bot/src/handlers/automod/security.js",
  execute(context) {
    return handlersByName.get("security").execute(context);
  }
};
