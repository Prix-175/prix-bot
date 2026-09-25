/* day12.test: existing behavior ko check karne wale tests. Production bot is file ko nahi chalata. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { PermissionsBitField, PermissionFlagsBits } from 'discord.js';
import { enforceCatalogPermission } from '../src/handlers/routing/command-permissions.js';
import { betaSetupPayload, handleBetaButton } from '../src/handlers/management/beta-notice.js';
import { mergeGuildSettings } from '../../shared/src/settings.js';
import { COMMANDS_BY_ID } from '../../shared/src/command-catalog.js';
import { parseArguments, tokenize, resolvePrefix } from '../src/handlers/routing/prefix-router.js';
import { publicRuntime } from '../../shared/src/public-contact.js';
const user = '123456789012345678',
  other = '223456789012345678';
test('catalog permissions reject a missing moderation permission before handler work', () => {
  const i = {
    user: {
      id: user
    },
    guild: {
      ownerId: other
    },
    memberPermissions: new PermissionsBitField(),
    member: {
      roles: {
        cache: new Map()
      }
    }
  };
  assert.throws(() => enforceCatalogPermission(i, mergeGuildSettings({}), 'moderation.ban'), /Ban Members/);
  i.memberPermissions.add(PermissionFlagsBits.BanMembers);
  assert.doesNotThrow(() => enforceCatalogPermission(i, mergeGuildSettings({}), 'moderation.ban'));
});
test('beta setup is actionable, owner-bound, and never emits secret config', async () => {
  const source = {
    SUPPORT_DISCORD_USER_ID: other,
    SUPPORT_INSTAGRAM_USERNAME: 'prix_demo',
    SUPPORT_EMAIL: 'support@example.com',
    PUBLIC_WEBSITE_URL: 'https://prix.example',
    BOT_TOKEN: 'not-public',
    OWNER_USER_ID: user
  };
  const payload = betaSetupPayload({
    userId: user,
    source
  });
  assert.match(payload.embeds[0].data.description, /beta version/);
  assert.equal(payload.components[0].components[0].data.label, 'Ignore');
  assert.ok(!JSON.stringify(publicRuntime(source)).includes('not-public'));
  let updated, reply;
  const i = {
    customId: `prix:beta:contact:${user}`,
    user: {
      id: other
    },
    update: async p => updated = p,
    reply: async p => reply = p
  };
  assert.equal(await handleBetaButton(i, source), true);
  assert.equal(updated, undefined);
  assert.equal(reply.ephemeral, true);
  i.user.id = user;
  await handleBetaButton(i, source);
  assert.match(updated.embeds[0].data.description, /support@example.com/);
  const urls = updated.components[0].components.map(c => c.data.url).filter(Boolean);
  assert.ok(urls.some(u => u === 'https://discord.com/users/' + other));
  assert.ok(urls.every(u => u.startsWith('https://')));
  i.customId = `prix:beta:ignore:${user}`;
  await handleBetaButton(i, source);
  assert.match(updated.content, /dismissed/);
});
test('prefix missing arguments are specific and role option aliases parse', () => {
  assert.throws(() => parseArguments(COMMANDS_BY_ID['reminders.add'], []), e => e.message.includes('!help reminders add') && !e.message.includes('VIP Members'));
  const role = parseArguments(COMMANDS_BY_ID['roles.create'], tokenize('name:Sub-mod colour:#7855ef perm:ManageMessages'));
  assert.equal(role.permissions, 'ManageMessages');
  assert.equal(role.color, '#7855ef');
  assert.equal(resolvePrefix('setup').commandName, 'setup');
});
