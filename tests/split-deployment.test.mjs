import test from 'node:test';import assert from 'node:assert/strict';
import {PGlite} from '@electric-sql/pglite';
import {readFile} from 'node:fs/promises';
import {createGateway} from '../gateway/src/app.mjs';
import {sessionStore,digest,newSecret} from '../gateway/src/store.mjs';
import {configureGateway} from '../gateway/src/config.mjs';
const front='https://prix-test.example',api='https://prix-api.example',owner='223456789012345678',guild='323456789012345678';
Object.assign(process.env,{NODE_ENV:'test',PUBLIC_WEBSITE_URL:front,PUBLIC_API_URL:api,DISCORD_REDIRECT_URI:api+'/api/auth/callback',OWNER_USER_ID:owner,CLIENT_ID:'423456789012345678',OWNER_SESSION_SECRET:'s'.repeat(40),PRIX_DASHBOARD_API_KEY:'k'.repeat(40),DISCORD_CLIENT_SECRET:'d'.repeat(40),BOT_TOKEN:'b'.repeat(50),DATABASE_URL:'postgresql://test.invalid/prix',PRIX_API_URL:'http://private-api.test'});
const bundle=await import('../gateway/dist/routes.mjs');
const config=configureGateway();
test('split config uses frontend + backend origins separately and fails closed',()=>{
 assert.deepEqual(config,{frontend:front,api});assert.equal(process.env.ENABLE_LOCAL_OWNER_ACCESS,'false');
 for(const overrides of [{PUBLIC_WEBSITE_URL:'http://public.example'},{PUBLIC_WEBSITE_URL:'https://user:pass@example.com'},{DISCORD_REDIRECT_URI:front+'/api/auth/callback'},{OWNER_USER_ID:''}])assert.throws(()=>configureGateway({...process.env,...overrides}));
});
test('cross-domain login, permissions, updates, preview, logout and replay checks',async t=>{
 const db=new PGlite();await db.waitReady;await db.exec(await readFile(new URL('../database/migrations/020_split_web_sessions.sql',import.meta.url),'utf8'));
 const pool={query:(q,a)=>db.query(q,a),connect:async()=>({...pool,release(){}})};
 const store=sessionStore(pool),app=await createGateway({config,store,bundle,logger:false});
 const oldFetch=globalThis.fetch;let prefix='!',discordCalls=0,permission='32',apiCalls=0;
 globalThis.fetch=async(input,init={})=>{
  const u=new URL(String(input));
  if(u.hostname==='discord.com'){
   discordCalls++;
   if(u.pathname==='/api/oauth2/token')return Response.json({access_token:'DISCORD-TOKEN-STAYS-SERVER-SIDE',expires_in:3600});
   if(u.pathname==='/api/v10/users/@me')return Response.json({id:owner,username:'owner'});
   if(u.pathname==='/api/v10/users/@me/guilds')return Response.json([{id:guild,name:'Test guild',permissions:permission,owner:false}]);
   throw Error('Unexpected Discord call: '+u.pathname);
  }
  if(u.hostname==='private-api.test'){
   apiCalls++;assert.equal(new Headers(init.headers).get('authorization'),'Bearer '+process.env.PRIX_DASHBOARD_API_KEY);
   if(u.pathname===`/v1/guilds/${guild}/settings`){
    if(init.method==='PUT')prefix=JSON.parse(init.body).prefix;
    return Response.json({prefix,dashboard:{managerRoleIds:[]}});
   }
   if(u.pathname==='/v1/public/catalog')return Response.json({tiers:[],site:{name:'Prix'}});
   return Response.json({commands:[],categories:[]});
  }
  throw Error('Unexpected network call: '+u.origin);
 };
 const inject=(method,url,session,body,origin=front)=>app.inject({method,url,headers:{...(origin?{origin}:{}),...(session?{authorization:'Bearer '+session}:{})},...(body===undefined?{}:{payload:body})});
 let session;
 try{
  await t.test('CORS only allows configured frontend and required headers',async()=>{
   let r=await app.inject({method:'OPTIONS',url:'/api/auth/session',headers:{origin:front,'access-control-request-method':'GET','access-control-request-headers':'authorization'}});assert.equal(r.statusCode,204);assert.equal(r.headers['access-control-allow-origin'],front);
   r=await inject('OPTIONS','/api/auth/session',null,undefined,'https://evil.example');assert.equal(r.statusCode,403);assert.equal(r.headers['access-control-allow-origin'],undefined);
   assert.equal((await inject('POST','/api/auth/exchange',null,{},null)).statusCode,403);
  });
  await t.test('public and protected routes work without exposing service keys',async()=>{
   const r=await inject('GET','/api/public/catalog');assert.equal(r.statusCode,200);assert.ok(!r.body.includes(process.env.PRIX_DASHBOARD_API_KEY));
   assert.equal((await inject('GET',`/api/guild-settings/${guild}`)).statusCode,401);
   assert.equal((await inject('GET','/api/owner/commands')).statusCode,401);
  });
  await t.test('login needs proof challenge; callback mismatch never calls Discord',async()=>{
   assert.equal((await inject('GET','/api/auth/login')).statusCode,400);
   const before=discordCalls,r=await inject('GET','/api/auth/callback?code=bad&state=bad');assert.equal(r.statusCode,302);assert.match(r.headers.location,/login=failed/);assert.equal(discordCalls,before);
  });
  await t.test('valid OAuth callback returns only a one-time handoff, redeemed with verifier',async()=>{
   const verifier=newSecret();
   const login=await inject('GET','/api/auth/login?next=/servers&challenge='+digest(verifier));
   assert.equal(login.statusCode,307);assert.match(login.headers.location,/^https:\/\/discord.com\/oauth2\/authorize/);
   const cookie=login.cookies.find(c=>c.name===bundle.STATE_COOKIE);assert.ok(cookie.httpOnly);assert.ok(cookie.secure);
   const state=new URL(login.headers.location).searchParams.get('state');
   const callback=await app.inject({method:'GET',url:`/api/auth/callback?code=discord-test&state=${state}`,headers:{cookie:`${cookie.name}=${cookie.value}`}});
   assert.equal(callback.statusCode,302);assert.match(callback.headers.location,/^https:\/\/prix-test.example\/auth\/complete#code=/);
   assert.ok(!callback.headers.location.includes('DISCORD-TOKEN'));assert.ok(!callback.cookies.some(c=>c.name===bundle.SESSION_COOKIE));
   const code=new URLSearchParams(new URL(callback.headers.location).hash.slice(1)).get('code');
   assert.equal((await inject('POST','/api/auth/exchange',null,{code,verifier:newSecret()})).statusCode,401);
   const r=await inject('POST','/api/auth/exchange',null,{code,verifier});assert.equal(r.statusCode,200);session=r.json().session;assert.match(session,/^[\w-]{43}$/);assert.equal(r.json().next,'/servers');
   assert.equal((await inject('POST','/api/auth/exchange',null,{code,verifier})).statusCode,401);
   assert.equal((await pool.query('SELECT token_hash FROM prix_web_sessions')).rows[0].token_hash,digest(session));
  });
  await t.test('authorized settings persist; other servers and missing origins fail',async()=>{
   let r=await inject('GET',`/api/guild-settings/${guild}`,session);assert.equal(r.statusCode,200);
   r=await inject('PUT',`/api/guild-settings/${guild}`,session,{prefix:'?'});assert.equal(r.statusCode,200);assert.equal(prefix,'?');
   assert.equal((await inject('GET',`/api/guild-settings/${guild}`,session)).json().prefix,'?');
   assert.equal((await inject('PUT',`/api/guild-settings/${guild}`,session,{prefix:'bad'},'https://evil.example')).statusCode,403);
   assert.equal((await inject('PUT',`/api/guild-settings/${guild}`,session,{prefix:'bad'},null)).statusCode,403);
   assert.equal((await inject('GET','/api/guild-settings/523456789012345678',session)).statusCode,403);
   permission='0';assert.equal((await inject('PUT',`/api/guild-settings/${guild}`,session,{prefix:'bad'})).statusCode,403);permission='32';assert.equal(prefix,'?');
  });
  await t.test('owner preview lives on server and cannot leak cookie values',async()=>{
   assert.equal((await inject('GET','/api/owner/session',session)).json().authenticated,true);
   const r=await inject('POST','/api/auth/preview',session,{mode:'member'});assert.equal(r.statusCode,200);assert.equal(r.headers['set-cookie'],undefined);assert.equal(r.headers['x-middleware-set-cookie'],undefined);
   assert.equal((await inject('GET','/api/owner/session',session)).json().authenticated,false);
   await inject('POST','/api/auth/preview',session,{mode:'owner'});assert.equal((await inject('GET','/api/owner/session',session)).json().authenticated,true);
  });
  await t.test('cookies alone cannot authorize API and logout revokes bearer session',async()=>{
   const jar=await store.get(session);
   let r=await app.inject({method:'GET',url:'/api/owner/commands',headers:{origin:front,cookie:`${bundle.SESSION_COOKIE}=${jar[bundle.SESSION_COOKIE]}`}});assert.equal(r.statusCode,401);
   r=await inject('DELETE','/api/auth/session',session);assert.equal(r.statusCode,200);
   assert.equal(await store.get(session),null);
   r=await inject('GET','/api/owner/commands',session);assert.equal(r.statusCode,401);assert.equal(r.headers['x-prix-session-expired'],'true');
  });
  await t.test('expired handoffs and sessions are denied and removed',async()=>{
   const token=newSecret();await pool.query("INSERT INTO prix_web_sessions(token_hash,cookies,expires_at) VALUES($1,'{}',NOW()-INTERVAL '1 second')",[digest(token)]);
   assert.equal(await store.get(token),null);await store.clean();assert.equal((await pool.query('SELECT * FROM prix_web_sessions')).rows.length,0);
  });
  assert.ok(apiCalls>0);
 }finally{globalThis.fetch=oldFetch;await app.close();await db.close();}
});
