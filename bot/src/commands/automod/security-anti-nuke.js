// /security anti-nuke: Detect destructive audit actions by an executor.
// Slash aur prefix dono is entry se handler par jaate hain.
import { COMMANDS_BY_ID } from "../../../../shared/src/command-catalog.js";
import { handlersByName } from "../../handlers/groups.js";
export const command = {
  id: "automod.security-anti-nuke",
  root: "security",
  subcommand: "anti-nuke",
  definition: COMMANDS_BY_ID["automod.security-anti-nuke"],
  handlerFile: "bot/src/handlers/automod/security.js",
  execute(context) {
    return handlersByName.get("security").execute(context);
  }
};
