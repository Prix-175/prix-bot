/* check connection: project chalane ya check karne ka helper script. */
import { fileURLToPath } from "node:url";
import { loadProjectEnvironment, checkApiConnection } from "./startup-checks.js";
try {
  const env = loadProjectEnvironment(fileURLToPath(new URL("../.env", import.meta.url)));
  if (env.DASHBOARD_API_KEY !== env.PRIX_DASHBOARD_API_KEY) throw new Error("DASHBOARD_API_KEY and PRIX_DASHBOARD_API_KEY do not match in this folder's .env.");
  const result = await checkApiConnection(env, {
    attempts: 1
  });
  console.log(`[Prix] API and database are reachable at ${result.base}. Dashboard credentials accepted.`);
  console.log("[Prix] Dashboard login: http://localhost:5173 — sign in with Discord again if the session expired.");
} catch (error) {
  console.error(`[Prix] Connection check failed: ${error.message}`);
  process.exitCode = 1;
}
