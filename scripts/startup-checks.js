/* startup checks: project chalane ya check karne ka helper script. */
import { readFileSync } from "node:fs";
import { parseEnv } from "node:util";
export function loadProjectEnvironment(file, target = process.env) {
  // The copied project .env must win over stale variables in an old CMD window.
  Object.assign(target, parseEnv(readFileSync(file, "utf8")));
  return target;
}
export function localApiUrl(env = process.env) {
  const port = Number(env.API_PORT || 3100);
  if (!Number.isInteger(port) || port < 1 || port > 65535) throw new Error("API_PORT must be a valid port number (normally 3100).");
  let url;
  try {
    url = new URL(env.PRIX_API_URL || `http://127.0.0.1:${port}`);
  } catch {
    throw new Error("PRIX_API_URL must look like http://127.0.0.1:3100 (the API, not the dashboard).");
  }
  if (!["http:", "https:"].includes(url.protocol) || url.username || url.password || url.pathname !== "/" || url.search || url.hash) throw new Error("PRIX_API_URL must contain only the API origin, without credentials or a path.");
  if (["localhost", "[::1]"].includes(url.hostname)) url.hostname = "127.0.0.1";
  if (url.hostname === "127.0.0.1" && Number(url.port || (url.protocol === "https:" ? 443 : 80)) !== port) throw new Error("PRIX_API_URL port must match API_PORT. Usually both use 3100; 5173 is the dashboard.");
  return url.origin;
}
export async function checkApiConnection(env = process.env, {
  fetcher = fetch,
  attempts = 12,
  delayMs = 500
} = {}) {
  const base = localApiUrl(env);
  let failure = "Prix API is not reachable. Check Docker Desktop and PRIX_API_URL.";
  for (let attempt = 0; attempt < attempts; attempt++) {
    try {
      const health = await fetcher(`${base}/health`, {
        redirect: "error",
        signal: AbortSignal.timeout(3000)
      });
      const status = await health.json();
      if (!health.ok || status.status !== "ok" || status.database?.ok !== true) {
        failure = "Prix API is reachable but its database is not ready. Check the API container logs for the database error. Do not delete database volumes.";
      } else {
        const auth = await fetcher(`${base}/v1/owner/commands`, {
          headers: {
            authorization: `Bearer ${env.PRIX_DASHBOARD_API_KEY}`,
            ...(env.OWNER_USER_ID ? {
              "x-prix-actor-id": env.OWNER_USER_ID
            } : {})
          },
          redirect: "error",
          signal: AbortSignal.timeout(3000)
        });
        await auth.body?.cancel();
        if (auth.status === 401 || auth.status === 403) throw Object.assign(new Error("Prix API rejected the dashboard key. DASHBOARD_API_KEY and PRIX_DASHBOARD_API_KEY must match in this folder's .env. Restart Prix after saving."), {
          terminal: true
        });
        if (auth.ok) return {
          ok: true,
          base
        };
        failure = "The API health check passed but its protected routes are not ready. Check API container logs.";
      }
    } catch (error) {
      if (error.terminal) throw error;
    }
    if (attempt + 1 < attempts) await new Promise(resolve => setTimeout(resolve, delayMs));
  }
  throw new Error(failure);
}
