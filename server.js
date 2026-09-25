/* Ek command se Docker services aur dashboard start karta hai. Ctrl+C par sab stop hota hai. */
import { existsSync } from "node:fs";
import { spawn, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { loadProjectEnvironment, localApiUrl, checkApiConnection } from "./scripts/startup-checks.js";
const root = dirname(fileURLToPath(import.meta.url));
const windows = process.platform === "win32";
const docker = windows ? "docker.exe" : "docker";
const dashboardRoot = join(root, "dashboard");
let dashboard;
let cleaning = false;
let containersStarted = false;
function loadEnvironment() {
  const file = join(root, ".env");
  if (!existsSync(file)) throw new Error(".env is missing. Run: copy .env.example .env");
  loadProjectEnvironment(file);
  process.env.PRIX_API_URL = localApiUrl();
}
function validate() {
  const missing = [];
  if ((process.env.BOT_TOKEN ?? "").length < 20) missing.push("BOT_TOKEN");
  if (!/^\d{17,20}$/.test(process.env.CLIENT_ID ?? "")) missing.push("CLIENT_ID");
  if (!/^\d{17,20}$/.test(process.env.TEST_GUILD_ID ?? "") || process.env.TEST_GUILD_ID === "123456789012345678") missing.push("TEST_GUILD_ID (your real test server ID)");
  if ((process.env.DASHBOARD_API_KEY ?? "").length < 32 || process.env.DASHBOARD_API_KEY?.startsWith("replace-with-")) missing.push("DASHBOARD_API_KEY");
  if (process.env.PRIX_DASHBOARD_API_KEY !== process.env.DASHBOARD_API_KEY) missing.push("PRIX_DASHBOARD_API_KEY (must equal DASHBOARD_API_KEY)");
  if (!process.env.DISCORD_CLIENT_SECRET) missing.push("DISCORD_CLIENT_SECRET (OAuth2 Client Secret)");
  if (!/^\d{17,20}$/.test(process.env.OWNER_USER_ID ?? "")) missing.push("OWNER_USER_ID (your Discord user ID)");
  try {
    const callback = new URL(process.env.DISCORD_REDIRECT_URI);
    if (callback.pathname !== "/api/auth/callback" || !["http:", "https:"].includes(callback.protocol)) throw new Error();
  } catch {
    missing.push("DISCORD_REDIRECT_URI (http://localhost:5173/api/auth/callback)");
  }
  if ((process.env.OWNER_SESSION_SECRET ?? "").length < 32 || process.env.OWNER_SESSION_SECRET?.startsWith("replace-with-")) missing.push("OWNER_SESSION_SECRET");
  if (!process.env.POSTGRES_PASSWORD || process.env.POSTGRES_PASSWORD === "change-this-local-password") missing.push("POSTGRES_PASSWORD");
  if (missing.length) throw new Error(`Complete these .env values first:\n- ${missing.join("\n- ")}`);
}
function run(args, label) {
  console.log(`\n[Prix] ${label}`);
  const result = spawnSync(docker, args, {
    cwd: root,
    stdio: "inherit",
    env: process.env
  });
  if (result.error?.code === "ENOENT") throw new Error("Docker Desktop/CLI was not found. Install Docker Desktop and wait until it says Engine running.");
  if (result.status !== 0) throw new Error(`${label} failed (exit ${result.status ?? "unknown"}).`);
}
async function cleanup(exitCode = 0) {
  if (cleaning) return;
  cleaning = true;
  console.log("\n[Prix] Stopping dashboard and containers safely…");
  if (dashboard && !dashboard.killed) dashboard.kill(windows ? undefined : "SIGTERM");
  const result = containersStarted ? spawnSync(docker, ["compose", "stop", "worker", "api", "bot", "postgres", "redis"], {
    cwd: root,
    stdio: "inherit",
    env: process.env
  }) : null;
  console.log(result && result.status !== 0 ? "[Prix] Could not confirm container shutdown. Check Docker Desktop. No volumes were deleted." : "[Prix] Stopped. PostgreSQL and Redis volumes were preserved.");
  process.exit(exitCode);
}
process.once("SIGINT", () => void cleanup(0));
process.once("SIGTERM", () => void cleanup(0));
try {
  loadEnvironment();
  validate();
  if (!existsSync(join(root, "node_modules/vite/bin/vite.js"))) throw new Error("Dashboard dependencies are missing. Run npm install in this folder, then node server.js.");
  const check = spawnSync(docker, ["info"], {
    cwd: root,
    stdio: "ignore",
    env: process.env
  });
  if (check.status !== 0) throw new Error("Docker Desktop is not running. Open it and wait for Engine running, then retry.");
  containersStarted = true;
  run(["compose", "up", "-d", "--wait", "postgres", "redis"], "Starting PostgreSQL and Redis");
  run(["compose", "run", "--rm", "migrate"], "Applying safe database migrations");
  run(["compose", "up", "-d", "--build", "--wait", "--wait-timeout", "90", "api", "bot", "worker"], "Starting API, Discord bot and background worker");
  console.log("\n[Prix] Checking API database health and dashboard credentials…");
  await checkApiConnection();
  console.log("[Prix] API connection and credentials verified.");
  run(["compose", "exec", "-T", "bot", "npm", "--prefix", "bot", "run", "deploy"], "Deploying slash commands");
  console.log("\n[Prix] Bot + API containers started. Starting dashboard…");
  console.log("[Prix] Dashboard: http://localhost:5173");
  console.log("[Prix] Private owner page: http://localhost:5173/owner");
  console.log("[Prix] Dashboard runtime: Node.js (local mode)");
  console.log("[Prix] Press Ctrl+C once here to stop everything safely.\n");
  // Launch Vite with Node directly: no npm.cmd shell shim and no Windows EINVAL.
  // Bind the local development dashboard to loopback. Discord authorization
  // controls server access; only Plan Maker is restricted to the Prix owner.
  dashboard = spawn(process.execPath, [join(root, "node_modules/vite/bin/vite.js"), "--host", "127.0.0.1", "--port", "5173", "--strictPort"], {
    cwd: dashboardRoot,
    stdio: "inherit",
    env: process.env
  });
  dashboard.once("exit", code => void cleanup(code ?? 0));
  dashboard.once("error", error => {
    console.error(`[Prix] Dashboard failed: ${error.message}`);
    void cleanup(1);
  });
} catch (error) {
  console.error(`\n[Prix] START FAILED\n${error.message}\n`);
  void cleanup(1);
}
