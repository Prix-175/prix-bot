// Exercise the built dashboard routes, not just their source strings.
import test from 'node:test';
import assert from 'node:assert/strict';
test('public commercial pages show free access and subscription API stays closed without upstream calls',async()=>{
 const original=globalThis.fetch;let upstream=0;
 globalThis.fetch=async()=>{upstream++;throw new Error('No commercial network calls allowed');};
 try{
  const {default:worker}=await import('../dashboard/dist/server/index.js');
  const call=(path,options={})=>worker.fetch(new Request('http://localhost'+path,options),{ASSETS:{fetch:async()=>new Response('',{status:404})}},{waitUntil(){},passThroughOnException(){}});
  for(const path of ['/plans','/checkout-demo?tier=prime','/subscription']){
   const response=await call(path);assert.equal(response.status,200,path);
   const html=await response.text();assert.match(html,/Prix is a free-to-use bot\./);assert.match(html,/Configure your server/);assert.doesNotMatch(html,/>Pay now</);
  }
  for(const method of ['GET','POST']){
   const response=await call('/api/account/subscription',{method,...(method==='POST'?{headers:{'content-type':'application/json'},body:JSON.stringify({action:'link',guildId:'123456789012345678'})}:{})});
   assert.equal(response.status,409);assert.equal((await response.json()).code,'COMMERCIAL_PAUSED');
  }
  const home=await call('/');assert.equal(home.status,200);const html=await home.text();
  assert.doesNotMatch(html,/href="\/(?:checkout-demo|subscription|plans)"/);
  assert.match(html,/\/setup\?tier=free/);assert.equal(upstream,0);
 }finally{globalThis.fetch=original;}
});
