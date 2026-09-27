// File organization ne public commands ya saved defaults badle to ye test batata hai.
import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { readFile, readdir, access } from "node:fs/promises";
import { COMMAND_CATALOG, COMMAND_CATEGORIES } from "../shared/src/command-catalog.js";
import { COMMAND_OPTIONS } from "../shared/src/command-options.js";
import { DEFAULT_GUILD_SETTINGS } from "../shared/src/settings.js";
import { DEFAULT_COMMERCIAL_CATALOG } from "../shared/src/commercial-catalog.js";
import { createRegistry, commandsByRoute } from "../bot/src/registry.js";
import { commandEntries } from "../bot/src/commands/index.js";
import { handlersByName } from "../bot/src/handlers/groups.js";

const stable = value => value && typeof value === "object"
  ? Array.isArray(value) ? value.map(stable) : Object.fromEntries(Object.keys(value).sort().map(key => [key, stable(value[key])]))
  : value;
const hash = value => createHash("sha256").update(JSON.stringify(stable(value))).digest("hex");

test("Existing Day22 command layout remains unchanged after adding chatpack", async () => {
  const saved = JSON.parse(await readFile(new URL("./fixtures/day22-contract-hashes.json", import.meta.url)));
  const registry = createRegistry();
  const slash = registry.json();
  assert.equal(slash.find(c => c.name === "server").description, "Show server name, logo, banner, channels, roles and members.");
  // Day14 only changes this public description; compare the rest to the original contract.
  slash.find(c => c.name === "server").description = "Show current Prix configuration for this server.";
  slash.find(c=>c.name==="moderation").options = slash.find(c=>c.name==="moderation").options.filter(o=>o.name!=="chatpack");
  const withoutChatpack = value => Array.isArray(value) ? value.filter(v=>v!=="moderation.chatpack" && v?.id!=="moderation.chatpack").map(withoutChatpack) : value && typeof value === "object" ? Object.fromEntries(Object.entries(value).filter(([k])=>k!=="moderation.chatpack").map(([k,v])=>[k,withoutChatpack(v)])) : value;
  const values = {
    commands: COMMAND_CATALOG, categories: COMMAND_CATEGORIES, options: COMMAND_OPTIONS,
    slash, settings: DEFAULT_GUILD_SETTINGS, commercial: DEFAULT_COMMERCIAL_CATALOG,
    groups: registry.list().map(command => ({ name: command.data.name, moduleKey: command.moduleKey, cooldownMs: command.cooldownMs,
      hasPrefix: typeof command.executePrefix === "function", hasAutocomplete: typeof command.autocomplete === "function" })),
  };
  for (const [name, value] of Object.entries(values)) assert.equal(hash(withoutChatpack(value)), saved[name], `${name} changed during organization`);
});

test("All 24 category folders and every catalog entry are loaded by the live registry", async () => {
  const directory = new URL("../bot/src/commands/", import.meta.url);
  const folders = (await readdir(directory, { withFileTypes: true })).filter(entry => entry.isDirectory()).map(entry => entry.name).sort();
  assert.deepEqual(folders, COMMAND_CATEGORIES.map(category => category.id).sort());
  assert.equal(commandEntries.length, 624);
  for (const definition of COMMAND_CATALOG) {
    const file = new URL(`${definition.category}/${definition.id.split(".")[1]}.js`, directory);
    const { command } = await import(file.href);
    assert.equal(command.definition, definition);
    assert.equal(commandsByRoute.get(`${definition.command}:${definition.subcommand}`), command);
    await access(new URL(`../${command.handlerFile}`, import.meta.url));
  }
});

test("Every route reaches its command file and the same handler with the original context", async () => {
  const registry = createRegistry();
  for (const entry of commandEntries) {
    const group = registry.get(entry.root);
    const handler = handlersByName.get(entry.root);
    const original = handler.execute;
    const run = entry.execute;
    const context = { interaction: { commandName: entry.root, options: { getSubcommand: () => entry.subcommand } } };
    let entryCalls = 0, handlerCalls = 0;
    try {
      entry.execute = actual => { entryCalls++; assert.equal(actual, context); return run(actual); };
      handler.execute = actual => { handlerCalls++; assert.equal(actual, context); return "same-result"; };
      assert.equal(await group.execute(context), "same-result");
      assert.equal(entryCalls, 1, `${entry.root} did not use its command file`);
      assert.equal(handlerCalls, 1, `${entry.root} did not reach its handler`);
    } finally { entry.execute = run; handler.execute = original; }
  }
  const help = commandsByRoute.get("help:");
  const original = help.executePrefix;
  try {
    const context = { message: "prefix help test" };
    help.executePrefix = actual => { assert.equal(actual, context); return "help-menu"; };
    assert.equal(registry.get("help").executePrefix(context), "help-menu");
  } finally { help.executePrefix = original; }
});
