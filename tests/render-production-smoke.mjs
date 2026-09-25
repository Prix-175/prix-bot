import {createServer} from 'node:http';
import {fileURLToPath} from 'node:url';
import {spawn} from 'node:child_process';
import {once} from 'node:events';
import assert from 'node:assert/strict';
import {setTimeout as wait} from 'node:timers/promises';
const cwd=fileURLToPath(new URL('../',import.meta.url));
const env={...process.env,PORT:'5197',RENDER_EXTERNAL_HOSTNAME:'prix-example.onrender.com',PRIX_API_HOSTPORT:'127.0.0.1:3197',PRIX_DASHBOARD_API_KEY:'k'.repeat(40),OWNER_SESSION_SECRET:'s'.repeat(40),DISCORD_CLIENT_SECRET:'d'.repeat(30),BOT_TOKEN:'t'.repeat(40),CLIENT_ID:'123456789012345678',OWNER_USER_ID:'223456789012345678'};
let apiCalls=0;
const api=createServer((req,res)=>{
 assert.equal(req.headers.authorization,`Bearer ${env.PRIX_DASHBOARD_API_KEY}`);
 apiCalls++;res.setHeader('content-type','application/json');res.end(JSON.stringify({catalog:{tiers:[],commands:[]},test:'private-api-connected'}));
});
await new Promise(resolve=>api.listen(3197,'127.0.0.1',resolve));
const child=spawn(process.execPath,['scripts/render-dashboard.js','start'],{cwd,env,stdio:['ignore','pipe','pipe']});
let output='';child.stdout.on('data',b=>output+=b);child.stderr.on('data',b=>output+=b);
const base='http://127.0.0.1:5197';
try {
 for(let i=0;i<80;i++){try{if((await fetch(base+'/api/health/live')).ok)break;}catch{}await wait(250);}
 for(const [path,status] of [['/api/health/live',200],['/',200],['/api/auth/session',200],['/api/public/catalog',200],['/api/owner/catalog',401],['/api/guild-settings/323456789012345678',401]]){
  const r=await fetch(base+path);const b=await r.text();assert.equal(r.status,status,`${path}: ${b.slice(0,200)}`);
  for (const key of ['BOT_TOKEN','PRIX_DASHBOARD_API_KEY','OWNER_SESSION_SECRET']) assert.ok(!b.includes(env[key]),`Secret in response: ${key}`);
  if(path==='/') {
    const asset=b.match(/(?:src|href)="([^" ]+\.js)"/);assert.ok(asset,'JS asset present');assert.equal((await fetch(new URL(asset[1],base))).status,200);
    assert.equal(r.headers.get('x-content-type-options'),'nosniff');
  }
  console.log('PASS',path,status);
 }
 const login=await fetch(base+'/api/auth/login',{redirect:'manual',headers:{host:'prix-example.onrender.com','x-forwarded-proto':'https','x-forwarded-host':'prix-example.onrender.com'}});
 console.log('LOGIN',login.status,login.headers.get('location')?.split('?')[0]);
 assert.ok(login.headers.get('location')?.startsWith('https://discord.com/oauth2/authorize'), 'proxy HTTPS origin must reach Discord, not redirect to itself');
 assert.match(login.headers.get('set-cookie')??'',/Secure/);
 assert.match(login.headers.get('set-cookie')??'',/HttpOnly/);
 console.log('PASS OAuth redirect + secure state cookie');
 assert.ok(apiCalls>0,'Production dashboard must reach its private API');
 console.log('PASS private API proxy credential');
} catch(e){console.error(output);throw e;} finally {api.close();child.kill('SIGTERM');await Promise.race([once(child,'exit'),wait(5000)]);}
