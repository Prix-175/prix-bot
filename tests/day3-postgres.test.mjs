import {FREE_ACCESS_MODE} from "../shared/src/access-mode.js";
/* day3 postgres.test: existing behavior ko check karne wale tests. Production bot is file ko nahi chalata. */
import test from "node:test";
import assert from "node:assert/strict";
import { PGlite } from "@electric-sql/pglite";
import { readFile, readdir } from "node:fs/promises";
import { randomUUID } from "node:crypto";
import { EventEmitter } from "node:events";
import { PermissionsBitField, PermissionFlagsBits } from "discord.js";
import { COMMUNITY_OPTIONS } from "../shared/src/catalog/community.js";
import { DEFAULT_GUILD_SETTINGS, mergeGuildSettings } from "../shared/src/settings.js";
import { DEFAULT_COMMERCIAL_CATALOG } from "../shared/src/commercial-catalog.js";
import { communityCommands } from "../bot/src/handlers/shared/community-commands.js";
import { createRecord, withRecords } from "../bot/src/services/records.js";
import { startCommunityWorkers } from "../bot/src/services/workers/community.js";
import { createSettingsRepository } from "../backend/src/repositories/settings.js";
import { createCommercialRepository } from "../backend/src/repositories/commercial.js";
import { buildServer } from "../backend/src/server.js";
import { effectiveOverrides, policyFor } from "../shared/src/command-policy.js";
import { applyMessageTemplate } from "../shared/src/message-template.js";
import { rolePermissions } from "../bot/src/utils/role-permissions.js";
test("Day3 PostgreSQL integration: all 121 handlers, privacy, migrations, workers and no-charge checkout", async t => {
  const db = new PGlite();
  const pool = {
    async query(sql, args) {
      const r = await db.query(sql, args);
      return {
        ...r,
        rowCount: r.rows.length || r.affectedRows || 0
      };
    },
    async connect() {
      return {
        ...pool,
        release() {}
      };
    }
  };
  await db.waitReady;
  const migrations = (await readdir(new URL("../database/migrations/", import.meta.url))).sort();
  for (const name of migrations) await db.exec(await readFile(new URL("../database/migrations/" + name, import.meta.url), "utf8"));
  const guildId = "222222222222222222",
    owner = "333333333333333333",
    other = "444444444444444444";
  const channel = {
    id: "555555555555555555",
    guildId,
    isTextBased: () => true,
    permissionsFor: () => ({
      has: () => true
    }),
    send: async () => ({
      id: "666666666666666666"
    })
  };
  const role = {
    id: "777777777777777777",
    name: "Member",
    managed: false,
    editable: true,
    permissions: new PermissionsBitField(0n)
  };
  const all = new PermissionsBitField(PermissionFlagsBits.Administrator);
  const guild = {
    id: guildId,
    name: "Test server",
    ownerId: owner,
    members: {
      me: {
        permissions: all,
        roles: {
          highest: {
            comparePositionTo: () => 10
          }
        }
      }
    },
    roles: {
      fetch: async () => role
    },
    channels: {
      fetch: async () => channel
    }
  };
  const member = {
    id: owner,
    user: {
      id: owner,
      username: "Owner"
    },
    guild,
    permissions: all,
    roles: {
      highest: {
        comparePositionTo: () => 10
      },
      cache: new Map(),
      add: async () => {}
    },
    send: async () => {}
  };
  guild.members.fetch = async () => member;
  const repository = createSettingsRepository(pool),
    commercialRepository = createCommercialRepository(pool);
  await repository.getOrCreate(guildId);
  const service = {
    database: {
      pool
    },
    config: {
      ENABLE_MEMBER_EVENTS: true,
      ENABLE_MESSAGE_FEATURES: true
    },
    settingsCache: {
      get: id => repository.getOrCreate(id),
      invalidate() {},
      publish: async () => {}
    },
    commercialCache: {
      get: () => commercialRepository.getOrCreate(),
      allows: async () => true
    }
  };
  function interaction(category, action, args = {}, user = owner) {
    let output;
    return {
      guildId,
      guild,
      channel,
      channelId: channel.id,
      member,
      user: {
        id: user,
        username: "Tester"
      },
      memberPermissions: user === owner ? all : new PermissionsBitField(0n),
      options: {
        getSubcommand: () => action,
        getString: name => args[name] ?? null,
        getInteger: name => args[name] ?? null,
        getBoolean: name => args[name] ?? null,
        getRole: () => role,
        getChannel: () => channel,
        getUser: name => args[name] ?? null
      },
      reply: async value => {
        output = value;
        return value;
      },
      get output() {
        return output;
      }
    };
  }
  async function invoke(category, action, args = {}, user = owner) {
    const i = interaction(category, action, args, user);
    await communityCommands.find(c => c.moduleKey === category).execute({
      interaction: i,
      settings: await repository.getOrCreate(guildId),
      services: service
    });
    return i.output;
  }
  let invoked = 0;
  for (const [id, options] of Object.entries(COMMUNITY_OPTIONS)) {
    await t.test(id, async () => {
      const [category, action] = id.split(".");
      const name = "tag-" + invoked;
      const row = await withRecords(pool, guildId, category, client => createRecord(client, {
        guild: guildId,
        category,
        owner,
        title: name,
        body: "Private test text",
        data: {
          options: ["A", "B"]
        },
        due: new Date(Date.now() + 60000)
      }));
      const args = {};
      for (const o of options) args[o.name] = o.type === "string" ? {
        id: row.id,
        name,
        query: "test",
        state: "active",
        event: "member_join",
        url: "https://example.com/banner.png",
        hex: "#7955ef",
        options: "C,D",
        "new-name": "copy-" + invoked
      }[o.name] ?? "Test text" : o.type === "integer" ? Math.max(o.min ?? 1, 10) : o.type === "boolean" ? true : o.type === "user" ? {
        id: other,
        username: "Other"
      } : null;
      if ("choice" in args) args.choice = 1;
      if (category === "tags" && action === "create") args.name = name + "-created";
      if (["enable", "test"].includes(action) && category === "welcome") {
        const settings = await repository.getOrCreate(guildId);
        await repository.update(guildId, {
          ...settings,
          community: {
            ...settings.community,
            welcome: {
              ...settings.community.welcome,
              channelId: channel.id
            }
          }
        }, owner, randomUUID());
      }
      const response = await invoke(category, action, args);
      assert.ok(response, "command must reply");
      for (const embed of response.embeds ?? []) assert.ok(embed.toJSON().title.length <= 256);
      invoked++;
    });
  }
  assert.equal(invoked, 121);
  await t.test("private notes cannot be read by another member or another guild", async () => {
    const row = await withRecords(pool, guildId, "notes", client => createRecord(client, {
      guild: guildId,
      category: "notes",
      owner,
      title: "secret",
      body: "never shared"
    }));
    await assert.rejects(() => invoke("notes", "show", {
      id: row.id
    }, other), /not found/);
    assert.equal((await pool.query("SELECT COUNT(*)::int AS n FROM community_records WHERE guild_id=$1 AND id=$2", ["888888888888888888", row.id])).rows[0].n, 0);
  });
  await t.test("votes are replaced, closed voting rejects and tag names are unique", async () => {
    const row = await withRecords(pool, guildId, "polls", client => createRecord(client, {
      guild: guildId,
      category: "polls",
      owner,
      title: "Question",
      data: {
        options: ["One", "Two"]
      }
    }));
    await invoke("polls", "vote", {
      id: row.id,
      choice: 1
    }, other);
    await invoke("polls", "vote", {
      id: row.id,
      choice: 2
    }, other);
    assert.equal((await pool.query("SELECT * FROM community_votes WHERE record_id=$1", [row.id])).rowCount, 1);
    await invoke("polls", "close", {
      id: row.id
    });
    await assert.rejects(() => invoke("polls", "vote", {
      id: row.id,
      choice: 1
    }, other), /closed/);
    await invoke("tags", "create", {
      name: "unique-name",
      text: "one"
    });
    await assert.rejects(() => invoke("tags", "create", {
      name: "UNIQUE-NAME",
      text: "two"
    }), /already exists/);
  });
  await t.test("migrations rerun without re-enabling owner-blocked new commands", async () => {
    let catalog = await commercialRepository.getOrCreate();
    catalog.tiers[0].commandIds = catalog.tiers[0].commandIds.filter(id => id !== "notes.add");
    // Seed historical paid configuration directly: current free mode intentionally blocks tier edits.
    await pool.query("UPDATE commercial_catalog SET catalog=jsonb_set(catalog, '{tiers}', $1::jsonb)", [JSON.stringify(catalog.tiers)]);
    for (const name of migrations) await db.exec(await readFile(new URL("../database/migrations/" + name, import.meta.url), "utf8"));
    assert.equal((await commercialRepository.getOrCreate()).tiers[0].commandIds.includes("notes.add"), false);
  });
  await t.test("reminder delivery, restart state and XP cooldown use PostgreSQL", async () => {
    const client = new EventEmitter();
    client.guilds = {
      cache: new Map([[guildId, guild]])
    };
    let sent = 0;
    channel.send = async () => {sent++;return {id:"666666666666666666"};};
    member.send = async () => {throw new Error("Reminder should not DM");};
    const row = await withRecords(pool, guildId, "reminders", c => createRecord(c, {
      guild: guildId,
      category: "reminders",
      data: {channelId:channel.id},
      owner,
      title: "Due",
      body: "Reminder",
      due: new Date(Date.now() - 1000)
    }));
    const worker = startCommunityWorkers({
      ...service,
      client
    }, {
      schedule: false
    });
    await worker.runOnce();
    await worker.runOnce();
    assert.equal((await pool.query("SELECT state FROM community_records WHERE id=$1", [row.id])).rows[0].state, "delivered");
    assert.equal(sent, 1);
    const settings = await repository.getOrCreate(guildId);
    settings.community.levels.enabled = true;
    await pool.query("DELETE FROM member_xp WHERE guild_id=$1", [guildId]);
    const message = {
      guildId,
      guild,
      member,
      author: member.user,
      content: "A normal chat message"
    };
    await worker.award(message, settings);
    await worker.award(message, settings);
    assert.equal(Number((await pool.query("SELECT xp FROM member_xp WHERE guild_id=$1 AND user_id=$2", [guildId, owner])).rows[0].xp), settings.community.levels.xpRate);
    await worker.close();
  });
  await t.test("test checkout uses saved ₹10 price, fixed 20%, idempotency, and never grants a plan", {skip:FREE_ACCESS_MODE && "Commercial mode is paused in Day20; covered by free-access tests"}, async () => {
    let catalog = await commercialRepository.getOrCreate();
    catalog.tiers[1].prices[0].amountPaise = 1000;
    catalog.promos = [{
      id: "promo",
      code: "TEST20",
      description: "",
      discountPercent: 20,
      active: true,
      startsAt: null,
      endsAt: null,
      maxRedemptions: 1,
      applicableTierIds: []
    }];
    catalog = // Seed historical paid configuration directly: current free mode intentionally blocks tier edits.
    await pool.query("UPDATE commercial_catalog SET catalog=jsonb_set(catalog, '{tiers}', $1::jsonb)", [JSON.stringify(catalog.tiers)]);
    const app = await buildServer({
      config: {
        LOG_LEVEL: "silent",
        DASHBOARD_API_KEY: "a".repeat(32)
      },
      database: {
        pool,
        health: async () => ({
          ok: true
        })
      },
      repository,
      commercialRepository,
      publisher: {
        connected: true,
        publish: async () => {},
        publishCatalog: async () => {}
      }
    });
    const headers = {
        authorization: "Bearer " + "a".repeat(32),
        "x-prix-actor-id": owner
      },
      payload = {
        tierId: "pro",
        priceIndex: 0,
        promoCode: "TEST20",
        catalogVersion: catalog.version,
        simulate: true,
        requestId: randomUUID()
      };
    const call = () => app.inject({
      method: "POST",
      url: "/v1/guilds/" + guildId + "/billing/test",
      headers,
      payload
    });
    const first = await call();
    assert.equal(first.statusCode, 200, first.body);
    assert.equal(first.json().totalPaise, 800);
    assert.equal(first.json().chargedPaise, 0);
    assert.equal(first.json().grantsAccess, false);
    assert.equal((await call()).statusCode, 200);
    assert.equal((await pool.query("SELECT * FROM billing_test_orders")).rowCount, 1);
    assert.equal((await repository.getOrCreate(guildId)).plan, "FREE");
    const forged = await app.inject({
      method: "POST",
      url: "/v1/guilds/" + guildId + "/billing/test",
      headers,
      payload: {
        ...payload,
        amountPaise: 1
      }
    });
    assert.equal(forged.statusCode, 400);
    await app.close();
  });
  await db.close();
});
test("downgrade preserves saved customizations but enforces defaults and safe embed size", () => {
  const saved = {
    reasonPolicy: "optional",
    confirmationPolicy: "optional",
    message: {
      enabled: true
    },
    aliases: ["b"]
  };
  const effective = effectiveOverrides(saved, policyFor(DEFAULT_COMMERCIAL_CATALOG, "FREE", "moderation.ban"));
  assert.equal(effective.reasonPolicy, FREE_ACCESS_MODE ? "optional" : "required");
  assert.equal(effective.confirmationPolicy, FREE_ACCESS_MODE ? "optional" : "required");
  assert.deepEqual(effective.message, FREE_ACCESS_MODE ? saved.message : undefined);
  assert.equal(saved.message.enabled, true);
  const payload = applyMessageTemplate({
    content: "ACTUAL RESULT"
  }, {
    enabled: true,
    description: "Greeting",
    fields: Array.from({
      length: 10
    }, () => ({
      name: "N".repeat(80),
      value: "V".repeat(120)
    })),
    color: "#7955ef"
  }, {});
  assert.match(payload.embeds[0].description, /ACTUAL RESULT/);
  assert.deepEqual(payload.allowedMentions.parse, []);
});
test("role permissions reject escalation and recognize readable names", () => {
  const allowed = new PermissionsBitField([PermissionFlagsBits.ManageRoles, PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages]);
  const i = {
    user: {
      id: "1"
    },
    guild: {
      ownerId: "2",
      members: {
        me: {
          permissions: allowed
        }
      }
    },
    memberPermissions: allowed
  };
  assert.equal(rolePermissions("View Channel, Send Messages", i), PermissionFlagsBits.ViewChannel | PermissionFlagsBits.SendMessages);
  assert.throws(() => rolePermissions("Administrator", i), /Only the server owner/);
  assert.throws(() => rolePermissions("ManageGuild", i), /every permission/);
});
