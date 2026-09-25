/* day11 polls.test: existing behavior ko check karne wale tests. Production bot is file ko nahi chalata. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { PGlite } from '@electric-sql/pglite';
import { readFile, readdir } from 'node:fs/promises';
import { parsePollOptions, POLL_OPTIONS_MAX_LENGTH } from '../shared/src/poll-options.js';
import { COMMANDS_BY_ID } from '../shared/src/command-catalog.js';
import { communityCommands } from '../bot/src/handlers/shared/community-commands.js';
import { prefixInteraction, parseArguments, resolvePrefix, tokenize } from '../bot/src/handlers/routing/prefix-router.js';
import { DEFAULT_GUILD_SETTINGS } from '../shared/src/settings.js';
test('Day11 poll labels accept single characters, yes/no and long text; invalid lists are explicit', () => {
  for (const text of ['Yes,No', 'Yes No', 'Yes|No', 'Yes\r\nNo']) assert.deepEqual(parsePollOptions(text), ['Yes', 'No']);
  for (const text of ['Y,N', 'Y N', 'Y|N']) assert.deepEqual(parsePollOptions(text), ['Y', 'N']);
  assert.deepEqual(parsePollOptions('This weekend | Next weekend'), ['This weekend', 'Next weekend']);
  assert.equal(parsePollOptions('a'.repeat(151) + ',B')[0].length, 151);
  for (const text of ['', 'A', 'A,', ',B', 'A,,B', 'A,a', Array.from({
    length: 11
  }, (_, i) => String(i)).join(','), 'a'.repeat(POLL_OPTIONS_MAX_LENGTH) + ',B']) assert.throws(() => parsePollOptions(text));
  const definition = COMMANDS_BY_ID['polls.create'];
  assert.equal(resolvePrefix('poll create').definition.id, 'polls.create');
  assert.equal(parseArguments(definition, tokenize('question:"Start?" options:"Yes No"')).options, 'Yes No');
  const slash = communityCommands.find(c => c.moduleKey === 'polls').data.toJSON();
  for (const name of ['create', 'options']) {
    const option = slash.options.find(s => s.name === name).options.find(o => o.name === 'options');
    assert.equal(option.min_length, 1);
    assert.equal(option.max_length, POLL_OPTIONS_MAX_LENGTH);
  }
});
test('Day11 poll create/edit/vote/results work through prefix and slash with PostgreSQL', async t => {
  const db = new PGlite();
  await db.waitReady;
  t.after(() => db.close());
  for (const name of (await readdir(new URL('../database/migrations/', import.meta.url))).sort()) await db.exec(await readFile(new URL('../database/migrations/' + name, import.meta.url), 'utf8'));
  const pool = {
    async query(sql, args) {
      const r = await db.query(sql, args);
      return {
        ...r,
        rowCount: r.affectedRows || r.rows.length
      };
    },
    async connect() {
      return {
        ...pool,
        release() {}
      };
    }
  };
  const guild = '222222222222222222',
    user = '333333333333333333';
  const command = communityCommands.find(c => c.moduleKey === 'polls'),
    services = {
      database: {
        pool
      }
    },
    settings = structuredClone(DEFAULT_GUILD_SETTINGS);
  const invoke = async (action, args) => {
    let result;
    await command.execute({
      settings,
      services,
      interaction: {
        guildId: guild,
        user: {
          id: user
        },
        memberPermissions: {
          has: () => true
        },
        options: {
          getSubcommand: () => action,
          getString: n => args[n] ?? null,
          getInteger: n => args[n] ?? null
        },
        reply: async p => {
          result = p;
        }
      }
    });
    return result;
  };
  let prefixOutput;
  const message = {
    guildId: guild,
    guild: {
      id: guild
    },
    author: {
      id: user
    },
    member: {
      permissions: {
        has: () => true
      }
    },
    reply: async p => {
      prefixOutput = p;
      return {
        edit: async () => {}
      };
    }
  };
  const i = await prefixInteraction(message, COMMANDS_BY_ID['polls.create'], tokenize('question:"Ready?" options:"Yes No"'));
  await command.execute({
    interaction: i,
    settings,
    services
  });
  assert.ok(prefixOutput.embeds[0].toJSON().description.includes('1. Yes\n2. No'));
  let row = (await pool.query("SELECT * FROM community_records WHERE guild_id=$1 AND category='polls'", [guild])).rows[0];
  assert.deepEqual(row.data.options, ['Yes', 'No']);
  await invoke('options', {
    id: row.id,
    options: 'Y,N'
  });
  const long = 'a'.repeat(151);
  await invoke('options', {
    id: row.id,
    options: long + ',N'
  });
  await invoke('vote', {
    id: row.id,
    choice: 1
  });
  const results = await invoke('results', {
    id: row.id
  });
  assert.ok(results.embeds[0].toJSON().description.includes(long + ' — 1'));
  await assert.rejects(() => invoke('options', {
    id: row.id,
    options: 'A,B'
  }), /after votes/);
  const created = await invoke('create', {
    question: 'Long poll',
    options: 'b'.repeat(3498) + ',Z'
  });
  assert.ok(created.embeds[0].toJSON().description.includes('b'.repeat(3498)));
  assert.ok(created.embeds[0].toJSON().description.length <= 4096);
  const before = (await pool.query("SELECT * FROM community_records WHERE category='polls'")).rowCount;
  await assert.rejects(() => invoke('create', {
    question: 'Invalid',
    options: 'A,,B'
  }), /non-empty/);
  assert.equal((await pool.query("SELECT * FROM community_records WHERE category='polls'")).rowCount, before);
});
