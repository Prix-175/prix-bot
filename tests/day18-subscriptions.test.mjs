import {FREE_ACCESS_MODE} from "../shared/src/access-mode.js";
// Exercises the real API and SQL rules; no bank, checkout or payment provider is contacted.
import test from 'node:test';
import assert from 'node:assert/strict';
import {PGlite} from '@electric-sql/pglite';
import {readFile,readdir} from 'node:fs/promises';
import {buildServer} from '../backend/src/server.js';
import {createSettingsRepository} from '../backend/src/repositories/settings.js';
import {createCommercialRepository} from '../backend/src/repositories/commercial.js';
import {GuildSettingsCache} from '../bot/src/services/settings-cache.js';
const owner='123456789012345678',user='223456789012345678',other='323456789012345678',key='unit-test-api-key-'.repeat(4);
const guild=n=>(423456789012345678n+BigInt(n)).toString();
test('account subscriptions: ten slots, ownership, expiry, persistence and API authorization', {skip:FREE_ACCESS_MODE && "Commercial mode is paused in Day20; covered by free-access tests"},async t=>{
 const db=new PGlite();await db.waitReady;
 const pool={async query(sql,args){const r=await db.query(sql,args);return {...r,rowCount:r.affectedRows||r.rows.length};},async connect(){return {...pool,release(){}};}};
 for(const name of(await readdir(new URL('../database/migrations/',import.meta.url))).sort())await db.exec(await readFile(new URL('../database/migrations/'+name,import.meta.url),'utf8'));
 // Applying the new migration twice must preserve data and permit normal startup re-runs.
 await db.exec(await readFile(new URL('../database/migrations/017_account_subscriptions.sql',import.meta.url),'utf8'));
 const published=[],publisher={connected:true,publish:async id=>published.push(id),publishCatalog:async()=>{}};
 const repository=createSettingsRepository(pool),commercialRepository=createCommercialRepository(pool);
 const app=await buildServer({config:{DASHBOARD_API_KEY:key,OWNER_USER_ID:owner,LOG_LEVEL:'silent',TEST_GUILD_ID:guild(0)},database:{pool,health:async()=>({ok:true})},publisher,repository,commercialRepository});
 const api=(url,actor=user,payload)=>app.inject({url,method:payload?'POST':'GET',headers:{authorization:'Bearer '+key,'x-prix-actor-id':actor},payload});
 const change=(action,n,actor=user)=>api('/v1/account/subscription',actor,{action,guildId:guild(n)});
 const grant=(userId,version=0,tierId='pro',days=30)=>api('/v1/owner/subscriptions',owner,{action:'grant',userId,version,tierId,days});
 try{
  await t.test('unauthenticated, spoofed-body and non-owner access is denied',async()=>{
   assert.equal((await app.inject({url:'/v1/account/subscription'})).statusCode,401);
   assert.equal((await api('/v1/account/subscription','dashboard-service')).statusCode,401);
   assert.equal((await api('/v1/owner/subscriptions',user,{action:'grant',userId:user,version:0,tierId:'pro',days:1})).statusCode,403);
   assert.equal((await api('/v1/owner/subscriptions/'+other,user)).statusCode,403);
   assert.equal((await api('/v1/account/subscription',user,{action:'link',guildId:guild(0),userId:other})).statusCode,400);
   assert.equal((await change('link',0)).statusCode,403);
  });
  await t.test('complimentary grant uses owner catalog and optimistic version checks',async()=>{
   assert.equal((await grant(user,0,'does-not-exist')).statusCode,400);
   const response=await grant(user);assert.equal(response.statusCode,200,response.body);
   assert.equal(response.json().subscription.source,'COMPLIMENTARY');assert.equal(response.json().livePayments,false);
   assert.equal((await grant(user)).statusCode,409);
   assert.equal((await grant(other)).statusCode,200);
  });
  await t.test('ten distinct guilds work; duplicates are idempotent; slot eleven cannot exist',async()=>{
   for(let n=0;n<10;n++){const r=await change('link',n);assert.equal(r.statusCode,200,r.body);assert.equal(r.json().used,n+1);}
   assert.equal((await change('link',0)).json().used,10);
   assert.equal((await change('link',10)).statusCode,409);
   await assert.rejects(pool.query('INSERT INTO subscription_servers(guild_id,user_id,slot) VALUES($1,$2,11)',[guild(11),user]),/check constraint/);
   await assert.rejects(pool.query('INSERT INTO subscription_servers(guild_id,user_id,slot) VALUES($1,$2,1)',[guild(11),user]),/unique constraint/);
   assert.equal((await change('link',0,other)).statusCode,409);
   assert.equal((await change('unlink',0,other)).statusCode,403);
   assert.equal((await api('/v1/account/subscription',other)).json().used,0);
  });
  await t.test('API and bot resolve the same tier, and settings save cannot persist it as a legacy grant',async()=>{
   const current=await repository.getOrCreate(guild(0));assert.equal(current.plan,'PRO');
   const cache=new GuildSettingsCache({pool,ttlMs:0});assert.equal((await cache.get(guild(0))).plan,'PRO');
   const edited=await repository.update(guild(0),{...current,prefix:'p!',plan:'PRIME'},owner,crypto.randomUUID());
   assert.equal(edited.plan,'PRO');assert.equal(edited.prefix,'p!');
   const base=(await pool.query('SELECT settings FROM guild_settings WHERE guild_id=$1',[guild(0)])).rows[0].settings;
   assert.equal(base.plan,'FREE');assert.equal(base.planExpiresAt,null);
   const legacy=await api('/v1/owner/test-tier',owner,{tierId:'prime'});assert.notEqual(legacy.statusCode,200);
   await cache.close();
  });
  await t.test('unlink frees one slot, removes premium and keeps settings',async()=>{
   assert.equal((await change('unlink',0)).json().used,9);
   const current=await repository.getOrCreate(guild(0));assert.equal(current.plan,'FREE');assert.equal(current.prefix,'p!');
   assert.equal((await change('link',10)).json().used,10);
   assert.equal((await change('unlink',0)).json().used,10);
  });
  await t.test('expiry masks all linked guilds immediately, blocks adds, permits releasing slots',async()=>{
   await pool.query("UPDATE account_subscriptions SET expires_at=NOW()-INTERVAL '1 minute' WHERE user_id=$1",[user]);
   assert.equal((await api('/v1/account/subscription')).json().subscription.status,'EXPIRED');
   assert.equal((await repository.getOrCreate(guild(1))).plan,'FREE');
   const cache=new GuildSettingsCache({pool,ttlMs:30000});assert.equal((await cache.get(guild(1))).plan,'FREE');await cache.close();
   assert.equal((await change('link',11)).statusCode,403);
   assert.equal((await change('unlink',10)).json().used,9);
  });
  await t.test('grant/revoke affects every linked server; existing legacy access cannot be hijacked',async()=>{
   assert.equal((await grant(user,1,'elite')).statusCode,200);
   assert.equal((await repository.getOrCreate(guild(1))).plan,'ELITE');
   assert.equal((await api('/v1/owner/subscriptions',owner,{action:'revoke',userId:user,version:1})).statusCode,409);
   const revoked=await api('/v1/owner/subscriptions',owner,{action:'revoke',userId:user,version:2});assert.equal(revoked.statusCode,200,revoked.body);
   assert.equal((await repository.getOrCreate(guild(1))).plan,'FREE');
   await repository.getOrCreate(guild(20));
   await pool.query("UPDATE guild_settings SET settings=settings||'{\"plan\":\"PRIME\"}'::jsonb WHERE guild_id=$1",[guild(20)]);
   assert.equal((await change('link',20,other)).statusCode,409);
   assert.equal((await repository.getOrCreate(guild(20))).plan,'PRIME');
   assert.ok(published.includes(guild(1)));
   assert.ok((await pool.query('SELECT action FROM subscription_events')).rows.some(r=>r.action==='ACCESS_REVOKED'));
  });
 }finally{await app.close();await db.close();}
});
