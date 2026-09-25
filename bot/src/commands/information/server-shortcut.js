/**
 * /server ka standalone shortcut.
 * Actual kaam: bot/src/handlers/information/server.js
 * Yeh bhi isi category ke index se load hota hai.
 */
import { handlersByName } from "../../handlers/groups.js";
export const command = {
  id: "information.server", root: "server", subcommand: null,
  handlerFile: "bot/src/handlers/information/server.js",
  execute(context) { return handlersByName.get("server").execute(context); },
};
