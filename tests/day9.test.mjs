/* day9.test: existing behavior ko check karne wale tests. Production bot is file ko nahi chalata. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { PGlite } from '@electric-sql/pglite';
import { readFile, readdir } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { PermissionsBitField, PermissionFlagsBits, Collection, ChannelType } from 'discord.js';
import { day9Commands } from '../bot/src/handlers/shared/interactive-commands.js';
import { DAY9_ROWS, DAY9_CATALOG } from '../shared/src/catalog/interactive.js';
import { COMMAND_CATALOG } from '../shared/src/command-catalog.js';
import { DEFAULT_GUILD_SETTINGS } from '../shared/src/settings.js';
import { DEFAULT_COMMERCIAL_CATALOG } from '../shared/src/commercial-catalog.js';
import { executeCommand } from '../bot/src/handlers/routing/command-execution.js';
import { newRound, GAME_KINDS, winner, botMove } from '../bot/src/handlers/games/rounds.js';
import { gameButtons, handleGameButton } from '../bot/src/handlers/games/buttons.js';
import { burstVerdict } from '../bot/src/handlers/automod/spam-filter.js';
import { releaseTempbans } from '../bot/src/handlers/moderation/tools.js';
import { SHOP } from '../bot/src/handlers/shared/member-records.js';
import { prefixInteraction, resolvePrefix } from '../bot/src/handlers/routing/prefix-router.js';
const g = '222222222222222222',
  u = '333333333333333333',
  other = '444444444444444444',
  ch = '555555555555555555';
test('Day9 workflows persist results and enforce access', async t => {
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
  t.after(() => db.close());
  for (const file of (await readdir(new URL('../database/migrations/', import.meta.url))).sort()) await db.exec(await readFile(new URL('../database/migrations/' + file, import.meta.url), 'utf8'));
  const all = new PermissionsBitField(PermissionFlagsBits.Administrator),
    none = new PermissionsBitField(0n),
    bans = new Map();
  let deleted = 0,
    cloned = 0,
    nickname;
  const channel = {
    id: ch,
    guildId: g,
    type: ChannelType.GuildText,
    rawPosition: 1,
    name: 'general',
    permissionsFor: () => all,
    isTextBased: () => true,
    send: async data => ({
      id: randomUUID(),
      data
    }),
    permissionOverwrites: {
      cache: new Map(),
      edit: async () => {}
    },
    delete: async () => {
      deleted++;
    },
    clone: async () => {
      cloned++;
      return {
        ...channel,
        id: '777777777777777777',
        setPosition: async () => {}
      };
    }
  };
  const member = id => ({
    id,
    user: {
      id,
      username: 'Tester',
      bot: false
    },
    permissions: all,
    manageable: true,
    bannable: true,
    roles: {
      cache: new Collection(),
      highest: {
        comparePositionTo: () => 1
      }
    },
    setNickname: async value => {
      nickname = value;
    },
    ban: async data => {
      bans.set(id, {
        reason: data.reason
      });
    }
  });
  const guild = {
    id: g,
    name: 'Fixture',
    ownerId: u,
    channels: {
      cache: new Map([[ch, channel]]),
      fetch: async id => id ? channel : new Map([[ch, channel]])
    },
    members: {
      me: {
        ...member('888888888888888888'),
        permissions: all
      },
      fetch: async id => member(id),
      unban: async id => bans.delete(id)
    },
    bans: {
      fetch: async id => {
        if (!bans.has(id)) throw Object.assign(new Error('Unknown Ban'), {
          code: 10026
        });
        return bans.get(id);
      }
    }
  };
  const settings = {
    ...structuredClone(DEFAULT_GUILD_SETTINGS),
    guildId: g,
    plan: 'FREE',
    version: 1
  };
  const catalog = structuredClone(DEFAULT_COMMERCIAL_CATALOG);
  const services = {
    settingsCache: {
      get: async () => settings
    },
    registry: {
      get: name => day9Commands.find(c => c.data.name === name)
    },
    database: {
      pool
    },
    client: {
      guilds: {
        fetch: async () => guild
      }
    },
    commercialCache: {
      get: async () => catalog,
      allows: async (plan, id) => catalog.tiers.find(v => v.code === plan)?.commandIds.includes(id)
    },
    cooldowns: {
      consume: () => ({
        allowed: true
      })
    }
  };
  const put = (user, kind, data) => pool.query('INSERT INTO prix_member_state(guild_id,user_id,kind,data) VALUES($1,$2,$3,$4) ON CONFLICT(guild_id,user_id,kind) DO UPDATE SET data=$4', [g, user, kind, JSON.stringify(data)]);
  const get = async (user, kind) => (await pool.query('SELECT data FROM prix_member_state WHERE guild_id=$1 AND user_id=$2 AND kind=$3', [g, user, kind])).rows[0]?.data;
  async function invoke(group, action, args = {}, user = u, permissions = all) {
    let response;
    const i = {
      id: randomUUID(),
      guildId: g,
      guild,
      channelId: ch,
      channel,
      user: {
        id: user,
        username: 'Tester'
      },
      member: member(user),
      memberPermissions: permissions,
      deferred: false,
      replied: false,
      options: {
        getSubcommand: () => action,
        getString: n => args[n] ?? null,
        getInteger: n => args[n] ?? null,
        getBoolean: n => args[n] ?? null,
        getUser: n => args[n] ?? null,
        getMember: n => args[n] ? member(args[n].id) : null
      },
      async deferReply() {
        i.deferred = true;
      },
      async reply(v) {
        response = v;
        i.replied = true;
      },
      async editReply(v) {
        response = v;
        i.replied = true;
      }
    };
    await executeCommand({
      command: day9Commands.find(v => v.data.name === group),
      interaction: i,
      settings,
      services,
      requestId: randomUUID()
    });
    return response;
  }
  const originalFetch = globalThis.fetch;
  globalThis.fetch = async url => {
    assert.match(String(url), /^https:\/\/api\.waifu\.pics\/sfw\//);
    return Response.json({
      url: 'https://i.waifu.pics/example.gif'
    });
  };
  t.after(() => {
    globalThis.fetch = originalFetch;
  });
  const baseAccount = () => ({
    balance: 100000,
    inventory: Object.fromEntries(SHOP.map(v => [v.id, 40])),
    location: 'forest',
    quest: {
      day: new Date().toISOString().slice(0, 10),
      count: 5,
      claimed: false
    }
  });
  for (const [group, rows] of Object.entries(DAY9_ROWS)) for (const [action] of rows) await t.test(group + '.' + action, async () => {
    await db.exec('DELETE FROM prix_member_state;DELETE FROM prix9_listings;DELETE FROM prix9_tempbans;');
    bans.clear();
    await put(u, 'economy', baseAccount());
    await put(other, 'economy', baseAccount());
    const args = {
      year: 2026,
      month: 9,
      date: '2026-09-27T12:00:00Z',
      zone: 'Asia/Kolkata',
      to: 'test@example.com',
      subject: 'Hello',
      body: 'Draft only',
      name: 'Tester',
      query: 'wood',
      text: 'galaxy',
      item: ['craft', 'salvage'].includes(action) ? 'compass' : 'wood',
      quantity: 1,
      price: 50,
      amount: 20,
      member: {
        id: other,
        bot: false
      },
      mode: 'single',
      location: 'coast',
      minutes: 1,
      reason: 'Fixture',
      messages: 6,
      seconds: 5,
      action: 'preview',
      square: 1,
      choice: 'rock',
      letter: 'g'
    };
    if (group === 'react') {
      delete args.member;
    }
    if (group === 'expedition') {
      const d = baseAccount();
      if (action === 'fish') d.location = 'coast';
      if (action === 'mine') d.location = 'cavern';
      await put(u, 'economy', d);
    }
    if (group === 'market' && ['buy-listing', 'cancel-listing'].includes(action)) {
      args.id = randomUUID();
      await pool.query('INSERT INTO prix9_listings(id,guild_id,seller_id,item,quantity,price) VALUES($1,$2,$3,$4,1,50)', [args.id, g, action === 'buy-listing' ? other : u, 'wood']);
    }
    if (group === 'play' && !GAME_KINDS.includes(action)) {
      const kind = action === 'move' ? 'xo' : action === 'choose' ? 'rps' : action === 'tap' ? 'first-tap' : 'word';
      const r = newRound(kind, action === 'join' ? 'multi' : 'single', u, Date.now() - 5000);
      r.answer = 'galaxy';
      await put(ch, 'arcade', {
        round: r
      });
    }
    if (action === 'channel-nuke') {
      await invoke('modtools', 'channel-nuke-preview');
      args.confirm = (await get(u, 'nuke-preview')).token;
    }
    if (action === 'cancel-tempban') {
      args.id = randomUUID();
      await pool.query("INSERT INTO prix9_tempbans(id,guild_id,user_id,actor_id,marker,expires_at,state) VALUES($1,$2,$3,$4,'test',now(),'active')", [args.id, g, other, u]);
      args.id = "#"+(await pool.query("SELECT short_id FROM prix9_tempbans WHERE id=$1",[args.id])).rows[0].short_id;
    }
    const result = await invoke(group, action, args);
    assert.ok(result, group + '.' + action + ' must reply');
    for (const embed of result.embeds ?? []) assert.ok(embed.toJSON().description?.length <= 4096);
  });
  await t.test('Marketplace prevents repeated sale, overdrafts and cross-server listing reads', async () => {
    await db.exec('DELETE FROM prix_member_state;DELETE FROM prix9_listings;');
    await put(u, 'economy', {
      balance: 100,
      inventory: {
        wood: 2
      }
    });
    await put(other, 'economy', {
      balance: 200,
      inventory: {}
    });
    await invoke('market', 'offer', {
      item: 'wood',
      price: 25,
      quantity: 2
    });
    const listing = (await pool.query('SELECT * FROM prix9_listings')).rows[0];
    assert.equal((await get(u, 'economy')).inventory.wood, 0);
    await invoke('market', 'buy-listing', {
      id: '#'+listing.short_id
    }, other);
    assert.equal((await get(other, 'economy')).inventory.wood, 2);
    assert.equal((await get(other, 'economy')).balance, 150);
    assert.equal((await get(u, 'economy')).balance, 150);
    await assert.rejects(() => invoke('market', 'buy-listing', {
      id: '#'+listing.short_id
    }, other), /not found/);
    await assert.rejects(() => invoke('market', 'buy', {
      item: 'trophy',
      quantity: 1
    }), /Insufficient/);
    assert.equal((await get(u, 'economy')).balance, 150);
    await pool.query("UPDATE prix9_listings SET guild_id='999999999999999999',state='open' WHERE id=$1", [listing.id]);
    await assert.rejects(() => invoke('market', 'buy-listing', {
      id: '#'+listing.short_id
    }, other), /not found/);
  });
  await t.test('Gathering cooldown and daily quest survive fresh contexts; recipes roll back on missing materials', async () => {
    await put(u, 'economy', {
      balance: 0,
      inventory: {},
      location: 'forest'
    });
    await invoke('expedition', 'hunt');
    await assert.rejects(() => invoke('expedition', 'hunt'), /60 seconds/);
    await put(u, 'economy', {
      balance: 0,
      inventory: {
        wood: 4,
        ore: 0
      },
      quest: {
        day: new Date().toISOString().slice(0, 10),
        count: 5
      }
    });
    await assert.rejects(() => invoke('market', 'craft', {
      item: 'compass'
    }), /Insufficient/);
    assert.equal((await get(u, 'economy')).inventory.wood, 4);
    await invoke('expedition', 'claim');
    await assert.rejects(() => invoke('expedition', 'claim'), /only once/);
    assert.equal((await get(u, 'economy')).balance, 50);
  });
  await t.test('Multiplayer joining, turns, answer limits and no duplicate scoring', async () => {
    const r = newRound('number', 'multi', u, Date.now() - 5000);
    r.answer = '50';
    await put(ch, 'arcade', {
      round: r
    });
    await assert.rejects(() => invoke('play', 'answer', {
      text: '50'
    }, other), /Join first/);
    await invoke('play', 'join', {}, other);
    await invoke('play', 'answer', {
      text: '50'
    }, other);
    assert.equal((await get(other, 'arcade-score')).wins, 1);
    await assert.rejects(() => invoke('play', 'answer', {
      text: '50'
    }, other), /No active/);
    const xo = newRound('xo', 'multi', u, Date.now() - 5000);
    xo.players = [u, other];
    await put(ch, 'arcade', {
      round: xo
    });
    await assert.rejects(() => invoke('play', 'move', {
      square: 1
    }, other), /other player/);
    await invoke('play', 'move', {
      square: 1
    });
    assert.equal((await get(ch, 'arcade')).round.board[0], 'X');
    const word = newRound('number', 'multi', u, Date.now() - 5000);
    word.players = [u, other];
    word.attempts[u] = 9;
    word.answer = '50';
    await put(ch, 'arcade', {
      round: word
    });
    await invoke('play', 'answer', {
      text: '1'
    });
    await assert.rejects(() => invoke('play', 'answer', {
      text: '50'
    }), /attempts are used/);
  });
  await t.test('RPS keeps first choice hidden and reveals after both moves', async () => {
    const r = newRound('rps', 'multi', u, Date.now() - 5000);
    r.players = [u, other];
    await put(ch, 'arcade', {
      round: r
    });
    const first = await invoke('play', 'choose', {
      choice: 'rock'
    });
    assert.doesNotMatch(JSON.stringify(first), /rock/);
    await invoke('play', 'choose', {
      choice: 'scissors'
    }, other);
    assert.equal((await get(ch, 'arcade')).round.done, true);
  });
  await t.test('Consent, module switches and staff checks stay enforced', async () => {
    await invoke('react', 'optout', {}, other);
    await assert.rejects(() => invoke('react', 'hug', {
      member: {
        id: other
      }
    }), /not enabled/);
    await assert.rejects(() => invoke('modtools', 'tempban', {
      member: {
        id: other
      },
      minutes: 1,
      reason: 'No'
    }, other, none), /Ban Members/);
    await assert.rejects(() => invoke('modtools', 'channel-nuke-preview', {}, other, all), /owner/);
    settings.modules.economy = false;
    await assert.rejects(() => invoke('market', 'balance'), /OFF/);
    settings.modules.economy = true;
  });
  await t.test('Temporary ban release checks its own reason marker and recovers pending intent', async () => {
    await db.exec('DELETE FROM prix9_tempbans;');
    bans.clear();
    await invoke('modtools', 'tempban', {
      member: {
        id: other
      },
      minutes: 1,
      reason: 'Testing'
    });
    await pool.query("UPDATE prix9_tempbans SET state='pending',created_at=now()-interval '1 minute',expires_at=now()-interval '1 minute'");
    await releaseTempbans(services);
    assert.equal(bans.has(other), false);
    await invoke('modtools', 'tempban', {
      member: {
        id: other
      },
      minutes: 1,
      reason: 'Testing'
    });
    bans.set(other, {
      reason: 'Manual permanent ban'
    });
    await pool.query("UPDATE prix9_tempbans SET expires_at=now()-interval '1 minute'");
    await releaseTempbans(services);
    assert.equal(bans.has(other), true);
  });
  await t.test('Nuke preview cannot be reused, wrong token cannot delete; lockdown snapshot restores', async () => {
    const before = deleted;
    await invoke('modtools', 'channel-nuke-preview');
    await assert.rejects(() => invoke('modtools', 'channel-nuke', {
      confirm: 'wrong'
    }), /token/);
    assert.equal(deleted, before);
    const code = (await get(u, 'nuke-preview')).token;
    await invoke('modtools', 'channel-nuke', {
      confirm: code
    });
    assert.equal(deleted, before + 1);
    await assert.rejects(() => invoke('modtools', 'channel-nuke', {
      confirm: code
    }), /token/);
    await invoke('modtools', 'server-lockdown', {
      action: 'preview'
    });
    const lock = (await get(g, 'lockdown')).token;
    await invoke('modtools', 'server-lockdown', {
      action: 'lock',
      confirm: lock
    });
    assert.equal(Object.keys((await get(g, 'lockdown')).channels).length, 1);
    await invoke('modtools', 'server-lockdown', {
      action: 'restore'
    });
    assert.deepEqual(await get(g, 'lockdown'), {});
  });
  await t.test('Game buttons check round identity and command entitlement before mutating', async () => {
    const r = newRound('first-tap', 'multi', u, Date.now() - 5000);
    r.players = [u, other];
    await put(ch, 'arcade', {
      round: r
    });
    const controls = gameButtons(r);
    assert.ok(controls.flatMap(v => v.components).some(b => b.label === 'TAP'));
    let reply;
    const button = {
      id: randomUUID(),
      customId: `prix9:game:${randomUUID()}:tap`,
      guildId: g,
      guild,
      channelId: ch,
      channel,
      user: {
        id: u
      },
      member: member(u),
      memberPermissions: all,
      deferred: false,
      replied: false,
      async deferReply() {
        this.deferred = true;
      },
      async reply(v) {
        reply = v;
      },
      async editReply(v) {
        reply = v;
      }
    };
    await assert.rejects(() => handleGameButton(button, services), /expired/);
    assert.equal((await get(ch, 'arcade')).round.done, false);
    button.customId = `prix9:game:${r.id}:tap`;
    settings.commands['games.play-first-tap'] = {
      enabled: false
    };
    await assert.rejects(() => handleGameButton(button, services), /unavailable/);
    delete settings.commands['games.play-first-tap'];
    await handleGameButton(button, services);
    assert.equal((await get(ch, 'arcade')).round.done, true);
    assert.ok(reply);
    await assert.rejects(() => handleGameButton(button, services), /No active/);
  });
  await t.test('Economy prefix results stay in the server; short game aliases route correctly', async () => {
    let server = 0,
      dm = 0;
    const msg = {
      guildId: g,
      guild,
      channelId: ch,
      channel,
      author: {
        id: u,
        send: async () => {
          dm++;
        }
      },
      member: member(u),
      reply: async () => {
        server++;
        return {
          edit: async () => {}
        };
      }
    };
    const route = resolvePrefix('economy balance', {
        prefix: '!'
      }),
      i = await prefixInteraction(msg, route.definition, []);
    await i.reply({
      content: 'balance'
    });
    assert.equal(server, 1);
    assert.equal(dm, 0);
    assert.equal(resolvePrefix('rps multi').definition.id, 'games.play-rps');
  });
});
test('XO and rolling burst detection handle boundaries', () => {
  assert.equal(winner(['X', 'X', 'X', null, null, null, null, null, null]), 'X');
  assert.equal(botMove(['X', 'X', null, null, 'O', null, null, null, null]), 2);
  let rows = [];
  for (let n = 0; n < 3; n++) {
    const r = burstVerdict(rows, 'hello', {
      enabled: true,
      limit: 3,
      seconds: 5
    }, 1000 + n);
    assert.equal(r.reason, null);
    rows = r.rows;
  }
  assert.equal(burstVerdict(rows, 'hi', {
    enabled: true,
    limit: 3,
    seconds: 5
  }, 1004).reason, 'message burst');
  assert.equal(burstVerdict(rows, 'hi', {
    enabled: true,
    limit: 3,
    seconds: 5
  }, 7000).reason, null);
  assert.equal(burstVerdict(rows, 'hello', {
    duplicates: true,
    seconds: 5
  }, 1004).reason, 'repeated message');
});
