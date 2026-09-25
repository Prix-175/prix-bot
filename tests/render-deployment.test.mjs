import test from 'node:test';
import assert from 'node:assert/strict';
import {PGlite} from '@electric-sql/pglite';
import {readMigrations,applyMigrations,schemaReady} from '../shared/src/deployment/schema.js';
import {configureRenderDashboard} from '../shared/src/deployment/dashboard-env.js';
import {loadConfig} from '../backend/src/config/environment.js';
const dummy = () => ({RENDER_EXTERNAL_HOSTNAME:'prix-example.onrender.com',PRIX_API_HOSTPORT:'prix-api:3100',PRIX_DASHBOARD_API_KEY:'k'.repeat(40),OWNER_SESSION_SECRET:'s'.repeat(40),DISCORD_CLIENT_SECRET:'d'.repeat(30),BOT_TOKEN:'t'.repeat(40),CLIENT_ID:'123456789012345678',OWNER_USER_ID:'223456789012345678'});
test('Render derives canonical HTTPS callback and private API; explicit domain works',()=>{
 const e=configureRenderDashboard(dummy());
 assert.equal(e.DISCORD_REDIRECT_URI,'https://prix-example.onrender.com/api/auth/callback');
 assert.equal(e.PRIX_API_URL,'http://prix-api:3100');
 assert.equal(e.ENABLE_LOCAL_OWNER_ACCESS,'false');
 assert.equal(configureRenderDashboard({...dummy(),PUBLIC_WEBSITE_URL:'https://prix.example'}).DISCORD_REDIRECT_URI,'https://prix.example/api/auth/callback');
});
test('Render rejects unsafe or inconsistent dashboard config',()=>{
 for(const extra of [{PUBLIC_WEBSITE_URL:'http://example.com'},{DISCORD_REDIRECT_URI:'https://other.example/callback'},{OWNER_SESSION_SECRET:'short'},{PRIX_API_HOSTPORT:'host:3100/path'},{OWNER_USER_ID:''}]) assert.throws(()=>configureRenderDashboard({...dummy(),...extra}));
});
test('API supports Render PORT without changing explicit/local port',()=>{
 const e={DATABASE_URL:'postgresql://localhost/prix',DASHBOARD_API_KEY:'k'.repeat(40)};
 assert.equal(loadConfig({...e,PORT:'10000'}).API_PORT,10000);
 assert.equal(loadConfig({...e,PORT:'10000',API_PORT:'3100'}).API_PORT,3100);
 assert.equal(loadConfig(e).API_PORT,3100);
});
test('All SQL migrations apply, repeat safely, preserve records and reject changed files',async()=>{
 const db=new PGlite();await db.waitReady;
 // PGlite has no competing processes. Exercise SQL transactions and ledger here;
 // PostgreSQL's advisory lock implementation is left to the managed database.
 const client={query:async(sql,args)=>{
   if (/^SELECT pg_advisory_(?:un)?lock/.test(sql)) return {rows:[]};
   if (args) return db.query(sql,args);
   const results=await db.exec(sql);return results.at(-1)??{rows:[]};
 }};
 try {
   const migrations=await readMigrations(new URL('../database/migrations/',import.meta.url));
   assert.equal(await schemaReady(client,migrations),false);
   await applyMigrations(client,migrations,()=>{});
   assert.equal(await schemaReady(client,migrations),true);
   await db.query("INSERT INTO guild_settings(guild_id,settings) VALUES($1,$2)",['123456789012345678',JSON.stringify({prefix:'?test'})]);
   await applyMigrations(client,migrations,()=>{});
   assert.equal((await db.query('SELECT count(*) AS n FROM prix_schema_migrations')).rows[0].n,migrations.length);
   assert.equal((await db.query('SELECT settings FROM guild_settings')).rows[0].settings.prefix,'?test');
   await assert.rejects(()=>applyMigrations(client,[{...migrations[0],checksum:'modified'}]),/Applied migration changed/);
   const broken={name:'999_test.sql',checksum:'test',body:'CREATE TABLE must_rollback(id integer); SELECT nonexistent_column FROM guild_settings;'};
   await assert.rejects(()=>applyMigrations(client,[broken],()=>{}));
   assert.equal((await db.query("SELECT to_regclass('must_rollback') AS t")).rows[0].t,null);
   assert.equal((await db.query('SELECT name FROM prix_schema_migrations WHERE name=$1',[broken.name])).rows.length,0);
 } finally {await db.close();}
});

test('Adopts a legacy Day22 database without losing its settings',async()=>{
 const db=new PGlite();await db.waitReady;
 const client={query:async(sql,args)=>{if (/^SELECT pg_advisory_(?:un)?lock/.test(sql)) return {rows:[]};if(args)return db.query(sql,args);return (await db.exec(sql)).at(-1)??{rows:[]};}};
 try {
  const migrations=await readMigrations(new URL('../database/migrations/',import.meta.url));
  for(const m of migrations) await db.exec(m.body);
  await db.query('INSERT INTO guild_settings(guild_id,settings) VALUES($1,$2)',['323456789012345678',JSON.stringify({prefix:'old!',plan:'free'})]);
  await applyMigrations(client,migrations,()=>{});
  assert.equal((await db.query('SELECT settings FROM guild_settings')).rows[0].settings.prefix,'old!');
  assert.equal(await schemaReady(client,migrations),true);
 } finally {await db.close();}
});
