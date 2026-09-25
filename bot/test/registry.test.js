/* registry.test: existing behavior ko check karne wale tests. Production bot is file ko nahi chalata. */
import test from "node:test";
import assert from "node:assert/strict";
import { CommandRegistry } from "../src/handlers/routing/command-registry.js";
import { createRegistry } from "../src/registry.js";
import { COMMAND_CATALOG } from "../../shared/src/command-catalog.js";
test("registry rejects duplicate commands", () => {
  const command = {
    data: {
      name: "ping",
      toJSON: () => ({
        name: "ping"
      })
    },
    execute() {}
  };
  const registry = new CommandRegistry().register(command);
  assert.throws(() => registry.register(command), /Duplicate command/);
});
test("registry exposes 618 subcommands through 40 compact groups plus setup", () => {
  const json = createRegistry().json();
  assert.equal(json.length, 45);
  assert.equal(json.find(command => command.name === "create").options[0].name, "role");
  const groups = json.filter(command => command.name !== "create" && command.options?.[0]?.type === 1);
  assert.deepEqual(groups.map(command => command.name), ["security", "utility", "info", "moderation", "roles", "ticket", "automod", "fun", "notes", "reminders", "polls", "suggestions", "tags", "welcome", "levels", "logging", "management", "embeds", "economy", "events", "productivity", "profiles", "knowledge", "analytics", "afk", "custom", "backup", "rolemenu", "announcement", "ticketpanel", "tools", "react", "play", "market", "expedition", "modtools", "shield", "social", "arcade", "extra"]);
  assert.ok(groups.every(command => command.options.length >= 1 && command.options.length <= 25));
  assert.equal(groups.reduce((sum, command) => sum + command.options.length, 0), COMMAND_CATALOG.length);
  assert.ok(json.every(command => Buffer.byteLength(JSON.stringify(command)) < 8_000));
});
