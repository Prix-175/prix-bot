/**
 * /ping ka standalone shortcut.
 * Actual kaam: bot/src/handlers/utility/ping.js
 * Yeh bhi isi category ke index se load hota hai.
 */
import { handlersByName } from "../../handlers/groups.js";
export const command = {
  id: "utility.ping", root: "ping", subcommand: null,
  handlerFile: "bot/src/handlers/utility/ping.js",
  execute(context) { return handlersByName.get("ping").execute(context); },
};
