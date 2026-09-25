/* config.test: existing behavior ko check karne wale tests. Production bot is file ko nahi chalata. */
import test from "node:test";
import assert from "node:assert/strict";
import { loadConfig } from "../src/config/environment.js";
test("blank optional Redis URL disables Redis", () => {
  const config = loadConfig({
    DATABASE_URL: "postgresql://localhost/prix",
    REDIS_URL: "",
    DASHBOARD_API_KEY: "x".repeat(32)
  });
  assert.equal(config.REDIS_URL, undefined);
});
