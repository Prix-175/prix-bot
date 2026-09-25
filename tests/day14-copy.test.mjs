// Existing database copy upgrade repeat-safe hai aur custom website copy preserve hoti hai.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { PGlite } from '@electric-sql/pglite';
import { WEBSITE_DEFAULTS } from '../shared/src/public-site.js';
import { publicRuntime } from '../shared/src/public-contact.js';

test('Day14 upgrades only built-in saved copy once, without changing plans', async () => {
  const db = new PGlite();
  try {
    await db.exec('CREATE TABLE prix_data_updates (name text primary key); CREATE TABLE commercial_catalog (id boolean primary key, catalog jsonb, version int default 1, updated_at timestamptz default NOW());');
    const original = { tiers: [{ id: 'my-tier', amount: 12345 }], website: {
      headline: 'Your community. A little more extraordinary.',
      description: 'From a warm welcome to a well-run server. Prix brings moderation, roles, tickets and everyday tools together, with controls that feel like yours.'
    }};
    await db.query('INSERT INTO commercial_catalog (id,catalog) VALUES (true,$1)',[JSON.stringify(original)]);
    const migration = await readFile(new URL('../database/migrations/014_day14_copy.sql',import.meta.url),'utf8');
    await db.exec(migration);
    const row = (await db.query('SELECT * FROM commercial_catalog')).rows[0];
    assert.equal(row.catalog.website.headline,WEBSITE_DEFAULTS.headline);
    assert.equal(row.catalog.website.description,WEBSITE_DEFAULTS.description);
    assert.deepEqual(row.catalog.tiers,original.tiers);
    await db.exec(migration);
    assert.equal((await db.query('SELECT version FROM commercial_catalog')).rows[0].version,row.version);
    await db.exec('DELETE FROM prix_data_updates;');
    original.website={headline:'My own title',description:'My own description'};
    await db.query('UPDATE commercial_catalog SET catalog=$1',[JSON.stringify(original)]);
    await db.exec(migration);
    assert.deepEqual((await db.query('SELECT catalog FROM commercial_catalog')).rows[0].catalog,original);
  } finally { await db.close(); }
});
test('contacts publish configured links only and do not publish credentials', () => {
  const config=publicRuntime({ SUPPORT_DISCORD_USER_ID:'123456789012345678',SUPPORT_INSTAGRAM_USERNAME:'@prix_demo',SUPPORT_EMAIL:'help@example.com',BOT_TOKEN:'secret-token',OWNER_ACCESS_KEY:'secret-access' });
  assert.deepEqual(config.contacts.map(c=>c.href),['https://discord.com/users/123456789012345678','https://www.instagram.com/prix_demo/','mailto:help@example.com']);
  assert.ok(!JSON.stringify(config).includes('secret-'));
  assert.deepEqual(publicRuntime({SUPPORT_INSTAGRAM_USERNAME:'javascript:alert(1)',SUPPORT_DISCORD_USER_ID:'https://bad.example'}).contacts,[]);
});
