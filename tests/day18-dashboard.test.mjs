import {FREE_ACCESS_MODE} from "../shared/src/access-mode.js";
import test from 'node:test';
import assert from 'node:assert/strict';
test('built account routes verify Discord session, fresh manager permissions, bot presence and CSRF', {skip:FREE_ACCESS_MODE && "Commercial mode is paused in Day20; covered by free-access tests"},async()=>{
 const owner='123456789012345678',user='223456789012345678',guild='323456789012345678';
 const vars={CLIENT_ID:'423456789012345678',DISCORD_CLIENT_SECRET:'test-secret',OWNER_SESSION_SECRET:'s'.repeat(48),DISCORD_REDIRECT_URI:'http://localhost/api/auth/callback',OWNER_USER_ID:owner,PRIX_API_URL:'http://prix.test',PRIX_DASHBOARD_API_KEY:'k'.repeat(48),ENABLE_LOCAL_OWNER_ACCESS:'false',BOT_TOKEN:'test-only-token'};
 const old={...process.env},original=globalThis.fetch;Object.assign(process.env,vars);
 let manager=true,bot=true,writes=0,actor;
 globalThis.fetch=async(url,options={})=>{
  url=String(url);
  if(url==='https://discord.com/api/oauth2/token')return Response.json({access_token:options.body.get('code'),expires_in:3600});
  if(url==='https://discord.com/api/v10/users/@me')return Response.json({id:String(options.headers.authorization).replace('Bearer ',''),username:'Test user'});
  if(url.startsWith('https://discord.com/api/v10/users/@me/guilds?'))return Response.json([{id:guild,name:'Test server',icon:null,owner:false,permissions:manager?'32':'0'}]);
  if(url==='https://discord.com/api/v10/guilds/'+guild)return bot?Response.json({id:guild}):new Response('',{status:404});
  if(url.startsWith(vars.PRIX_API_URL)){
   actor=options.headers['x-prix-actor-id'];
   if(options.method==='POST'){writes++;assert.deepEqual(Object.keys(JSON.parse(options.body)).sort(),['action','guildId']);}
   return Response.json({subscription:null,servers:[],used:0,maxServers:10});
  }
  throw new Error('Unexpected network request');
 };
 try{
  const {default:worker}=await import('../dashboard/dist/server/index.js');
  const call=(path,options={})=>worker.fetch(new Request('http://localhost'+path,options),{ASSETS:{fetch:async()=>new Response('',{status:404})}},{waitUntil(){},passThroughOnException(){}});
  async function login(id){
   const start=await call('/api/auth/login'),state=new URL(start.headers.get('location')).searchParams.get('state');
   const callback=await call('/api/auth/callback?code='+id+'&state='+state,{headers:{cookie:start.headers.get('set-cookie').split(';')[0]}});
   return callback.headers.getSetCookie().find(c=>c.startsWith('prix_discord_session=')).split(';')[0];
  }
  assert.equal((await call('/api/account/subscription')).status,401);
  const cookie=await login(user),headers={cookie,origin:'http://localhost','content-type':'application/json'};
  const post=(body,extra={})=>call('/api/account/subscription',{method:'POST',headers:{...headers,...extra},body:JSON.stringify(body)});
  assert.equal((await call('/api/account/subscription',{headers})).status,200);assert.equal(actor,user);
  assert.equal((await call('/api/owner/subscriptions/'+user,{headers})).status,403);
  assert.equal((await post({action:'link',guildId:guild},{origin:'http://evil.test'})).status,403);
  assert.equal((await post({action:'link',guildId:guild,userId:owner})).status,400);
  assert.equal((await post({action:'link',guildId:guild})).status,200);assert.equal(writes,1);assert.equal(actor,user);
  manager=false;assert.equal((await post({action:'link',guildId:guild})).status,403);assert.equal(writes,1);
  // Unlink remains possible after leaving. API checks this slot belongs to the signed-in account.
  assert.equal((await post({action:'unlink',guildId:guild})).status,200);assert.equal(writes,2);
  manager=true;bot=false;assert.equal((await post({action:'link',guildId:guild})).status,409);assert.equal(writes,2);
  const ownerCookie=await login(owner);assert.equal((await call('/api/owner/subscriptions/'+user,{headers:{cookie:ownerCookie}})).status,200);
  for(const path of ['/subscription','/owner/subscriptions']){const res=await call(path,{headers:{cookie:ownerCookie}});assert.equal(res.status,200,path);assert.match(await res.text(),/subscription|Account access/i);}
 }finally{globalThis.fetch=original;for(const k of Object.keys(vars)){if(old[k]===undefined)delete process.env[k];else process.env[k]=old[k];}}
});
