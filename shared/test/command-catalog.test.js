/* command catalog.test: existing behavior ko check karne wale tests. Production bot is file ko nahi chalata. */
import test from "node:test";
import assert from "node:assert/strict";
import { COMMAND_CATALOG, COMMAND_CATEGORIES } from "../src/command-catalog.js";
test("catalog has 24 categories with 618 unique command actions", () => {
  assert.equal(COMMAND_CATEGORIES.length, 24);
  // Day22 mein ticket setup aur security actions bhi shamil hain.
  assert.equal(COMMAND_CATALOG.length, 618);
  assert.equal(new Set(COMMAND_CATALOG.map(command => command.id)).size, 618);
  for (const category of COMMAND_CATEGORIES) assert.ok(COMMAND_CATALOG.filter(command => command.category === category.id).length >= 15);
});
test("fun catalog explicitly keeps random utilities no-stakes", () => {
  const text = COMMAND_CATALOG.filter(command => command.category === "fun" || command.id === "utility.roll").map(command => `${command.summary} ${command.usage}`).join(" ");
  assert.match(text, /without wagers|no-stakes/i);
});
