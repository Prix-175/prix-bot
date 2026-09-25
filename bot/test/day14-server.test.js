// Discord call ke bina prefix/slash server embed ki exact fields verify karta hai.
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildServerEmbed, serverCommand } from '../src/handlers/information/server.js';
import { informationCommand } from '../src/handlers/information/commands.js';
const settings = { accentColor: '#8258ff', prefix: '!', embedFooter: 'Tickets and moderation', modules: {} };
const guild = () => ({
  name: 'Example server', memberCount: 42,
  channels: { cache: new Map([['a', {}], ['b', {}]]) },
  roles: { cache: new Map([['everyone', {}], ['staff', {}]]) },
  iconURL: () => 'https://cdn.discordapp.com/icons/123/logo.png',
  bannerURL: () => 'https://cdn.discordapp.com/banners/123/banner.png'
});
test('server prefix and both slash routes show only the requested server details', async () => {
  const g = guild();
  const expected = (await buildServerEmbed(g, settings)).toJSON();
  assert.equal(expected.title, g.name);
  assert.deepEqual(expected.fields, [
    { name: 'Channels', value: '2', inline: true },
    { name: 'Total roles', value: '2', inline: true },
    { name: 'Total members', value: '42', inline: true }
  ]);
  assert.equal(expected.thumbnail.url, g.iconURL()); assert.equal(expected.image.url, g.bannerURL());
  assert.equal(expected.footer, undefined); assert.equal(expected.description, undefined);
  for (const [handler, prefix] of [[serverCommand,true],[serverCommand,false],[informationCommand,false]]) {
    let reply;
    const target = { guild: g, options: { getSubcommand: () => 'server' }, reply: async p => { reply=p; } };
    await handler[prefix ? 'executePrefix' : 'execute']({ message: target, interaction: target, settings });
    assert.deepEqual(reply.embeds[0].toJSON(), expected);
  }
});
test('server without graphics works and unavailable refresh uses cached details', async () => {
  const g = { ...guild(), iconURL: () => null, bannerURL: () => null, fetch: async () => { throw new Error('offline'); } };
  const result=(await buildServerEmbed(g,settings)).toJSON();
  assert.equal(result.thumbnail,undefined); assert.equal(result.image,undefined);
  await assert.rejects(buildServerEmbed(null,settings), /inside a server/);
});
