// /security anti-raid: Detect join bursts; optionally timeout new accounts.
// Slash aur prefix dono is entry se handler par jaate hain.
import { COMMANDS_BY_ID } from "../../../../shared/src/command-catalog.js";
import { handlersByName } from "../../handlers/groups.js";
export const command = {
  id: "automod.security-anti-raid",
  root: "security",
  subcommand: "anti-raid",
  definition: COMMANDS_BY_ID["automod.security-anti-raid"],
  handlerFile: "bot/src/handlers/automod/security.js",
  execute(context) {
    return handlersByName.get("security").execute(context);
  }
};
