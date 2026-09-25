// Verify free access at the policy, actual API, database and bot settings layers.
import test from 'node:test';
import assert from 'node:assert/strict';
import {PGlite} from '@electric-sql/pglite';
import {readFile,readdir} from 'node:fs/promises';
import {FREE_ACCESS_MODE,FREE_SERVICE_LIMITS} from '../shared/src/access-mode.js';
import {runtimeCatalog} from '../shared/src/free-catalog.js';
import {COMMAND_CATALOG} from '../shared/src/command-catalog.js';
import {DEFAULT_COMMERCIAL_CATALOG,tierAllowsCommand} from '../shared/src/commercial-catalog.js';
import {policyFor,applicableFeatures,restrictedChanges} from '../shared/src/command-policy.js';
import {mergeGuildSettings} from '../shared/src/settings.js';
import {CommercialCatalogCache} from '../bot/src/services/catalog-cache.js';
import {GuildSettingsCache} from '../bot/src/services/settings-cache.js';
import {buildServer} from '../backend/src/server.js';
import {createCommercialRepository} from '../backend/src/repositories/commercial.js';
import {createSettingsRepository} from '../backend/src/repositories/settings.js';

test('all known commands and applicable customizations are free even with empty or expired tier configuration',async()=>{
 assert.equal(FREE_ACCESS_MODE,true);
 const stored=structuredClone(DEFAULT_COMMERCIAL_CATALOG),before=JSON.stringify(stored);
 for(const command of COMMAND_CATALOG){
  assert.equal(tierAllowsCommand({tiers:[]},'EXPIRED',command.id),true,command.id);
  const policy=policyFor({tiers:[]},'FREE',command.id);
  assert.deepEqual(policy.features,applicableFeatures(command.id).map(f=>f.id));
  assert.equal(policy.limits.dailyUses,0);assert.equal(policy.limits.minimumCooldown,1);
 }
 assert.equal(tierAllowsCommand(stored,'FREE','invented.command'),false);
 assert.deepEqual(restrictedChanges({}, {message:{title:'My embed'},aliases:['short'],cooldownSeconds:3},policyFor(stored,'FREE','utility.ping')),[]);
 const projected=runtimeCatalog(stored);assert.equal(projected.tiers.length,1);assert.equal(projected.tiers[0].commandIds.length,COMMAND_CATALOG.length);
 assert.deepEqual(projected.tiers[0].limits,FREE_SERVICE_LIMITS);assert.equal(JSON.stringify(stored),before);
 const cached=new CommercialCatalogCache({pool:{query:async()=>{throw new Error('Catalog must not be needed for free command access');}}});
 assert.equal(await cached.allows('FREE','roles.create'),true);assert.equal(await cached.limit('FREE','ticketPanels'),250);
 assert.equal(mergeGuildSettings({plan:'PRIME',planExpiresAt:'2000-01-01',prefix:'p!'}).plan,'FREE');
 assert.equal(mergeGuildSettings({plan:'PRIME',planExpiresAt:'2000-01-01'}).planExpiresAt,null);
 await cached.close();
});

test('free API supports advanced saves while commercial routes and tier edits stay paused; stored data is preserved',async()=>{
 const db=new PGlite();await db.waitReady;
 const pool={async query(sql,args){const r=await db.query(sql,args);return {...r,rowCount:r.affectedRows||r.rows.length};},async connect(){return {...pool,release(){}};}};
 for(const name of(await readdir(new URL('../database/migrations/',import.meta.url))).sort())await db.exec(await readFile(new URL('../database/migrations/'+name,import.meta.url),'utf8'));
 const owner='123456789012345678',guild='223456789012345678',key='test-service-key-'.repeat(4),repository=createSettingsRepository(pool),commercialRepository=createCommercialRepository(pool);
 const app=await buildServer({config:{DASHBOARD_API_KEY:key,OWNER_USER_ID:owner,TEST_GUILD_ID:guild,LOG_LEVEL:'silent',ENABLE_CHECKOUT_SANDBOX:'true',CHECKOUT_SANDBOX_KEY:'x'.repeat(48)},database:{pool,health:async()=>({ok:true})},repository,commercialRepository,publisher:{connected:true,publish:async()=>{},publishCatalog:async()=>{}}});
 const headers={authorization:'Bearer '+key,'x-prix-actor-id':owner};
 try{
  await repository.getOrCreate(guild);await commercialRepository.getOrCreate();
  await pool.query("UPDATE guild_settings SET settings=settings||'{\"plan\":\"PRIME\",\"planExpiresAt\":\"2030-01-01T00:00:00.000Z\"}'::jsonb WHERE guild_id=$1",[guild]);
  await pool.query("INSERT INTO account_subscriptions(user_id,tier_code,status,expires_at) VALUES($1,'ELITE','ACTIVE','2030-01-01')",[owner]);
  await pool.query('INSERT INTO subscription_servers(guild_id,user_id,slot) VALUES($1,$2,1)',[guild,owner]);
  const savedCommercial=(await pool.query('SELECT catalog FROM commercial_catalog')).rows[0].catalog;
  const accountBefore=(await pool.query('SELECT * FROM account_subscriptions')).rows;
  const slotsBefore=(await pool.query('SELECT * FROM subscription_servers')).rows;
  const publicResponse=await app.inject({url:'/v1/public/catalog',headers});assert.equal(publicResponse.statusCode,200);
  assert.equal(publicResponse.json().tiers.length,1);assert.equal(publicResponse.json().tiers[0].free,true);assert.deepEqual(publicResponse.json().tiers[0].prices,[]);
  for(const url of ['/v1/owner/checkout-sandbox','/v1/owner/test-tier','/v1/owner/subscriptions','/v1/account/subscription',`/v1/guilds/${guild}/billing/test`]){
   const res=await app.inject({url,method:'POST',headers,payload:{action:'grant'}});assert.equal(res.statusCode,409,url);assert.equal(res.json().code,'COMMERCIAL_PAUSED');
  }
  let current=(await app.inject({url:`/v1/guilds/${guild}/settings`,headers})).json();assert.equal(current.plan,'FREE');assert.equal(current.planExpiresAt,null);
  const bot=new GuildSettingsCache({pool,ttlMs:0});assert.equal((await bot.get(guild)).plan,'FREE');
  const body={...current,commands:{...current.commands,'roles.create':{aliases:['make-role'],defaultPermissions:['ManageMessages'],cooldownSeconds:2}},automod:{...current.automod,blockedWords:Array.from({length:100},(_,i)=>'phrase'+i)}};
  const res=await app.inject({url:`/v1/guilds/${guild}/settings`,method:'PUT',headers,payload:body});assert.equal(res.statusCode,200,res.body);assert.deepEqual(res.json().commands['roles.create'].defaultPermissions,['ManageMessages']);
  const stored=(await pool.query('SELECT settings FROM guild_settings WHERE guild_id=$1',[guild])).rows[0].settings;assert.equal(stored.plan,'PRIME');assert.equal(stored.planExpiresAt,'2030-01-01T00:00:00.000Z');
  const catalog=(await app.inject({url:'/v1/owner/catalog',headers})).json();
  const edited=structuredClone(catalog);edited.tiers[1].name='Changed';assert.equal((await app.inject({url:'/v1/owner/catalog',method:'PUT',headers,payload:edited})).statusCode,409);
  catalog.website.description='Free community tools.';const website=await app.inject({url:'/v1/owner/catalog',method:'PUT',headers,payload:catalog});assert.equal(website.statusCode,200,website.body);
  const after=(await pool.query('SELECT catalog FROM commercial_catalog')).rows[0].catalog;
  assert.deepEqual(after.tiers,savedCommercial.tiers);assert.deepEqual(after.promos,savedCommercial.promos);
  assert.deepEqual((await pool.query('SELECT * FROM account_subscriptions')).rows,accountBefore);
  assert.deepEqual((await pool.query('SELECT * FROM subscription_servers')).rows,slotsBefore);
  assert.equal((await app.inject({url:'/v1/owner/catalog',headers:{...headers,'x-prix-actor-id':'323456789012345678'}})).statusCode,403);
  assert.equal((await app.inject({url:`/v1/guilds/${guild}/settings`})).statusCode,401);
  await bot.close();
 }finally{await app.close();await db.close();}
});
