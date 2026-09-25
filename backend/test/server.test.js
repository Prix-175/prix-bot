/* server.test: existing behavior ko check karne wale tests. Production bot is file ko nahi chalata. */
import test from "node:test";
import assert from "node:assert/strict";
import { buildServer } from "../src/server.js";
import { DEFAULT_COMMERCIAL_CATALOG } from "../../shared/src/commercial-catalog.js";
const config = {
  OWNER_USER_ID: "222222222222222222",
  LOG_LEVEL: "silent",
  DASHBOARD_API_KEY: "a".repeat(32)
};
const settings = {
  guildId: "123456789012345678",
  version: 1,
  prefix: "!",
  locale: "en-IN",
  timezone: "Asia/Kolkata",
  plan: "FREE",
  accentColor: "#ff496f",
  embedFooter: "Prix",
  modules: {
    moderation: true,
    roles: true,
    tickets: true
  },
  moderation: {
    logChannelId: "",
    dmOnAction: true,
    requireReason: true,
    protectedRoleIds: [],
    confirmHighImpactActions: true
  },
  roles: {
    managerRoleIds: [],
    maxSelfRoles: 5,
    removeOnUnreact: true,
    preventManagedRoleChanges: true
  },
  tickets: {
    panelName: "Support",
    categoryId: "",
    supportRoleIds: [],
    maxOpenPerUser: 1,
    claimRequired: true,
    transcriptEnabled: true,
    autoCloseHours: 72,
    welcomeTitle: "Help",
    welcomeMessage: "Tell us what happened.",
    bannerUrl: ""
  },
  updatedAt: new Date(0).toISOString()
};
async function testApp() {
  return buildServer({
    config,
    database: {
      health: async () => ({
        ok: true,
        latencyMs: 1
      })
    },
    repository: {
      getOrCreate: async () => settings,
      update: async (_id, input) => ({
        ...input,
        version: input.version + 1
      })
    },
    commercialRepository: {
      getOrCreate: async () => structuredClone(DEFAULT_COMMERCIAL_CATALOG),
      update: async input => ({
        ...input,
        version: input.version + 1
      })
    },
    publisher: {
      connected: true,
      publish: async () => {},
      publishCatalog: async () => {}
    }
  });
}
test("health is public", async () => {
  const app = await testApp();
  const response = await app.inject({
    method: "GET",
    url: "/health"
  });
  assert.equal(response.statusCode, 200);
  await app.close();
});
test("guild settings require service authentication", async () => {
  const app = await testApp();
  const response = await app.inject({
    method: "GET",
    url: "/v1/guilds/123456789012345678/settings"
  });
  assert.equal(response.statusCode, 401);
  await app.close();
});
test("authenticated settings request succeeds", async () => {
  const app = await testApp();
  const response = await app.inject({
    method: "GET",
    url: "/v1/guilds/123456789012345678/settings",
    headers: {
      authorization: `Bearer ${"a".repeat(32)}`
    }
  });
  assert.equal(response.statusCode, 200);
  assert.equal(response.json().prefix, "!");
  await app.close();
});
test("owner command catalog is service-authenticated and complete", async () => {
  const app = await testApp();
  const response = await app.inject({
    method: "GET",
    url: "/v1/owner/commands",
    headers: {
      "x-prix-actor-id": config.OWNER_USER_ID,
      authorization: `Bearer ${"a".repeat(32)}`
    }
  });
  assert.equal(response.statusCode, 200);
  assert.equal(response.json().commands.length, 618);
  await app.close();
});
