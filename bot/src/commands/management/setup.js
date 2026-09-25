/**
 * /setup ka standalone shortcut.
 * Actual kaam: bot/src/handlers/management/beta-notice.js
 * Yeh bhi isi category ke index se load hota hai.
 */
import { handlersByName } from "../../handlers/groups.js";
export const command = {
  id: "setup", root: "setup", subcommand: null,
  handlerFile: "bot/src/handlers/management/beta-notice.js",
  execute(context) { return handlersByName.get("setup").execute(context); },
};
