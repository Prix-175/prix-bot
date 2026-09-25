/* day5 modules.test: existing behavior ko check karne wale tests. Production bot is file ko nahi chalata. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { PGlite } from '@electric-sql/pglite';
import { readFile, readdir } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { Collection, ChannelType, PermissionsBitField, PermissionFlagsBits } from 'discord.js';
import { extendedCommands } from '../bot/src/handlers/shared/module-commands.js';
import { EXTENDED_ROWS } from '../shared/src/catalog/modules.js';
import { COMMAND_CATALOG } from '../shared/src/command-catalog.js';
import { COMMAND_OPTIONS } from '../shared/src/command-options.js';
import { createRegistry } from '../bot/src/registry.js';
import { resolvePrefix, parseArguments } from '../bot/src/handlers/routing/prefix-router.js';
import { DEFAULT_GUILD_SETTINGS } from '../shared/src/settings.js';
import { createRecord } from '../bot/src/services/records.js';
import { blankTemplate } from '../bot/src/handlers/embeds/editor.js';
import { makePuzzle } from '../bot/src/handlers/shared/member-records.js';
import { createCommercialRepository } from '../backend/src/repositories/commercial.js';
const guildId = '222222222222222222',
  user = '333333333333333333',
  other = '444444444444444444';
test('Catalog registration and prefix paths agree for every shipped command', () => {
  assert.equal(COMMAND_CATALOG.length, 618);
  assert.equal(new Set(COMMAND_CATALOG.map(c => c.id)).size, 618);
  const roots = createRegistry().json();
  assert.ok(roots.length <= 100);
  for (const c of COMMAND_CATALOG) {
    assert.equal(resolvePrefix(c.command + ' ' + c.subcommand).definition.id, c.id);
    const root = roots.find(r => r.name === c.command);
    assert.ok(root?.options.some(o => o.name === c.subcommand), c.id);
    assert.ok(root.options.length <= 25);
    for (const o of COMMAND_OPTIONS[c.id] ?? []) assert.ok(root.options.find(s => s.name === c.subcommand).options.some(v => v.name === o.name));
  }
});
test('New module PostgreSQL handlers and tenant checks', async t => {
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
    none = new PermissionsBitField(0n);
  const channel = {
    id: '555555555555555555',
    guildId,
    name: 'test',
    type: ChannelType.GuildText,
    topic: 'Test',
    isTextBased: () => true,
    isThread: () => false,
    permissionsFor: () => all,
    children: {
      cache: new Map()
    },
    send: async () => ({
      id: '999999999999999999'
    })
  };
  for (const name of ['setName', 'setTopic', 'delete', 'setParent', 'setRateLimitPerUser', 'setUserLimit', 'setBitrate', 'setArchived', 'setLocked']) channel[name] = async () => channel;
  const parent = {
    ...channel,
    id: '777777777777777777',
    type: ChannelType.GuildCategory
  };
  channel.threads = {
    create: async () => channel
  };
  channel.createInvite = async () => ({
    code: 'test',
    url: 'https://discord.gg/test'
  });
  const invite = {
    code: 'test',
    uses: 0,
    delete: async () => ({
      code: 'test'
    })
  };
  const guild = {
    id: guildId,
    name: 'Test',
    premiumTier: 1,
    premiumSubscriptionCount: 2,
    maximumBitrate: 384000,
    members: {
      me: {
        permissions: all
      }
    },
    channels: {
      cache: new Collection([[channel.id, channel]]),
      fetch: async () => parent,
      create: async () => channel
    },
    invites: {
      fetch: async () => new Collection([['test', invite]])
    },
    emojis: {
      cache: new Collection()
    },
    stickers: {
      fetch: async () => new Collection()
    }
  };
  const settings = structuredClone(DEFAULT_GUILD_SETTINGS),
    services = {
      database: {
        pool
      },
      client: {
        ws: {
          ping: 12
        }
      }
    };
  const invoke = async (category, action, args = {}, actor = user, permission = all) => {
    let output;
    const i = {
      guildId,
      guild,
      channelId: '666666666666666666',
      channel,
      member: {
        id: actor
      },
      memberPermissions: permission,
      user: {
        id: actor,
        username: 'Tester'
      },
      deferReply: async () => {},
      reply: async v => {
        output = v;
      },
      options: {
        getSubcommand: () => action,
        getString: n => args[n] ?? null,
        getInteger: n => args[n] ?? null,
        getBoolean: n => args[n] ?? null,
        getChannel: () => channel,
        getUser: n => args[n] ?? null,
        getMember: () => ({
          id: other
        })
      }
    };
    await extendedCommands.find(c => c.moduleKey === category).execute({
      interaction: i,
      settings,
      services,
      requestId: randomUUID()
    });
    return output;
  };
  for (const [category, rows] of Object.entries(EXTENDED_ROWS)) {
    if (category === 'games') continue;
    for (const [action,, options] of rows) await t.test(category + '.' + action, async () => {
      await db.exec("DELETE FROM community_records; DELETE FROM prix_member_state;");
      let kind = category;
      if (category === 'productivity') kind = action.startsWith('task-') ? 'tasks' : action.startsWith('card-') ? 'cards' : 'focus';
      const template = {
        ...blankTemplate(),
        title: 'Test embed',
        description: 'Hello',
        fields: [{
          name: 'One',
          value: 'Text',
          inline: false
        }],
        buttons: [{
          label: 'Link',
          emoji: '',
          style: 1,
          action: 'link',
          url: 'https://example.com'
        }]
      };
      const row = await createRecord(pool, {
        guild: guildId,
        category: kind,
        owner: user,
        title: 'Test',
        body: 'Test details',
        due: new Date(Date.now() + 86400000),
        data: category === 'embeds' ? {
          template,
          history: []
        } : kind === 'focus' ? {
          minutes: 5
        } : {
          capacity: 10
        }
      });
      if (['knowledge', 'events'].includes(category)) await pool.query('UPDATE community_records SET state=$2 WHERE id=$1', [row.id, ['delete', 'publish', 'drafts'].includes(action) ? 'draft' : 'published']);
      if (category === 'productivity' && action === 'focus-start') await pool.query("DELETE FROM community_records WHERE id=$1", [row.id]);
      if (category === 'productivity' && action === 'focus-finish') await pool.query("UPDATE community_records SET due_at=NOW()-INTERVAL '1 minute' WHERE id=$1", [row.id]);
      if (['economy', 'games', 'profiles'].includes(category)) {
        const data = category === 'economy' ? {
          balance: 10000,
          inventory: {
            comet: 2
          },
          equipped: 'comet',
          claims: {},
          donated: 0
        } : category === 'games' ? {
          wins: 2,
          attempts: 3,
          ...(['answer', 'hint', 'skip', 'current'].includes(action) ? {
            current: {
              ...makePuzzle('addition'),
              answer: '4'
            }
          } : {})
        } : {
          title: 'Profile',
          public: true,
          bio: 'Hi'
        };
        await pool.query('INSERT INTO prix_member_state(guild_id,user_id,kind,data) VALUES($1,$2,$3,$4)', [guildId, user, category, JSON.stringify(data)]);
      }
      const args = {};
      for (const o of options) args[o.name] = o.type === 'string' ? {
        id: row.id,
        hex: '#865cf6',
        url: 'https://example.com/p.png',
        date: new Date(Date.now() + 86400000).toISOString(),
        'category-id': parent.id,
        code: 'test',
        item: 'comet',
        timezone: 'Asia/Kolkata',
        json: JSON.stringify(template),
        query: 'Test',
        command: 'utility.ping'
      }[o.name] || 'Test text' : o.type === 'integer' ? Math.max(o.min || 0, 1) : o.type === 'boolean' ? true : o.type === 'user' ? {
        id: other,
        bot: false
      } : null;
      if (category === 'games' && action === 'answer') args.text = '4';
      if (category === 'profiles' && action === 'show') delete args.member;
      channel.type = action.startsWith('voice-') ? ChannelType.GuildVoice : ChannelType.GuildText;
      channel.isThread = () => action.startsWith('thread-') && action !== 'thread-create';
      const result = await invoke(category, action, args);
      assert.ok(result, category + '.' + action + ' must reply');
      for (const e of result.embeds ?? []) {
        const data = e.toJSON ? e.toJSON() : e;
        assert.ok((data.description || '').length <= 4096);
      }
    });
  }
  await t.test('Private tasks cannot be read by other members', async () => {
    const row = await createRecord(pool, {
      guild: guildId,
      category: 'tasks',
      owner: user,
      title: 'Private',
      body: 'Secret'
    });
    await assert.rejects(() => invoke('productivity', 'task-show', {
      id: row.id
    }, other), /not found/);
  });
  await t.test('Economy repeated earning and overdrafts fail', async () => {
    await pool.query("DELETE FROM prix_member_state WHERE kind='economy'");
    await invoke('economy', 'daily');
    await assert.rejects(() => invoke('economy', 'daily'), /Next daily/);
    await assert.rejects(() => invoke('economy', 'transfer', {
      amount: 1000,
      member: {
        id: other,
        bot: false
      }
    }), /Not enough/);
    const r = await pool.query("SELECT data FROM prix_member_state WHERE guild_id=$1 AND user_id=$2 AND kind='economy'", [guildId, user]);
    assert.equal(r.rows[0].data.balance, 100);
  });
  await t.test('Staff commands reject ordinary users before writes', async () => {
    await assert.rejects(() => invoke('knowledge', 'create', {
      title: 'forged',
      text: 'forged'
    }, other, none), /Manage Server/);
  });
  await t.test('New tier migration never re-enables a manually blocked command', async () => {
    const repo = createCommercialRepository(pool);
    let c = await repo.getOrCreate();
    c.tiers[0].commandIds = c.tiers[0].commandIds.filter(v => v !== 'economy.daily');
    // Seed historical paid configuration directly: current free mode intentionally blocks tier edits.
    await pool.query("UPDATE commercial_catalog SET catalog=jsonb_set(catalog, '{tiers}', $1::jsonb)", [JSON.stringify(c.tiers)]);
    await db.exec(await readFile(new URL('../database/migrations/008_day5_catalog.sql', import.meta.url), 'utf8'));
    assert.equal((await repo.getOrCreate()).tiers[0].commandIds.includes('economy.daily'), false);
  });
  await db.close();
});
