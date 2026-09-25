// Launcher ko fake Docker aur fake dashboard ke saath chalate hain.
// Isse moved folders, root .env aur cleanup check hote hain; real services touch nahi hoti.
import test from "node:test";
import assert from "node:assert/strict";
import { mkdtemp, mkdir, copyFile, writeFile, readFile, rm } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { spawn } from "node:child_process";

test("one root node server.js launches dashboard from its folder and preserves the Docker service names", async () => {
  const root = await mkdtemp(join(tmpdir(), "prix day13 launcher "));
  try {
    for (const folder of ["scripts", "dashboard", "node_modules/vite/bin"]) await mkdir(join(root, folder), { recursive: true });
    await copyFile(new URL("../server.js", import.meta.url), join(root, "server.js"));
    await copyFile(new URL("../scripts/startup-checks.js", import.meta.url), join(root, "scripts/startup-checks.js"));
    await writeFile(join(root, "package.json"), '{"type":"module"}');
    const env = {
      BOT_TOKEN: "test-placeholder-token-never-used", CLIENT_ID: "111111111111111111", TEST_GUILD_ID: "222222222222222222",
      DASHBOARD_API_KEY: "x".repeat(40), PRIX_DASHBOARD_API_KEY: "x".repeat(40), DISCORD_CLIENT_SECRET: "local-test-only",
      OWNER_USER_ID: "333333333333333333", OWNER_SESSION_SECRET: "s".repeat(40),
      DISCORD_REDIRECT_URI: "http://localhost:5173/api/auth/callback", POSTGRES_PASSWORD: "test-only-unused-password",
      API_PORT: "3100", PRIX_API_URL: "http://127.0.0.1:3100", PRIX_LAUNCH_TEST_MARKER: "root-env-loaded",
    };
    await writeFile(join(root, ".env"), Object.entries(env).map(([key, value]) => `${key}=${value}`).join("\n"));
    await writeFile(join(root, "node_modules/vite/bin/vite.js"), `
      const fs = require('node:fs');
      fs.appendFileSync(process.env.PRIX_LAUNCH_TRACE, JSON.stringify({kind:'dashboard',cwd:process.cwd(),marker:process.env.PRIX_LAUNCH_TEST_MARKER,args:process.argv.slice(2)})+'\\n');
    `);
    await writeFile(join(root, "mock-tools.mjs"), `
      import cp from 'node:child_process';
      import {syncBuiltinESMExports} from 'node:module';
      import {appendFileSync} from 'node:fs';
      const original = cp.spawnSync;
      cp.spawnSync = (name,args,options) => {
        if (!['docker','docker.exe'].includes(name)) return original(name,args,options);
        appendFileSync(process.env.PRIX_LAUNCH_TRACE,JSON.stringify({kind:'docker',cwd:options.cwd,args})+'\\n');
        return {status:0};
      };
      syncBuiltinESMExports();
      globalThis.fetch = async url => {
        if(String(url).endsWith('/health')) return Response.json({status:'ok',database:{ok:true}});
        if(String(url).endsWith('/v1/owner/commands')) return Response.json({commands:[]});
        throw new Error('Unexpected network call in launcher test');
      };
    `);
    const trace = join(root, "trace.jsonl");
    const result = await new Promise((resolve, reject) => {
      const child = spawn(process.execPath, ["--import", join(root, "mock-tools.mjs"), join(root, "server.js")], {
        cwd: tmpdir(), env: { ...process.env, PRIX_LAUNCH_TRACE: trace }, stdio: ["ignore", "pipe", "pipe"],
      });
      let output = "";
      const timeout = setTimeout(() => { child.kill(); reject(new Error("Launcher test timed out")); }, 15000);
      child.stdout.on("data", chunk => output += chunk);
      child.stderr.on("data", chunk => output += chunk);
      child.once("error", error => { clearTimeout(timeout); reject(error); });
      child.once("exit", code => { clearTimeout(timeout); resolve({ code, output }); });
    });
    assert.equal(result.code, 0, result.output);
    const events = (await readFile(trace, "utf8")).trim().split("\n").map(line => JSON.parse(line));
    const dashboard = events.find(event => event.kind === "dashboard");
    assert.equal(dashboard.cwd, join(root, "dashboard"));
    assert.equal(dashboard.marker, "root-env-loaded");
    assert.deepEqual(dashboard.args, ["--host", "127.0.0.1", "--port", "5173", "--strictPort"]);
    const docker = events.filter(event => event.kind === "docker");
    assert.ok(docker.every(event => event.cwd === root));
    assert.ok(docker.some(event => JSON.stringify(event.args) === JSON.stringify(["compose", "exec", "-T", "bot", "npm", "--prefix", "bot", "run", "deploy"])));
    assert.deepEqual(docker.at(-1).args, ["compose", "stop", "worker", "api", "bot", "postgres", "redis"]);
    assert.ok(docker.every(event => !event.args.includes("down") && !event.args.includes("--volumes")));
  } finally { await rm(root, { recursive: true, force: true }); }
});
