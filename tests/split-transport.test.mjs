// Browser transport logic tested without a browser; this is not a visual/UI test.
import test from 'node:test';import assert from 'node:assert/strict';import vm from 'node:vm';
import {webcrypto,createHash} from 'node:crypto';import {build} from 'esbuild';
const {outputFiles}=await build({entryPoints:['frontend/src/transport.ts'],bundle:true,format:'cjs',platform:'browser',write:false});
function fixture(){
 const data=new Map(),calls=[],listeners={},locations=[];let response=()=>Response.json({ok:true});
 const context={exports:{},module:{exports:{}},URL,URLSearchParams,Request,Response,Headers,TextEncoder,Uint8Array,crypto:webcrypto,btoa,Date,console,alert:()=>{},
 location:{origin:'https://site.example',href:'https://site.example/',pathname:'/',hash:'',assign:url=>locations.push(url)},
 history:{replaceState:(_a,_b,p)=>{context.location.pathname=p.split('?')[0];context.location.hash='';}},
 sessionStorage:{getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v),removeItem:k=>data.delete(k)},
 document:{addEventListener:(name,fn)=>listeners[name]=fn},
 fetch:async(input,init)=>{calls.push({input,init});return response();},PRIX_CONFIG:{apiOrigin:'https://api.onrender.com'}};
 context.window=context;vm.runInNewContext(outputFiles[0].text,context);
 return {api:context.module.exports,context,data,calls,locations,respond:fn=>response=fn};
}
test('frontend login challenge matches verifier and no verifier goes in login URL',async()=>{
 const f=fixture();await f.api.beginLogin('/dashboard?guild=123');const u=new URL(f.locations[0]);const pending=JSON.parse(f.data.get('prix-login-pending-v1'));
 assert.equal(u.origin,'https://api.onrender.com');assert.equal(u.searchParams.get('challenge'),createHash('sha256').update(pending.verifier).digest('base64url'));assert.ok(!u.href.includes(pending.verifier));
});
test('frontend forwards only same-origin API calls and omits cookies',async()=>{
 const f=fixture();f.data.set('prix-web-session-v1','opaque-session');f.api.installTransport();
 await f.context.fetch('/api/guild-settings/123',{method:'PUT',body:'{}'});const c=f.calls[0];assert.equal(c.input,'https://api.onrender.com/api/guild-settings/123');assert.equal(c.init.headers.get('authorization'),'Bearer opaque-session');assert.equal(c.init.credentials,'omit');assert.equal(c.init.redirect,'error');
 await f.context.fetch('https://external.example/hello');assert.equal(f.calls[1].init,undefined);
 f.respond(()=>Response.json({}, {headers:{'x-prix-session-expired':'true'}}));await f.context.fetch('/api/auth/session');assert.equal(f.data.has('prix-web-session-v1'),false);
});
test('frontend handoff removes code, exchanges proof and prevents external next URL',async()=>{
 const f=fixture();Object.assign(f.context.location,{pathname:'/auth/complete',hash:'#code=one-use-code'});f.data.set('prix-login-pending-v1',JSON.stringify({verifier:'browser-secret',created:Date.now()}));
 f.respond(()=>Response.json({session:'opaque-new-session',next:'//evil.example'}));await f.api.finishLogin();
 assert.equal(f.context.location.hash,'');assert.equal(f.context.location.pathname,'/servers');assert.equal(f.data.get('prix-web-session-v1'),'opaque-new-session');assert.equal(f.data.has('prix-login-pending-v1'),false);assert.deepEqual(JSON.parse(f.calls[0].init.body),{code:'one-use-code',verifier:'browser-secret'});
});
test('frontend rejects insecure, credentialed and unconfigured public API origins',()=>{
 const f=fixture();for(const url of ['http://api.example','https://user:pass@api.example','https://api.example/path','https://YOUR-PRIX-WEB-API.onrender.com']){f.context.PRIX_CONFIG.apiOrigin=url;assert.throws(()=>f.api.apiOrigin());}
});
