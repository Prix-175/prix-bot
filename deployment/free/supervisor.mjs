// If a required service exits, stop its siblings too. Render can restart the unit.
import {spawn} from 'node:child_process';
import {setTimeout as delay} from 'node:timers/promises';
const defaultEntries={api:'backend/src/deployment/render.js',bot:'bot/src/deployment/render.js',web:'gateway/src/index.mjs'};
export function supervise({env,root,entries=defaultEntries,readyUrl='http://127.0.0.1:3100/health',readyTimeout=120000,stopTimeout=12000,stdio='inherit'}){
 const children=new Map();let stopping=false,stopPromise,finish;
 const completed=new Promise(resolve=>finish=resolve),abort=new AbortController();
 function stop(code=0){
  if(stopPromise)return stopPromise;
  stopping=true;abort.abort();
  stopPromise=(async()=>{
   const pending=[];
   for(const child of children.values())if(child.exitCode===null&&child.signalCode===null){
    pending.push(new Promise(resolve=>child.once('exit',resolve)));child.kill('SIGTERM');
   }
   let timer;await Promise.race([Promise.allSettled(pending),new Promise(resolve=>{timer=setTimeout(resolve,stopTimeout);})]);clearTimeout(timer);
   for(const child of children.values())if(child.exitCode===null&&child.signalCode===null)child.kill('SIGKILL');
   finish(code);return code;
  })();return stopPromise;
 }
 function start(name){
  if(stopping)throw Error('Startup cancelled.');
  const child=spawn(process.execPath,[entries[name]],{cwd:root,env,stdio});children.set(name,child);
  child.once('error',()=>{console.error(`[Prix] ${name} could not start.`);void stop(1);});
  child.once('exit',(code,signal)=>{if(!stopping){console.error(`[Prix] ${name} stopped (${code??signal}); restarting the service group.`);void stop(1);}});
  return child;
 }
 const ready=(async()=>{
  console.log('[Prix] Starting API and applying database migrations...');start('api');
  const deadline=Date.now()+readyTimeout;let healthy=false;
  while(!stopping&&Date.now()<deadline){
   try{const r=await fetch(readyUrl,{signal:AbortSignal.timeout(2000)});if(r.ok&&(await r.json()).database?.ok===true){healthy=true;break;}}catch{}
   if(!stopping)await delay(250,undefined,{signal:abort.signal}).catch(()=>{});
  }
  if(!healthy||stopping)throw Error('API/database startup failed. Check migration logs and DATABASE_URL.');
  start('bot');start('web');console.log('[Prix] Web gateway and Discord bot are starting. Wait for bot_ready.');
  console.log('[Prix] Free beta mode: sleep/restarts interrupt commands and background jobs.');
 })();
 return {ready,completed,stop,children};
}
