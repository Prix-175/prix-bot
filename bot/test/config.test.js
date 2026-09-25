/* config.test: existing behavior ko check karne wale tests. Production bot is file ko nahi chalata. */
import test from "node:test";
import assert from "node:assert/strict";
import { loadConfig } from "../src/config/environment.js";
test("blank optional bot values are treated as disabled", () => {
  const config = loadConfig({
    BOT_TOKEN: "x".repeat(24),
    CLIENT_ID: "123456789012345678",
    TEST_GUILD_ID: "",
    DATABASE_URL: "postgresql://localhost/prix",
    REDIS_URL: ""
  });
  assert.equal(config.TEST_GUILD_ID, undefined);
  assert.equal(config.REDIS_URL, undefined);
});
