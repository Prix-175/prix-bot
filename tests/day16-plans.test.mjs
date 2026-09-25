import {FREE_ACCESS_MODE} from "../shared/src/access-mode.js";
// Exercise bulk selection and the public demo without financial-provider requests.
import test from 'node:test';
import assert from 'node:assert/strict';
import {DEFAULT_COMMERCIAL_CATALOG} from '../shared/src/commercial-catalog.js';
import {COMMAND_CATALOG} from '../shared/src/command-catalog.js';
import {bulkCatalogPatch,draftPolicyFor} from '../shared/src/plan-bulk.js';
import {restrictedChanges} from '../shared/src/command-policy.js';
import {commercialCatalogSchema} from '../backend/src/schemas/commercial.js';
import {publicCatalog} from '../shared/src/public-site.js';
import {checkoutDemoResult} from '../shared/src/checkout-demo.js';
const fresh=()=>structuredClone(DEFAULT_COMMERCIAL_CATALOG);
test('bulk feature change preserves access, unrelated settings, prices and non-target tiers',()=>{
 const c=fresh(),before=structuredClone(c),t=c.tiers[0],id='roles.create';
 t.commandPolicies ??= {};t.commandPolicies[id]={features:['aliases'],limits:{minimumCooldown:9,dailyUses:50}};
 const n=bulkCatalogPatch(c,{tierIds:[t.id],ids:[id],features:{message:'allow'}});
 const p=draftPolicyFor(n.tiers[0],id);
 assert.deepEqual(p,{features:['aliases','message'],limits:{minimumCooldown:9,dailyUses:50}});
 assert.deepEqual(n.tiers[0].commandIds,t.commandIds);
 assert.deepEqual(n.tiers[0].prices,before.tiers[0].prices);
 assert.deepEqual(n.tiers.slice(1),before.tiers.slice(1));
 assert.deepEqual(t.commandPolicies[id].features,['aliases']);
 assert.deepEqual(restrictedChanges({}, {message:{title:'Welcome'}},p),[]);
 assert.deepEqual(restrictedChanges({}, {defaultPermissions:['ManageRoles']},p),['defaultPermissions']);
});
test('multi-tier category selection changes only selected commands; copy reads inactive draft policy',()=>{
 const c=fresh(),source=c.tiers[2];source.active=false;source.seasonal=true;
 source.commandPolicies ??= {};source.commandPolicies['roles.create']={features:['message','rolePermissions'],limits:{minimumCooldown:12,dailyUses:30}};
 const ids=COMMAND_CATALOG.filter(c=>c.category==='roles').map(c=>c.id);
 const n=bulkCatalogPatch(c,{tierIds:c.tiers.slice(0,2).map(t=>t.id),ids,access:'allow',features:{rolePermissions:'copy',message:'block'},source});
 for(let i=0;i<2;i++){
  assert.ok(ids.every(id=>n.tiers[i].commandIds.includes(id)));
  assert.ok(draftPolicyFor(n.tiers[i],'roles.create').features.includes('rolePermissions'));
  assert.ok(!draftPolicyFor(n.tiers[i],'roles.create').features.includes('message'));
  assert.deepEqual(n.tiers[i].commandPolicies['utility.ping'],c.tiers[i].commandPolicies?.['utility.ping']);
 }
 assert.deepEqual(n.tiers[2],source);
 const copied=bulkCatalogPatch(c,{tierIds:[c.tiers[0].id],ids:['roles.create'],customization:'copy',source});
 assert.deepEqual(draftPolicyFor(copied.tiers[0],'roles.create'),source.commandPolicies['roles.create']);
});
test('unsupported feature stays absent and all-tier bulk result passes the actual save schema',()=>{
 const c=fresh();
 const n=bulkCatalogPatch(c,{tierIds:c.tiers.map(t=>t.id),ids:COMMAND_CATALOG.map(c=>c.id),access:'allow',features:{message:'allow',rolePermissions:'allow'},cooldown:8,daily:100});
 const nonrole=COMMAND_CATALOG.find(c=>c.category==='tickets').id;
 assert.ok(!draftPolicyFor(n.tiers[0],nonrole).features.includes('rolePermissions'));
 const result=commercialCatalogSchema.safeParse(n);assert.equal(result.success,true,JSON.stringify(result.error?.issues));
 for(let i=0;i<c.tiers.length;i++)assert.deepEqual(n.tiers[i].prices,c.tiers[i].prices);
 assert.ok(Buffer.byteLength(JSON.stringify(n))<8*1024*1024);
});
test('invalid and ambiguous bulk operations are rejected',()=>{
 const c=fresh(),base={tierIds:[c.tiers[0].id],ids:['roles.create']};
 for(const patch of [{tierIds:[]},{tierIds:['missing']},{ids:[]},{cooldown:0},{daily:-1},{features:{fake:'allow'}},{features:{message:'wrong'}},{features:{message:'copy'}},{source:c.tiers[0],access:'copy'}])assert.throws(()=>bulkCatalogPatch(c,{...base,...patch}));
});
test('public demo has no charge or entitlement on every outcome and follows published prices', {skip:FREE_ACCESS_MODE && "Commercial mode is paused in Day20; covered by free-access tests"},()=>{
 const c=fresh(),before=structuredClone(c),p=publicCatalog(c),paid=p.tiers.find(t=>!t.free);
 for(const outcome of ['success','failed','cancelled']){
  const r=checkoutDemoResult(p,{tierId:paid.id,outcome});
  assert.equal(r.chargedPaise,0);assert.equal(r.grantsAccess,false);assert.equal(r.automaticRenewal,false);
  assert.equal(r.displayedPricePaise,paid.prices[0].amountPaise);assert.equal(r.mode,'PUBLIC_DEMO');
 }
 const free=p.tiers.find(t=>t.free);assert.equal(checkoutDemoResult(p,{tierId:free.id}).displayedPricePaise,0);
 assert.deepEqual(c,before);
 c.tiers.find(t=>t.id===paid.id).prices[0].amountPaise=1000;
 assert.equal(checkoutDemoResult(publicCatalog(c),{tierId:paid.id}).displayedPricePaise,1000);

 c.tiers.find(t=>t.id===paid.id).active=false;
 assert.throws(()=>checkoutDemoResult(publicCatalog(c),{tierId:paid.id}));
 for(const patch of [{tierId:'missing'},{priceIndex:11},{priceIndex:-1},{outcome:'activate'}])assert.throws(()=>checkoutDemoResult(p,{tierId:paid.id,...patch}));
});
