// Render native Node entry point. No Docker Desktop/daemon or local .env needed.
import {fileURLToPath} from 'node:url';
import {existsSync} from 'node:fs';
import {freeEnvironment} from '../deployment/free/config.mjs';
import {supervise} from '../deployment/free/supervisor.mjs';
const root=fileURLToPath(new URL('../',import.meta.url));
let group;
try{
 const env=freeEnvironment();
 if(!existsSync(root+'gateway/dist/routes.mjs'))throw Error('API bundle missing. Build Command: npm ci --include=dev && npm run build:render-free');
 group=supervise({env,root});
 process.once('SIGINT',()=>void group.stop(0));process.once('SIGTERM',()=>void group.stop(0));
 await group.ready;
 process.exitCode=await group.completed;
}catch(error){console.error('[Prix] Startup failed:',error.message);if(group)await group.stop(1);process.exitCode=1;}
