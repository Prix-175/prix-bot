import {FREE_ACCESS_MODE} from "../../shared/src/access-mode.js";
/* command settings.test: existing behavior ko check karne wale tests. Production bot is file ko nahi chalata. */
import test from "node:test";
import assert from "node:assert/strict";
import { guildSettingsSchema } from "../src/schemas/settings.js";
import { mergeGuildSettings } from "../../shared/src/settings.js";
import { buildServer } from "../src/server.js";
import { DEFAULT_COMMERCIAL_CATALOG } from "../../shared/src/commercial-catalog.js";
const input = () => ({
  ...mergeGuildSettings(),
  guildId: "222222222222222222",
  version: 1
});
test("legacy settings gain command defaults without changing the prefix", () => {
  const value = input();
  value.prefix = "p!";
  delete value.commands;
  assert.deepEqual(guildSettingsSchema.parse(value).commands, {});
  assert.equal(guildSettingsSchema.parse(value).prefix, "p!");
});
test("command config validates aliases, ranges, IDs and appearance", () => {
  const value = input();
  value.commands = {
    "roles.create": {
      enabled: false,
      cooldownSeconds: 10,
      aliases: ["vip-create"],
      embedColor: "#7955ef",
      embedTitle: "Role created",
      embedFooter: "Prix",
      allowedRoleIds: [],
      allowedChannelIds: []
    }
  };
  assert.equal(guildSettingsSchema.safeParse(value).success, true);
  for (const patch of [{
    cooldownSeconds: 0
  }, {
    cooldownSeconds: NaN
  }, {
    aliases: ["ping"]
  }, {
    embedColor: "purple"
  }, {
    allowedRoleIds: ["invalid"]
  }]) assert.equal(guildSettingsSchema.safeParse({
    ...value,
    commands: {
      "roles.create": patch
    }
  }).success, false);
  assert.equal(guildSettingsSchema.safeParse({
    ...value,
    commands: {
      "madeup.command": {
        enabled: true
      }
    }
  }).success, false);
  value.commands["roles.delete"] = {
    aliases: ["vip-create"]
  };
  assert.equal(guildSettingsSchema.safeParse(value).success, false);
});
test("authenticated API persists command switches and rejects tier word-limit bypass", async () => {
  let persisted;
  const original = input();
  const app = await buildServer({
    config: {
      LOG_LEVEL: "silent",
      DASHBOARD_API_KEY: "a".repeat(32)
    },
    database: {
      health: async () => ({
        ok: true
      })
    },
    repository: {
      getOrCreate: async () => original,
      update: async (_id, data) => {
        persisted = data;
        return {
          ...data,
          version: 2
        };
      }
    },
    commercialRepository: {
      getOrCreate: async () => structuredClone(DEFAULT_COMMERCIAL_CATALOG)
    },
    publisher: {
      publish: async () => {},
      connected: true
    }
  });
  const payload = {
    ...original,
    commands: {
      "roles.create": {
        enabled: false,
        cooldownSeconds: 9,
        aliases: ["vip-create"]
      }
    }
  };
  const response = await app.inject({
    method: "PUT",
    url: "/v1/guilds/222222222222222222/settings",
    headers: {
      authorization: `Bearer ${"a".repeat(32)}`
    },
    payload
  });
  assert.equal(response.statusCode, 200);
  assert.deepEqual(persisted.commands, payload.commands);
  const invalid = await app.inject({
    method: "PUT",
    url: "/v1/guilds/222222222222222222/settings",
    headers: {
      authorization: `Bearer ${"a".repeat(32)}`
    },
    payload: {
      ...original,
      automod: {
        ...original.automod,
        blockedWords: Array.from({
          length: FREE_ACCESS_MODE ? 10001 : 51
        }, (_, i) => `word${i}`)
      }
    }
  });
  assert.equal(invalid.statusCode, 400);
  assert.equal(invalid.json().code, FREE_ACCESS_MODE ? "INVALID_SETTINGS" : "PLAN_LIMIT");
  await app.close();
});
