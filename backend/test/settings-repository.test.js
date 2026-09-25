/* settings repository.test: existing behavior ko check karne wale tests. Production bot is file ko nahi chalata. */
import test from "node:test";
import assert from "node:assert/strict";
import { DEFAULT_GUILD_SETTINGS } from "../../shared/src/settings.js";
import { createSettingsRepository } from "../src/repositories/settings.js";
test("dashboard settings update cannot grant itself a paid plan", async () => {
  const guildId = "123456789012345678";
  let storedSettings;
  const client = {
    async query(sql, params = []) {
      if (sql === "BEGIN" || sql === "COMMIT" || sql === "ROLLBACK") return {};
      if (sql.includes("SELECT version, settings")) {
        return {
          rowCount: 1,
          rows: [{
            version: 1,
            settings: {
              ...DEFAULT_GUILD_SETTINGS,
              plan: "FREE"
            }
          }]
        };
      }
      if (sql.includes("UPDATE guild_settings")) {
        storedSettings = JSON.parse(params[1]);
        return {
          rows: [{
            guild_id: guildId,
            version: 2,
            settings: storedSettings,
            updated_at: new Date(0)
          }]
        };
      }
      if (sql.includes("INSERT INTO audit_events")) return {
        rowCount: 1
      };
      throw new Error(`Unexpected query: ${sql}`);
    },
    release() {}
  };
  const repository = createSettingsRepository({
    query: async (sql) => sql.includes('SELECT') ? {rows:[{guild_id:guildId,version:2,settings:storedSettings,updated_at:new Date(0)}]} : {rowCount:1},
    connect: async () => client
  });
  const result = await repository.update(guildId, {
    guildId,
    version: 1,
    ...structuredClone(DEFAULT_GUILD_SETTINGS),
    plan: "PRIME",
    updatedAt: new Date(0).toISOString()
  }, "dashboard-service", "00000000-0000-4000-8000-000000000000");
  assert.equal(storedSettings.plan, "FREE");
  assert.equal(result.plan, "FREE");
});
