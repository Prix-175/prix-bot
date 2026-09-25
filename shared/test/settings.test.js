/* settings.test: existing behavior ko check karne wale tests. Production bot is file ko nahi chalata. */
import test from "node:test";
import assert from "node:assert/strict";
import { mergeGuildSettings } from "../src/settings.js";
import { CooldownManager } from "../src/cooldowns.js";
test("stored guild settings merge without losing nested defaults", () => {
  const result = mergeGuildSettings({
    prefix: "?",
    tickets: {
      panelName: "Help"
    }
  });
  assert.equal(result.prefix, "?");
  assert.equal(result.tickets.panelName, "Help");
  assert.equal(result.tickets.transcriptEnabled, true);
});
test("cooldown is isolated by key", () => {
  const cooldowns = new CooldownManager();
  assert.equal(cooldowns.consume("guild:user:ping", 5_000, 100).allowed, true);
  assert.equal(cooldowns.consume("guild:user:ping", 5_000, 200).allowed, false);
  assert.equal(cooldowns.consume("guild:other:ping", 5_000, 200).allowed, true);
});
