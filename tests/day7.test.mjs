/* day7.test: existing behavior ko check karne wale tests. Production bot is file ko nahi chalata. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { PGlite } from '@electric-sql/pglite';
import { readFile, readdir } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { PermissionsBitField, PermissionFlagsBits, Collection, ChannelType } from 'discord.js';
import { DAY7_ROWS, DAY7_GROUPS, DAY7_CATALOG } from '../shared/src/catalog/panels-and-records.js';
import { DEFAULT_GUILD_SETTINGS } from '../shared/src/settings.js';
import { DEFAULT_COMMERCIAL_CATALOG } from '../shared/src/commercial-catalog.js';
import { createRecord } from '../bot/src/services/records.js';
import { day7Commands } from '../bot/src/handlers/shared/panel-and-record-commands.js';
import { snapshot, safeSelfRole } from '../bot/src/utils/record-helpers.js';
import {blankTemplate} from '../bot/src/handlers/embeds/editor.js';
import { scheduleTick } from '../bot/src/handlers/shared/scheduled-records.js';
import { startDay7Runtime } from '../bot/src/services/workers/afk-and-records.js';
import { handleDay7Panel } from '../bot/src/handlers/shared/panels.js';
import { executeCommand } from '../bot/src/handlers/routing/command-execution.js';
import { createCommercialRepository } from '../backend/src/repositories/commercial.js';
const guildId = '222222222222222222',
  user = '333333333333333333',
  other = '444444444444444444',
  roleId = '666666666666666666';
test('Day7 database handlers, authorization, durable jobs and buttons', async t => {
  const db = new PGlite();
  await db.waitReady;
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
  for (const file of (await readdir(new URL('../database/migrations/', import.meta.url))).sort()) await db.exec(await readFile(new URL('../database/migrations/' + file, import.meta.url), 'utf8'));
  const all = new PermissionsBitField(PermissionFlagsBits.Administrator),
    none = new PermissionsBitField(0n),
    roles = new Map();
  const role = {
    id: roleId,
    name: 'Member colour',
    managed: false,
    editable: true,
    permissions: none
  };
  roles.set(role.id, role);
  let sends = 0,
    adds = 0,
    removes = 0,
    channelSeq = 0;
  const channel = {
    id: '555555555555555555',
    guildId,
    name: 'general',
    type: ChannelType.GuildText,
    isTextBased: () => true,
    isThread: () => false,
    permissionsFor: () => all,
    permissionOverwrites: {
      cache: new Map()
    },
    send: async payload => {
      sends++;
      return {
        id: '999999999999999999',
        author: {
          id: '777777777777777777'
        },
        edit: async () => ({
          id: '999999999999999999'
        })
      };
    },
    messages: {
      fetch: async () => null
    },
    delete: async () => {},
    toString() {
      return `<#${this.id}>`;
    }
  };
  const member = {
    id: user,
    user: {
      id: user,
      username: 'tester'
    },
    permissions: all,
    roles: {
      cache: new Collection(),
      highest: {
        comparePositionTo: () => 1
      },
      add: async () => {
        adds++;
        member.roles.cache.set(roleId, role);
      },
      remove: async () => {
        removes++;
        member.roles.cache.delete(roleId);
      }
    }
  };
  const guild = {
    id: guildId,
    name: 'Fixture',
    ownerId: user,
    roles: {
      cache: roles,
      everyone: {
        id: guildId
      },
      fetch: async id => roles.get(id)
    },
    channels: {
      cache: new Map([[channel.id, channel]]),
      fetch: async () => channel,
      create: async () => ({
        ...channel,
        id: String(888888888888888880n + BigInt(channelSeq++))
      })
    },
    members: {
      me: {
        id: '777777777777777777',
        roles: {
          highest: {
            comparePositionTo: () => 1
          }
        }
      },
      fetch: async () => member
    }
  };
  let settings = {
    ...structuredClone(DEFAULT_GUILD_SETTINGS),
    guildId,
    version: 1,
    plan: 'FREE'
  };
  const catalog = structuredClone(DEFAULT_COMMERCIAL_CATALOG);
  const services = {
    database: {
      pool
    },
    client: {
      guilds: {
        cache: new Map([[guildId, guild]])
      }
    },
    settingsCache: {
      get: async () => settings,
      invalidate() {},
      publish: async () => {}
    },
    commercialCache: {
      get: async () => catalog,
      allows: async (plan, id) => catalog.tiers.some(t => t.code === plan && t.active && t.commandIds.includes(id))
    },
    cooldowns: {
      consume: () => ({
        allowed: true
      })
    },
    config: {
      ENABLE_MESSAGE_FEATURES: true
    }
  };
  services.day7 = startDay7Runtime(services, {
    schedule: false
  });
  await pool.query('INSERT INTO guild_settings(guild_id,settings) VALUES($1,$2)', [guildId, JSON.stringify(settings)]);
  function interaction(group, action, args = {}, permissions = all) {
    let reply;
    const i = {
      guildId,
      guild,
      channelId: channel.id,
      channel,
      user: {
        id: user,
        username: 'tester',
        tag: 'tester'
      },
      member,
      memberPermissions: permissions,
      client: services.client,
      commandName: group,
      deferred: false,
      replied: false,
      async deferReply() {
        i.deferred = true;
      },
      async reply(value) {
        reply = value;
        i.replied = true;
      },
      async editReply(value) {
        reply = value;
      },
      options: {
        getSubcommand: () => action,
        getString: n => args[n] ?? null,
        getInteger: n => args[n] ?? null,
        getBoolean: n => args[n] ?? null,
        getChannel: n => args[n] ?? null,
        getRole: n => args[n] ?? null,
        getUser: n => args[n] ?? null,
        getMember: () => member
      }
    };
    return {
      i,
      result: () => reply
    };
  }
  async function invoke(group, action, args = {}, permissions = all, guard = false) {
    const {
        i,
        result
      } = interaction(group, action, args, permissions),
      command = day7Commands.find(c => c.data.name === group),
      context = {
        interaction: i,
        settings,
        services,
        requestId: randomUUID()
      };
    if (guard) await executeCommand({
      command,
      ...context
    });else await command.execute(context);
    return result();
  }
  async function seed(group, action = 'show', data = {}) {
    if(group==='announcement')group='schedule';
    const row = await createRecord(pool, {
      guild: guildId,
      category: group,
      owner: user,
      title: 'entryname',
      body: 'Hello {{username}}',
      due: group === 'schedule' ? new Date(Date.now() + 3600000) : null,
      data: group === 'backup' ? {
        snapshot: snapshot(settings),
        ...data
      } : group === 'rolemenu' ? {
        roleIds: [roleId],
        ...data
      } : group === 'schedule' ? {
        channelId: channel.id,
        ...data
      } : data
    });
    if (action === 'resume' || action === 'delete' && group === 'schedule') await pool.query("UPDATE community_records SET state='paused' WHERE id=$1", [row.id]);
    return row;
  }
  for (const [group, rows] of Object.entries(DAY7_ROWS)) for (const [action,, options] of rows) await t.test(`${group}.${action} executes and replies`, async () => {
    await db.exec('DELETE FROM community_records;DELETE FROM prix_afk;DELETE FROM tickets;');
    settings = {
      ...settings,
      version: 1
    };
    await pool.query('UPDATE guild_settings SET version=1,settings=$2 WHERE guild_id=$1', [guildId, JSON.stringify(settings)]);
    let row = group === 'afk' ? null : await seed(group, action);
    let templateRow;
    if(group==='announcement'){templateRow=await createRecord(pool,{guild:guildId,category:'embeds',owner:user,title:'Template',data:{template:{...blankTemplate(),title:'Template',description:'Test design'},history:[]}});if(['send','preview'].includes(action))row=templateRow;}
    if (group === 'afk') await pool.query('INSERT INTO prix_afk(guild_id,user_id,reason) VALUES($1,$2,$3)', [guildId, user, 'Away']);
    if (group === 'custom' && action === 'create') await db.exec("DELETE FROM community_records WHERE category='custom'");
    if (['ticketpanel', 'rolemenu'].includes(group) && action === 'create') await db.exec('DELETE FROM community_records');
    const args = {};
    for (const o of options) args[o.name] = o.type === 'string' ? {
      id: row?.id,
      template: templateRow?.id,
      name: 'newentry',
      label: 'Open',
      text: 'Updated response',
      reason: 'Working',
      subject: 'Help please'
    }[o.name] ?? 'Text' : o.type === 'boolean' ? true : o.type === 'integer' ? 1 : o.type === 'user' ? {
      id: user,
      username: 'tester'
    } : o.type === 'role' ? role : channel;
    const result = await invoke(group, action, args);
    assert.ok(result, `${group}.${action} did not reply`);
    for (const e of result.embeds ?? []) assert.ok((e.toJSON ? e.toJSON() : e).description.length <= 4096);
  });
  await t.test('Ordinary users cannot create or restore staff records', async () => {
    for (const [group, rows] of Object.entries(DAY7_ROWS)) for (const [action,, options, permission] of rows) {
      if (!permission) continue;
      await assert.rejects(() => invoke(group, action, {}, none), /You need/);
    }
  });
  await t.test('Cross-server IDs cannot access records', async () => {
    await db.exec('DELETE FROM community_records');
    const row = await createRecord(pool, {
      guild: other,
      category: 'backup',
      owner: user,
      title: 'Private',
      data: {
        snapshot: {
          prefix: 'secret'
        }
      }
    });
    await assert.rejects(() => invoke('backup', 'show', {
      id: row.id
    }), /not found/);
  });
  await t.test('Restore cannot change subscription fields and detects concurrent edits', async () => {
    await db.exec('DELETE FROM community_records');
    const row = await seed('backup', 'show', {
      snapshot: {
        prefix: '?',
        plan: 'PRIME',
        planExpiresAt: '2099-01-01T00:00:00Z',
        commands: {},
        accentColor: '#aa33ff'
      }
    });
    await pool.query('UPDATE guild_settings SET version=1,settings=$2 WHERE guild_id=$1', [guildId, JSON.stringify({
      ...settings,
      plan: 'FREE',
      prefix: '!'
    })]);
    settings.version = 1;
    await invoke('backup', 'restore', {
      id: row.id,
      confirm: true
    });
    const saved = (await pool.query('SELECT settings FROM guild_settings WHERE guild_id=$1', [guildId])).rows[0].settings;
    assert.equal(saved.plan, 'FREE');
    assert.equal(saved.prefix, '?');
    assert.equal(saved.planExpiresAt, settings.planExpiresAt);
    await assert.rejects(() => invoke('backup', 'restore', {
      id: row.id,
      confirm: true
    }), /changed elsewhere/);
  });
  await t.test('Custom triggers reject built-ins and duplicate names; runtime routes exact triggers', async () => {
    await db.exec('DELETE FROM community_records');
    await assert.rejects(() => invoke('custom', 'create', {
      name: 'help',
      text: 'Override'
    }), /reserved/);
    await invoke('custom', 'create', {
      name: 'greet',
      text: 'Hello {{username}}'
    });
    await assert.rejects(() => invoke('custom', 'create', {
      name: 'GREET',
      text: 'Other'
    }), /already exists/);
    const route = await services.day7.customRoute('GREET', guildId);
    assert.equal(route.definition.id, 'tags.custom-run');
    assert.equal(await services.day7.customRoute('greet extra', guildId), null);
    const result = await invoke('custom', 'run', {
      id: route.args[0]
    }, all, true);
    assert.equal(result.content, 'Hello tester');
    await invoke('custom', 'disable', {
      id: route.args[0]
    });
    await assert.rejects(() => invoke('custom', 'run', {
      id: route.args[0]
    }, all, true), /unavailable/);
  });
  await t.test('Module switches and owner command entitlements guard new commands', async () => {
    settings.modules.utility = false;
    await assert.rejects(() => invoke('afk', 'set', {}, all, true), /OFF/);
    settings.modules.utility = true;
    const free = catalog.tiers.find(t => t.code === 'FREE'),
      saved = free.commandIds;
    free.commandIds = free.commandIds.filter(id => id !== 'utility.afk-set');
    await assert.rejects(() => invoke('afk', 'set', {}, all, true), /unavailable/);
    free.commandIds = saved;
  });
  await t.test('Role panels reject elevated roles, reserved roles and tampered button IDs', async () => {
    const {
      i
    } = interaction('rolemenu', 'join');
    role.permissions = all;
    assert.throws(() => safeSelfRole(i, role, settings), /no server-wide/);
    role.permissions = none;
    await db.exec('DELETE FROM community_records');
    const row = await seed('rolemenu', 'show', {
      messageId: '999999999999999999',
      channelId: channel.id
    });
    i.customId = `prix:day7:role:${row.id}:123456789012345678`;
    i.message = {
      id: row.data.messageId
    };
    await assert.rejects(() => handleDay7Panel(i, services), /no longer available/);
    i.customId = `prix:day7:role:${row.id}:${roleId}`;
    i.message.id = '111111111111111111';
    await assert.rejects(() => handleDay7Panel(i, services), /unavailable/);
    i.message.id = row.data.messageId;
    const before = adds + removes;
    await handleDay7Panel(i, services);
    assert.equal(adds + removes, before + 1);
    await invoke('rolemenu', 'disable', {
      id: row.id
    });
    await assert.rejects(() => handleDay7Panel(i, services), /unavailable/);
  });
  await t.test('Scheduled jobs deliver once across restarts; uncertain work is not automatically retried', async () => {
    await db.exec('DELETE FROM community_records');
    const row = await seed('schedule');
    await pool.query("UPDATE community_records SET due_at=NOW()-INTERVAL '1 minute' WHERE id=$1", [row.id]);
    const before = sends;
    await scheduleTick(services);
    await scheduleTick(services);
    assert.equal(sends, before + 1);
    assert.equal((await pool.query('SELECT state FROM community_records WHERE id=$1', [row.id])).rows[0].state, 'delivered');
    await pool.query("UPDATE community_records SET state='processing',updated_at=NOW()-INTERVAL '11 minutes' WHERE id=$1", [row.id]);
    await scheduleTick(services);
    assert.equal(sends, before + 1);
    assert.equal((await pool.query('SELECT state FROM community_records WHERE id=$1', [row.id])).rows[0].state, 'failed');
  });
  await t.test('Scheduled jobs pause on downgrade and fail when staff access disappears', async () => {
    await db.exec('DELETE FROM community_records');
    const row = await seed('schedule');
    await pool.query("UPDATE community_records SET due_at=NOW()-INTERVAL '1 minute' WHERE id=$1", [row.id]);
    settings.modules.embeds = false;
    await scheduleTick(services);
    assert.equal((await pool.query('SELECT state FROM community_records WHERE id=$1', [row.id])).rows[0].state, 'paused');
    settings.modules.embeds = true;
    await pool.query("UPDATE community_records SET state='active' WHERE id=$1", [row.id]);
    member.permissions = none;
    const before = sends;
    await scheduleTick(services);
    assert.equal(sends, before);
    assert.equal((await pool.query('SELECT state FROM community_records WHERE id=$1', [row.id])).rows[0].state, 'failed');
    member.permissions = all;
  });
  await t.test('AFK persists and ordinary messages clear it; commands keep it', async () => {
    await invoke('afk', 'set', {
      reason: 'Studying'
    });
    const message = {
      guildId,
      guild,
      channelId: channel.id,
      author: {
        id: user
      },
      member,
      mentions: {
        users: new Map()
      },
      reply: async () => {}
    };
    await services.day7.onMessage(message, settings, 'help');
    assert.equal((await pool.query('SELECT * FROM prix_afk WHERE guild_id=$1 AND user_id=$2', [guildId, user])).rowCount, 1);
    await services.day7.onMessage(message, settings, null);
    assert.equal((await pool.query('SELECT * FROM prix_afk WHERE guild_id=$1 AND user_id=$2', [guildId, user])).rowCount, 0);
  });
  await t.test('Day7 migration runs once without undoing later owner access edits', async () => {
    const repo = createCommercialRepository(pool);
    let c = await repo.getOrCreate();
    c.tiers[0].commandIds = c.tiers[0].commandIds.filter(id => id !== DAY7_CATALOG[0].id);
    // Seed historical paid configuration directly: current free mode intentionally blocks tier edits.
    await pool.query("UPDATE commercial_catalog SET catalog=jsonb_set(catalog, '{tiers}', $1::jsonb)", [JSON.stringify(c.tiers)]);
    await db.exec(await readFile(new URL('../database/migrations/010_day7_catalog.sql', import.meta.url), 'utf8'));
    assert.equal((await repo.getOrCreate()).tiers[0].commandIds.includes(DAY7_CATALOG[0].id), false);
  });
  await services.day7.close();
  await db.close();
});
