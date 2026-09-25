import {FREE_ACCESS_MODE} from "../shared/src/access-mode.js";
// Fake payment flow only; tests never contact a bank/provider or use real credentials.
import test from 'node:test';
import assert from 'node:assert/strict';
import { randomBytes, randomUUID } from 'node:crypto';
import { PGlite } from '@electric-sql/pglite';
import { readFile, readdir } from 'node:fs/promises';
import { buildServer } from '../backend/src/server.js';
import { createCommercialRepository } from '../backend/src/repositories/commercial.js';
import { createSettingsRepository } from '../backend/src/repositories/settings.js';
import { DEFAULT_COMMERCIAL_CATALOG } from '../shared/src/commercial-catalog.js';
import { commercialCatalogSchema } from '../backend/src/schemas/commercial.js';
import { mergeGuildSettings } from '../shared/src/settings.js';
import { sandboxKeys, seal, unseal, signEvent } from '../backend/src/services/billing/sandbox-crypto.js';
import { settleSandboxOrder, cleanupSandboxReceipts } from '../backend/src/services/billing/checkout-sandbox.js';
const actorId='123456789012345678',guildId='223456789012345678',key='test-service-key-'.repeat(4);
const secret=randomBytes(32).toString('base64url'),keys=sandboxKeys(secret);
test('encrypted receipt cannot be read with another key, edited ciphertext or a different order ID',()=>{
  const id=randomUUID(),details={actorId,guildId,amount:14900,receiver:'synthetic-account'};
  const encrypted=seal(keys,id,details);
  assert.deepEqual(unseal(keys,id,encrypted),details);
  assert.ok(!encrypted.includes(actorId));
  assert.notEqual(seal(keys,id,details),encrypted);
  assert.throws(()=>unseal(keys,randomUUID(),encrypted));
  assert.throws(()=>unseal(sandboxKeys(randomBytes(32).toString('base64url')),id,encrypted));
  const parts=encrypted.split('.');const bytes=Buffer.from(parts[3],'base64url');bytes[0]^=1;parts[3]=bytes.toString('base64url');
  assert.throws(()=>unseal(keys,id,parts.join('.')));
  assert.throws(()=>sandboxKeys('short-key'));
});
test('owner plan save repair and private checkout security through real API + PostgreSQL', {skip:FREE_ACCESS_MODE && "Commercial mode is paused in Day20; covered by free-access tests"},async t=>{
  const db=new PGlite();await db.waitReady;
  const pool={async query(sql,args){const r=await db.query(sql,args);return {...r,rowCount:r.rows.length||r.affectedRows||0};},async connect(){return {...pool,release(){}};}};
  const migrations=new URL('../database/migrations/',import.meta.url);
  for(const name of (await readdir(migrations)).sort()) await db.exec(await readFile(new URL(name,migrations),'utf8'));
  const commercialRepository=createCommercialRepository(pool),repository=createSettingsRepository(pool);
  const published=[];
  const publisher={connected:true,publish:async(id,version)=>published.push([id,version]),publishCatalog:async()=>{}};
  const app=await buildServer({config:{LOG_LEVEL:'silent',DASHBOARD_API_KEY:key,OWNER_USER_ID:actorId,TEST_GUILD_ID:guildId,ENABLE_CHECKOUT_SANDBOX:'true',CHECKOUT_SANDBOX_KEY:secret},database:{pool,health:async()=>({ok:true})},commercialRepository,repository,publisher});
  const headers={authorization:`Bearer ${key}`,'x-prix-actor-id':actorId};
  const api=(payload,extra={})=>app.inject({method:'POST',url:'/v1/owner/checkout-sandbox',headers,payload,...extra});
  let catalog, order;
  try {
    await t.test('removed command IDs/policies no longer block owner saves; current commands and prices stay unchanged',async()=>{
      const old=structuredClone(DEFAULT_COMMERCIAL_CATALOG);
      old.tiers[0].commandIds.push('utility.afk-clear','tickets.ticketpanel-list');
      old.tiers[0].commandPolicies={'utility.afk-clear':{features:[],limits:{minimumCooldown:5,dailyUses:0}}};
      await pool.query('INSERT INTO commercial_catalog(id,catalog) VALUES(true,$1) ON CONFLICT(id) DO UPDATE SET catalog=$1',[JSON.stringify(old)]);
      const read=await app.inject({url:'/v1/owner/catalog',headers});
      catalog=read.json();assert.ok(commercialCatalogSchema.safeParse(catalog).success);
      assert.ok(!catalog.tiers[0].commandIds.includes('utility.afk-clear'));
      assert.deepEqual(catalog.tiers[1].prices,old.tiers[1].prices);
      catalog.tiers[1].name='Custom Pro';
      catalog.website.legalPublished=true; // Built-in legal pages need no duplicate text.
      const save=await app.inject({method:'PUT',url:'/v1/owner/catalog',headers,payload:catalog});
      assert.equal(save.statusCode,200,save.body);catalog=save.json();
      assert.equal(catalog.tiers[1].name,'Custom Pro');
      const bad=structuredClone(catalog);bad.tiers[0].commandIds.push('unknown.command');
      assert.equal((await app.inject({method:'PUT',url:'/v1/owner/catalog',headers,payload:bad})).statusCode,400);
      const stale={...catalog,version:catalog.version-1};
      assert.equal((await app.inject({method:'PUT',url:'/v1/owner/catalog',headers,payload:stale})).statusCode,409);
    });
    const create=()=>({action:'create',requestId:randomUUID(),tierId:'pro',priceIndex:0,promoCode:'',catalogVersion:catalog.version});
    await t.test('unauthenticated and non-owner requests cannot run checkout tests',async()=>{
      assert.equal((await api(create(),{headers:{}})).statusCode,401);
      assert.equal((await api(create(),{headers:{...headers,'x-prix-actor-id':'323456789012345678'}})).statusCode,403);
      assert.equal((await api({...create(),pin:'1234'})).statusCode,400);
      assert.equal((await api({...create(),amountPaise:1})).statusCode,400);
    });
    let firstRequest;
    await t.test('create uses server pricing, encrypts identifying details and preserves retry identity',async()=>{
      firstRequest=create();const r=await api(firstRequest);assert.equal(r.statusCode,200,r.body);order=r.json();
      assert.equal(order.totalPaise,14900);assert.equal(order.chargedPaise,0);assert.equal(order.automaticRenewal,false);
      const record=(await pool.query('SELECT * FROM checkout_sandbox_orders WHERE id=$1',[order.id])).rows[0];
      assert.ok(!JSON.stringify(record).includes(actorId));assert.ok(!JSON.stringify(record).includes(guildId));
      assert.ok(!JSON.stringify(record).includes('14900'));
      assert.equal((await api(firstRequest)).json().id,order.id);
      assert.equal((await api({...firstRequest,tierId:'prime'})).statusCode,409);
      assert.equal((await repository.getOrCreate(guildId)).plan,'FREE');
    });
    const rawEvent=(patch={})=>JSON.stringify({mode:'LOCAL_TEST',id:randomUUID(),orderId:order.id,status:'CAPTURED_TEST',amount:14900,currency:'INR',merchant:'prix-local-sandbox',method:'upi-test',createdAt:Date.now(),...patch});
    const settle=(raw,patch={})=>settleSandboxOrder({pool,keys,raw,signature:signEvent(keys,raw),actorId,guildId,publisher,...patch});
    await t.test('forged, wrong-amount, wrong-recipient, wrong-currency and expired events never grant access',async()=>{
      await assert.rejects(settle(rawEvent(),{signature:'0'.repeat(64)}),/signature/);
      for(const patch of [{amount:1},{merchant:'other-recipient'},{currency:'USD'},{createdAt:Date.now()-600001},{method:'card'},{mode:'LIVE'},{status:'AUTHORIZED'}]) await assert.rejects(settle(rawEvent(patch)));
      await assert.rejects(settle(rawEvent(),{actorId:'323456789012345678'}),/access denied/);
      assert.equal((await repository.getOrCreate(guildId)).plan,'FREE');
    });
    await t.test('confirmation activates only the test server once; duplicates do not extend expiry',async()=>{
      const r=await api({action:'complete',orderId:order.id});assert.equal(r.statusCode,200,r.body);
      const receipt=r.json();assert.equal(receipt.status,'SIMULATED');assert.equal(receipt.chargedPaise,0);assert.match(receipt.message,/Congratulations/);
      const settings=await repository.getOrCreate(guildId);assert.equal(settings.plan,'PRO');
      assert.equal(settings.planExpiresAt,receipt.accessExpiresAt);
      assert.equal((await api({action:'complete',orderId:order.id})).json().accessExpiresAt,receipt.accessExpiresAt);
      assert.equal((await repository.getOrCreate(guildId)).version,settings.version);
      assert.equal(published.length,1);
      assert.equal(mergeGuildSettings({...settings,planExpiresAt:new Date(Date.now()-1000).toISOString()}).plan,'FREE');
      assert.equal((await pool.query("SELECT COUNT(*)::int AS total FROM audit_events WHERE action='CHECKOUT_SANDBOX_ACTIVATED'")).rows[0].total,1);
    });
    await t.test('failed, cancelled and expired orders cannot activate access',async()=>{
      for(const outcome of ['fail','cancel']){
        const made=await api(create());assert.equal(made.statusCode,200,made.body);const id=made.json().id;
        assert.equal((await api({action:outcome,orderId:id})).statusCode,200);
        assert.equal((await api({action:'complete',orderId:id})).statusCode,400);
      }
      // Engine expiry check without spending API rate budget.
      await pool.query("UPDATE checkout_sandbox_orders SET status='PENDING',expires_at=NOW()-INTERVAL '1 second' WHERE id=$1",[order.id]);
      await assert.rejects(settle(rawEvent()),/expired/);
    });
    await t.test('cleanup removes only old expired synthetic records',async()=>{
      await pool.query("UPDATE checkout_sandbox_orders SET created_at=NOW()-INTERVAL '31 days', expires_at=NOW()-INTERVAL '30 days', access_expires_at=NOW()-INTERVAL '29 days' WHERE id=$1",[order.id]);
      await cleanupSandboxReceipts(pool);
      assert.equal((await pool.query('SELECT * FROM checkout_sandbox_orders WHERE id=$1',[order.id])).rowCount,0);
      assert.ok((await pool.query('SELECT * FROM checkout_sandbox_orders')).rowCount>0);
    });
  } finally {await app.close();await db.close();}
});
