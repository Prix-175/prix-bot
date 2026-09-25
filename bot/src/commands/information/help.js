/**
 * /help ka standalone shortcut.
 * Actual kaam: bot/src/handlers/information/help.js
 * Yeh bhi isi category ke index se load hota hai.
 */
import { handlersByName } from "../../handlers/groups.js";
export const command = {
  id: "help", root: "help", subcommand: null,
  handlerFile: "bot/src/handlers/information/help.js",
  execute(context) { return handlersByName.get("help").execute(context); },
  // Prefix help ka menu bhi isi file se guzarta hai.
  executePrefix(context) { return handlersByName.get("help").executePrefix(context); },
};
