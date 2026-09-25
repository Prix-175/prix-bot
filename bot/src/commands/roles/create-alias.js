/**
 * /create role ka standalone shortcut.
 * Actual kaam: bot/src/handlers/management/create.js
 * Yeh bhi isi category ke index se load hota hai.
 */
import { handlersByName } from "../../handlers/groups.js";
export const command = {
  id: "roles.create", root: "create", subcommand: "role",
  handlerFile: "bot/src/handlers/management/create.js",
  execute(context) { return handlersByName.get("create").execute(context); },
};
