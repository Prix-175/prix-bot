/* day7 help.test: existing behavior ko check karne wale tests. Production bot is file ko nahi chalata. */
import { COMMAND_OPTIONS } from '../../shared/src/command-options.js';
import { commandUsage } from '../../shared/src/command-help.js';
import test from 'node:test';
import assert from 'node:assert/strict';
import { home, helpCommand, handleHelpMenu, commandDetails, searchPayload, HELP_COMMAND_ID } from '../src/handlers/information/help.js';
import { prefixInput, resolvePrefix } from '../src/handlers/routing/prefix-router.js';
import { COMMAND_CATALOG, COMMAND_CATEGORIES, searchCommands } from '../../shared/src/command-catalog.js';
import { DEFAULT_GUILD_SETTINGS } from '../../shared/src/settings.js';
import { DEFAULT_COMMERCIAL_CATALOG } from '../../shared/src/commercial-catalog.js';
const settings = {
    ...structuredClone(DEFAULT_GUILD_SETTINGS),
    prefix: 'p!'
  },
  services = {
    commercialCache: {
      get: async () => DEFAULT_COMMERCIAL_CATALOG
    }
  };
function validate(payload) {
  const embeds = payload.embeds.map(e => e.toJSON());
  let total = 0;
  for (const e of embeds) {
    total += (e.title ?? '').length + (e.description ?? '').length + (e.footer?.text ?? '').length + (e.author?.name ?? '').length;
    assert.ok((e.description ?? '').length <= 4096);
    assert.ok((e.fields ?? []).length <= 25);
    for (const f of e.fields ?? []) {
      assert.ok(f.name.length <= 256);
      assert.ok(f.value.length <= 1024);
      total += f.name.length + f.value.length;
    }
  }
  assert.ok(total <= 6000, 'Discord aggregate embed limit: ' + total);
  for (const row of payload.components ?? []) row.toJSON();
}
test('All help pages fit Discord limits and expose the whole catalog', async () => {
  for (const id of [undefined, ...COMMAND_CATEGORIES.map(c => c.id)]) {
    const count = id ? COMMAND_CATALOG.filter(c => c.category === id).length : COMMAND_CATEGORIES.length,
      size = id ? 6 : 12;
    let shown = 0;
    for (let page = 0; page < Math.ceil(count / size); page++) {
      const payload = await home(settings, services, id, page);
      validate(payload);
      shown += payload.embeds[0].toJSON().fields.length;
    }
    assert.equal(shown, count);
  }
});
test('Universal !help accepts search but does not hijack other prefixes', () => {
  for (const input of ['!help', '!HELP roles', '!commands', 'p!help']) assert.equal(resolvePrefix(prefixInput(input, 'p!')).commandName, 'help');
  assert.equal(prefixInput('!helper', 'p!'), null);
  assert.equal(prefixInput('!ban', 'p!'), null);
  assert.equal(prefixInput('p!role create', 'p!'), 'role create');
});
test('Help button acknowledges before loading the catalog', async () => {
  let acknowledged = false,
    result;
  const handled = await handleHelpMenu({
    customId: 'prix:help:page:roles:2',
    deferUpdate: async () => {
      acknowledged = true;
    },
    editReply: async p => {
      result = p;
    }
  }, settings, {
    commercialCache: {
      get: async () => {
        assert.ok(acknowledged);
        return DEFAULT_COMMERCIAL_CATALOG;
      }
    }
  });
  assert.ok(handled);
  validate(result);
  assert.equal(result.ephemeral, undefined);
});
test('Prefix help has a plain-text fallback without Embed Links', async () => {
  let result;
  await helpCommand.executePrefix({
    message: {
      guild: {
        members: {
          me: {}
        }
      },
      channel: {
        permissionsFor: () => ({
          has: () => false
        })
      },
      reply: async p => {
        result = p;
      }
    },
    args: [],
    settings,
    services
  });
  assert.ok(result.content.includes('Command Center'));
  assert.ok(result.content.length <= 2000);
  assert.deepEqual(result.allowedMentions.parse, []);
});
test('Day11 all command details include every registered option, with no cut-off usage', async () => {
  for (const command of COMMAND_CATALOG) {
    const result = await commandDetails(settings, services, command);
    validate(result);
    const fields = result.embeds[0].toJSON().fields;
    assert.equal(fields.find(f => f.name === 'How to use').value, '`' + commandUsage(command) + '`', command.id);
    const argumentsText = fields.filter(f => f.name.startsWith('Arguments')).map(f => f.value).join('\n');
    for (const option of COMMAND_OPTIONS[command.id] ?? []) assert.ok(argumentsText.includes('**' + option.name + '**'), command.id + ':' + option.name);
  }
});
test('Day11 search keeps every result, and Next retains the search query', async () => {
  const expected = searchCommands('show', COMMAND_CATALOG.length);
  assert.ok(expected.length > 15);
  const seen = [];
  let last;
  for (let page = 0; page < Math.ceil(expected.length / 6); page++) {
    const result = await searchPayload(settings, services, 'show', page, true);
    validate(result);
    last = result;
    const options = result.components.find(row => row.toJSON().components[0].custom_id === HELP_COMMAND_ID).toJSON().components[0].options;
    seen.push(...options.map(option => option.value));
    for (const field of result.embeds[0].toJSON().fields) assert.ok(field.value.includes('**How to use:**'));
  }
  assert.deepEqual(seen, expected.map(c => c.id));
  let updated;
  const first = await searchPayload(settings, services, 'show', 0, true);
  await handleHelpMenu({
    customId: 'prix:help:search:1',
    message: {
      embeds: [first.embeds[0].toJSON()]
    },
    deferUpdate: async () => {},
    editReply: async p => {
      updated = p;
    }
  }, settings, services);
  assert.equal(updated.embeds[0].toJSON().title, 'Help search • show');
  assert.deepEqual(updated.embeds[0].toJSON().fields, (await searchPayload(settings, services, 'show', 1, true)).embeds[0].toJSON().fields);
});
test('Day11 selection opens full detail and shortcuts match the real prefix routes', async () => {
  let updated;
  await handleHelpMenu({
    customId: HELP_COMMAND_ID,
    values: ['roles.create'],
    deferUpdate: async () => {},
    editReply: async p => {
      updated = p;
    }
  }, settings, services);
  assert.ok(updated.embeds[0].toJSON().fields.find(f => f.name === 'How to use').value.includes('permissions:'));
  assert.match((await searchPayload(settings, services, 'rps')).embeds[0].toJSON().title, /play rps/);
  assert.match((await searchPayload(settings, services, 'p!role create')).embeds[0].toJSON().title, /roles create/);
});
test('Day11 no-embed fallback retains all page instructions', async () => {
  let result;
  const message = {
    guild: {
      members: {
        me: {}
      }
    },
    channel: {
      permissionsFor: () => ({
        has: p => p === 32768n
      })
    },
    reply: async p => {
      result = p;
    }
  };
  await helpCommand.executePrefix({
    message,
    args: ['roles'],
    settings,
    services
  });
  const fullText = result.files?.[0]?.attachment.toString() ?? result.content;
  for (const field of (await home(settings, services, 'roles')).embeds[0].toJSON().fields) {
    assert.ok(fullText.includes(field.name));
    assert.ok(fullText.includes(field.value));
  }
  assert.ok(fullText.includes('Prefix example:'));
  assert.ok(result.content.length <= 2000);
});
