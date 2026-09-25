/* day4 public.test: existing behavior ko check karne wale tests. Production bot is file ko nahi chalata. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { restrictedChanges, policyFor } from '../src/command-policy.js';
import { publicCatalog, WEBSITE_DEFAULTS } from '../src/public-site.js';
import { DEFAULT_COMMERCIAL_CATALOG } from '../src/commercial-catalog.js';
import { messageTemplateErrors } from '../src/message-validation.js';
import { mergeGuildSettings } from '../src/settings.js';
import { applyMessageTemplate } from '../src/message-template.js';
test('downgraded server can save unchanged nested designs after jsonb reorders keys', () => {
  const policy = {
    features: [],
    limits: {
      minimumCooldown: 1,
      dailyUses: 0
    }
  };
  const before = {
    message: {
      enabled: true,
      title: 'Title',
      fields: [{
        name: 'N',
        value: 'V',
        inline: false
      }]
    }
  };
  const same = {
    message: {
      fields: [{
        inline: false,
        value: 'V',
        name: 'N'
      }],
      title: 'Title',
      enabled: true
    }
  };
  assert.deepEqual(restrictedChanges(before, same, policy), []);
  assert.deepEqual(restrictedChanges(before, {
    message: {
      ...same.message,
      title: 'Changed'
    }
  }, policy), ['message']);
});
test('public catalog excludes inactive tiers, promo secrets and unpublished policies', () => {
  const catalog = structuredClone(DEFAULT_COMMERCIAL_CATALOG);
  catalog.website = {
    ...WEBSITE_DEFAULTS,
    terms: 'Secret draft'
  };
  catalog.promos = [{
    code: 'SECRET20'
  }];
  catalog.tiers[1].active = false;
  const result = publicCatalog(catalog);
  assert.equal(result.tiers.some(t => t.id === 'pro'), false);
  assert.equal(JSON.stringify(result).includes('Secret'), false);
  assert.equal(result.promos, undefined);
  assert.equal(result.tiers[0].free, true);
});
test('expired test entitlements become Free without erasing the saved response', () => {
  const saved = {
    plan: 'PRO',
    planExpiresAt: '2000-01-01T00:00:00.000Z',
    commands: {
      'utility.ping': {
        message: {
          title: 'Keep me'
        }
      }
    }
  };
  const merged = mergeGuildSettings(saved);
  assert.equal(merged.plan, 'FREE');
  assert.equal(merged.commands['utility.ping'].message.title, 'Keep me');
});
test('manual templates reject unsupported keys and unsafe links, and render functional buttons', () => {
  const template = {
    enabled: true,
    content: '',
    title: 'Hello {{username}}',
    description: '{{result}}',
    color: '#7955ef',
    author: '',
    authorIcon: '',
    footer: '',
    footerIcon: '',
    thumbnail: '',
    image: '',
    url: '',
    timestamp: false,
    fields: [],
    buttons: [{
      label: 'Help',
      emoji: '',
      style: 1,
      action: 'help',
      url: ''
    }]
  };
  assert.deepEqual(messageTemplateErrors(template), []);
  assert.ok(messageTemplateErrors({
    ...template,
    unknown: true
  }).length);
  assert.ok(messageTemplateErrors({
    ...template,
    image: 'javascript:bad'
  }).length);
  assert.ok(messageTemplateErrors({
    ...template,
    buttons: [{
      ...template.buttons[0],
      action: 'link',
      url: ''
    }]
  }).length);
  const rendered = applyMessageTemplate({
    content: 'Result retained'
  }, template, {
    username: 'Member'
  });
  assert.equal(rendered.embeds[0].title, 'Hello Member');
  assert.match(rendered.embeds[0].description, /Result retained/);
  assert.equal(rendered.components[0].components[0].custom_id, 'prix:template:help');
  assert.deepEqual(rendered.allowedMentions.parse, []);
});
