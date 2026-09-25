/* dashboard: project chalane ya check karne ka helper script. */
// Root se dashboard ka dev/build command chalata hai. .env root me hi rehti hai.
import { existsSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { spawn } from "node:child_process";
import { loadProjectEnvironment } from "./startup-checks.js";
const root = fileURLToPath(new URL("..", import.meta.url));
const dashboard = join(root, "dashboard");
const require = createRequire(join(dashboard, "package.json"));
const mode = process.argv[2] ?? "dev";
if (!["dev", "build", "start"].includes(mode)) throw new Error("Use dev, build or start.");
if (existsSync(join(root, ".env"))) loadProjectEnvironment(join(root, ".env"));

// npm.cmd ko spawn nahi karte; Windows me bhi seedha Node se CLI chalta hai.
const name = mode === "dev" ? "vite" : "vinext";
const packagePath = require.resolve.paths(name)
  .map(directory => join(directory, name, "package.json"))
  .find(candidate => existsSync(candidate));
if (!packagePath) throw new Error("Dashboard dependencies are missing. Run npm install in the project root.");
const info = JSON.parse(readFileSync(packagePath, "utf8"));
const executable = typeof info.bin === "string" ? info.bin : info.bin[name];
const args = mode === "dev" ? [] : [mode];
const child = spawn(process.execPath, [resolve(dirname(packagePath), executable), ...args, ...process.argv.slice(3)], {
  cwd: dashboard,
  env: process.env,
  stdio: "inherit"
});
child.once("error", error => {
  console.error(`[Prix] Dashboard: ${error.message}`);
  process.exitCode = 1;
});
child.once("exit", (code, signal) => {
  process.exitCode = code ?? (signal ? 1 : 0);
});
for (const signal of ["SIGINT", "SIGTERM"]) process.once(signal, () => child.kill(signal));
