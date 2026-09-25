/* command routing.test: existing behavior ko check karne wale tests. Production bot is file ko nahi chalata. */
import test from "node:test";
import assert from "node:assert/strict";
import { Collection, PermissionsBitField, PermissionFlagsBits } from "discord.js";
import { COMMAND_CATALOG, COMMANDS_BY_ID } from "../../shared/src/command-catalog.js";
import { COMMAND_OPTIONS } from "../../shared/src/command-options.js";
import { mergeGuildSettings } from "../../shared/src/settings.js";
import { CooldownManager } from "../../shared/src/cooldowns.js";
import { resolvePrefix, tokenize, parseArguments, prefixInteraction } from "../src/handlers/routing/prefix-router.js";
import { executeCommand, checkCommandAccess, decoratePayload } from "../src/handlers/routing/command-execution.js";
import { createRegistry } from "../src/registry.js";
const settings = () => mergeGuildSettings({
  prefix: "p!"
});
const serviceSet = () => ({
  client: {
    ws: {
      ping: 25
    },
    uptime: 10000
  },
  cooldowns: new CooldownManager(),
  commercialCache: {
    allows: async () => true
  },
  database: {
    pool: {}
  }
});
function messageMock() {
  const replies = [],
    created = [];
  const actor = {
    id: "111111111111111111",
    tag: "tester",
    username: "tester"
  };
  const role = {
    id: "333333333333333333",
    name: "VIP",
    toString: () => "<@&333333333333333333>"
  };
  const guild = {
    id: "222222222222222222",
    ownerId: actor.id,
    roles: {
      cache: new Collection(),
      create: async data => {
        created.push(data);
        return role;
      }
    },
    channels: {
      cache: new Collection()
    },
    members: {
      me: {
        permissions: new PermissionsBitField(PermissionFlagsBits.ManageRoles)
      },
      fetch: async () => member
    }
  };
  const member = {
    id: actor.id,
    user: actor,
    guild,
    permissions: new PermissionsBitField(PermissionFlagsBits.ManageRoles),
    roles: {
      cache: new Collection(),
      highest: {
        comparePositionTo: () => 1
      }
    }
  };
  const send = async payload => {
    replies.push(payload);
    return {
      edit: async p => replies.push(p)
    };
  };
  actor.send = send;
  return {
    guild,
    guildId: guild.id,
    channelId: "444444444444444444",
    author: actor,
    member,
    channel: {},
    reply: send,
    replies,
    created
  };
}
test("every one of the 225 commands resolves through the prefix router and shared options", () => {
  for (const definition of COMMAND_CATALOG) {
    const route = resolvePrefix(`${definition.command} ${definition.name}`, settings());
    assert.equal(route.definition.id, definition.id);
    const args = (COMMAND_OPTIONS[definition.id] ?? []).filter(o => o.required).map(o => `${o.name}:${o.choices?.[0] ?? (o.type === "boolean" ? "true" : ["number", "integer"].includes(o.type) ? String(Math.max(o.min ?? 1, 1)) : "value")}`);
    assert.doesNotThrow(() => parseArguments(definition, args), definition.id);
  }
});
test("legacy create role, named options, quoted role names and custom aliases", () => {
  const route = resolvePrefix('create role name:"VIP Members" color:#7955ef', settings());
  assert.equal(route.definition.id, "roles.create");
  assert.deepEqual(parseArguments(route.definition, route.args), {
    name: "VIP Members",
    color: "#7955ef"
  });
  assert.deepEqual(parseArguments(COMMANDS_BY_ID["utility.calculate"], tokenize('25 * (4 + 2)')), {
    expression: "25 * (4 + 2)"
  });
  assert.equal(resolvePrefix("vip-create test", {
    commands: {
      "roles.create": {
        aliases: ["vip-create"]
      }
    }
  }).definition.id, "roles.create");
  assert.throws(() => resolvePrefix("create role", settings()) && parseArguments(COMMANDS_BY_ID["roles.create"], []), /Missing/);
  assert.throws(() => resolvePrefix("nonexistent", settings()), /Unknown command/);
  assert.throws(() => resolvePrefix("add", settings()), /category/);
});
test("invalid arguments cannot reach a command handler", () => {
  assert.throws(() => tokenize('name:"VIP'), /quotation/);
  assert.throws(() => parseArguments(COMMANDS_BY_ID["roles.hoist"], ["123456789012345678", "perhaps"]), /true or false/);
  assert.throws(() => parseArguments(COMMANDS_BY_ID["moderation.purge"], ["500"]), /Invalid number/);
  assert.throws(() => parseArguments(COMMANDS_BY_ID["fun.rps"], ["laser"]), /choose/);
  assert.throws(() => parseArguments(COMMANDS_BY_ID["utility.ping"], ["extra"]), /Too many/);
});
test("role creation works via prefix and slash alias, uses zero extra permissions, shares cooldown", async () => {
  const message = messageMock(),
    registry = createRegistry(),
    services = serviceSet(),
    config = settings();
  const route = resolvePrefix('create role name:"VIP Members" color:#7955ef', config);
  const interaction = await prefixInteraction(message, route.definition, route.args);
  await executeCommand({
    command: registry.get("roles"),
    interaction,
    settings: config,
    services,
    requestId: "test"
  });
  assert.equal(message.created[0].name, "VIP Members");
  assert.equal(message.created[0].permissions, 0n);
  assert.equal(message.created[0].colors.primaryColor, 0x7955ef);
  assert.match(message.replies[0].content, /Created/);
  await assert.rejects(executeCommand({
    command: registry.get("create"),
    interaction,
    settings: config,
    services,
    requestId: "test"
  }), /Please wait/);
  const slash = {
    ...interaction,
    deferred: true,
    replied: false,
    options: {
      ...interaction.options,
      getSubcommand: () => "role"
    },
    reply: async () => {
      throw new Error("double initial reply");
    },
    editReply: async data => message.replies.push(data)
  };
  await executeCommand({
    command: registry.get("create"),
    interaction: slash,
    settings: config,
    services: serviceSet(),
    requestId: "test"
  });
  assert.equal(message.created.length, 2);
});
test("command/module/tier/allowlist denial applies before execute and bot permissions are explicit", async () => {
  const message = messageMock(),
    command = createRegistry().get("roles"),
    interaction = await prefixInteraction(message, COMMANDS_BY_ID["roles.create"], ["VIP"]);
  const check = patch => checkCommandAccess({
    command,
    interaction,
    settings: mergeGuildSettings(patch),
    services: serviceSet(),
    commandId: "roles.create"
  });
  await assert.rejects(check({
    commands: {
      "roles.create": {
        enabled: false
      }
    }
  }), /OFF/);
  await assert.rejects(check({
    modules: {
      roles: false
    }
  }), /OFF/);
  await assert.rejects(check({
    commands: {
      "roles.create": {
        allowedChannelIds: ["999999999999999999"]
      }
    }
  }), /channel/);
  await assert.rejects(check({
    commands: {
      "roles.create": {
        allowedRoleIds: ["999999999999999999"]
      }
    }
  }), /role/);
  const denied = serviceSet();
  denied.commercialCache.allows = async () => false;
  await assert.rejects(executeCommand({
    command,
    interaction,
    settings: settings(),
    services: denied
  }), /Command unavailable/);
  message.guild.members.me.permissions = new PermissionsBitField();
  await assert.rejects(executeCommand({
    command,
    interaction,
    settings: settings(),
    services: serviceSet()
  }), /Manage Roles/);
  assert.equal(message.created.length, 0);
});
test("dashboard styling preserves the result and suppresses unintended mentions", () => {
  const result = decoratePayload({
    content: "Created role @everyone"
  }, {
    embedTitle: "Roles",
    embedColor: "#7955ef",
    embedFooter: "Prix"
  });
  assert.equal(result.embeds[0].description, "Created role @everyone");
  assert.equal(result.embeds[0].color, 0x7955ef);
  assert.deepEqual(result.allowedMentions, {
    parse: [],
    repliedUser: false
  });
});
const samples = {
  "utility.ping": "",
  "utility.choose": "\"red,blue\"",
  "utility.roll": "6 2",
  "utility.random": "1 100",
  "utility.timestamp": "\"2026-09-27 18:30\"",
  "utility.calculate": "\"25 * 4 + 10\"",
  "utility.color": "#7955ef",
  "utility.reverse": "\"Prix bot\"",
  "utility.percent": "20 149",
  "fun.coin": "",
  "fun.dice": "6",
  "fun.rps": "rock",
  "fun.shuffle": "\"a,b,c\"",
  "fun.magic8": "\"Will we ship?\"",
  "fun.math": "easy",
  "fun.trivia": "",
  "fun.scramble": "",
  "fun.number": "5",
  "fun.rate": "\"server banner\"",
  "fun.fact": "",
  "fun.joke": "",
  "fun.would-you-rather": "",
  "fun.odd-even": "odd 3",
  "fun.teams": "\"a,b,c,d\" 2",
  "fun.social-facts": "",
  "fun.social-8ball": "\"Will we ship?\"",
  "games.arcade-coinflip": "",
  "games.arcade-quiz": "",
  "utility.extra-calc": "25 * 4 + 10"
};
test("AutoMod saves with version checks and tolerates Redis notification failure", async () => {
  const message = messageMock();
  message.member.permissions.add(PermissionFlagsBits.ManageGuild);
  const config = {
      ...settings(),
      version: 5
    },
    services = serviceSet();
  let queryValues;
  services.database.pool.query = async (sql, values) => {
    assert.match(sql, /WHERE guild_settings.version=\$3/);
    queryValues = values;
    return {
      rowCount: 1,
      rows: [{
        version: 6
      }]
    };
  };
  services.settingsCache = {
    invalidate() {},
    publish: async () => {
      throw new Error("Redis temporarily unavailable");
    }
  };
  const interaction = await prefixInteraction(message, COMMANDS_BY_ID["automod.enable"], []);
  await executeCommand({
    command: createRegistry().get("automod"),
    interaction,
    settings: config,
    services
  });
  assert.equal(queryValues[2], 5);
  assert.equal(JSON.parse(queryValues[1]).enabled, true);
  assert.match(message.replies[0].content, /enabled/);
});
test("AutoMod stale writes are rejected instead of overwriting newer settings", async () => {
  const message = messageMock();
  message.member.permissions.add(PermissionFlagsBits.ManageGuild);
  const services = serviceSet();
  services.database.pool.query = async () => ({
    rowCount: 0,
    rows: []
  });
  services.settingsCache = {
    invalidate() {}
  };
  const interaction = await prefixInteraction(message, COMMANDS_BY_ID["automod.enable"], []);
  await assert.rejects(executeCommand({
    command: createRegistry().get("automod"),
    interaction,
    settings: {
      ...settings(),
      version: 5
    },
    services
  }), /Settings changed/);
  assert.equal(message.replies.length, 0);
});
for (const [id, args] of Object.entries(samples)) test(`prefix execution smoke: ${id}`, async () => {
  const definition = COMMANDS_BY_ID[id],
    message = messageMock(),
    interaction = await prefixInteraction(message, definition, tokenize(args));
  await executeCommand({
    command: createRegistry().get(definition.command),
    interaction,
    settings: settings(),
    services: serviceSet(),
    requestId: "test"
  });
  assert.ok(message.replies.length > 0, "Command must respond");
  for (const payload of message.replies) {
    assert.ok((payload.content?.length ?? 0) <= 2000);
    for (const embed of payload.embeds ?? []) assert.doesNotThrow(() => embed.toJSON?.());
  }
});
