import test from 'node:test';import assert from 'node:assert/strict';
import {mkdtemp,writeFile,rm} from 'node:fs/promises';import os from 'node:os';import path from 'node:path';import net from 'node:net';
import {freeEnvironment} from '../deployment/free/config.mjs';import {supervise} from '../deployment/free/supervisor.mjs';
const valid={DATABASE_URL:'postgresql://prix:fake@database.internal:5432/prix',BOT_TOKEN:'b'.repeat(40),CLIENT_ID:'223456789012345678',OWNER_USER_ID:'323456789012345678',DISCORD_CLIENT_SECRET:'c'.repeat(40),OWNER_SESSION_SECRET:'s'.repeat(48),PUBLIC_WEBSITE_URL:'https://prix.wuaze.com',RENDER_EXTERNAL_HOSTNAME:'prix-test.onrender.com'};
test('free config isolates the private API, disables billing and derives stable server keys',()=>{
 const env=freeEnvironment({...valid,PRIX_API_URL:'https://old.example',REDIS_URL:'redis://localhost:6379',DISCORD_REDIRECT_URI:'http://localhost:5173/api/auth/callback',ENABLE_LOCAL_OWNER_ACCESS:'true'});
 assert.equal(env.API_HOST,'127.0.0.1');assert.equal(env.HEALTH_HOST,'127.0.0.1');assert.equal(env.REDIS_URL,'');assert.equal(env.DISCORD_REDIRECT_URI,'https://prix-test.onrender.com/api/auth/callback');assert.equal(env.BILLING_ENABLED,'false');assert.equal(env.ENABLE_LOCAL_OWNER_ACCESS,'false');assert.equal(env.PRIX_DASHBOARD_API_KEY,env.DASHBOARD_API_KEY);assert.equal(env.DASHBOARD_API_KEY,freeEnvironment(valid).DASHBOARD_API_KEY);assert.notEqual(env.DASHBOARD_API_KEY,valid.OWNER_SESSION_SECRET);assert.equal(env.DEPLOY_SLASH_COMMANDS,'false');
});
test('free config rejects PC database, invalid public origin, missing credentials and port collisions',()=>{
 for(const override of [{DATABASE_URL:'postgresql://prix:fake@127.0.0.1/prix'},{DATABASE_URL:'postgresql://prix:fake@postgres/prix'},{DATABASE_URL:'postgresql://prix:fake@ep-test-pooler.example/prix'},{PUBLIC_WEBSITE_URL:'http://prix.wuaze.com'},{PORT:'3100'},{PORT:'no'},{BOT_TOKEN:''},{OWNER_SESSION_SECRET:''}])assert.throws(()=>freeEnvironment({...valid,...override}));
});
async function fixture(){
 const dir=await mkdtemp(path.join(os.tmpdir(),'prix-free-'));
 const server=net.createServer();await new Promise(r=>server.listen(0,'127.0.0.1',r));const port=server.address().port;await new Promise(r=>server.close(r));
 const api=path.join(dir,'api.mjs'),idle=path.join(dir,'idle.mjs'),crash=path.join(dir,'crash.mjs');
 await writeFile(api,`import {createServer} from 'node:http';const s=createServer((q,r)=>{r.setHeader('content-type','application/json');r.end(JSON.stringify({database:{ok:true}}));});s.listen(${port},'127.0.0.1');process.once('SIGTERM',()=>s.close(()=>process.exit(0)));`);
 await writeFile(idle,"setInterval(()=>{},1000);process.once('SIGTERM',()=>process.exit(0));");await writeFile(crash,'setTimeout(()=>process.exit(17),100);');
 return {dir,api,idle,crash,opts:{root:dir,env:process.env,readyUrl:`http://127.0.0.1:${port}/health`,readyTimeout:5000,stopTimeout:1500,stdio:'ignore'}};
}
test('supervisor starts dependents after API health and stops all children together',async()=>{
 const f=await fixture(),g=supervise({...f.opts,entries:{api:f.api,bot:f.idle,web:f.idle}});
 try{await g.ready;assert.equal(g.children.size,3);assert.equal(await g.stop(0),0);assert.equal(await g.completed,0);assert.ok([...g.children.values()].every(c=>c.exitCode!==null||c.signalCode!==null));}finally{await g.stop();await rm(f.dir,{recursive:true,force:true});}
});
test('API startup failure never launches a bot or web gateway',async()=>{
 const f=await fixture(),g=supervise({...f.opts,entries:{api:f.crash,bot:f.idle,web:f.idle}});
 try{await assert.rejects(g.ready,/startup failed/);assert.equal(await g.completed,1);assert.equal(g.children.size,1);}finally{await g.stop();await rm(f.dir,{recursive:true,force:true});}
});
test('a crashed bot stops API and gateway instead of leaving a false running deployment',async()=>{
 const f=await fixture(),g=supervise({...f.opts,entries:{api:f.api,bot:f.crash,web:f.idle}});
 try{await g.ready;assert.equal(await g.completed,1);assert.ok([...g.children.values()].every(c=>c.exitCode!==null||c.signalCode!==null));}finally{await g.stop();await rm(f.dir,{recursive:true,force:true});}
});
