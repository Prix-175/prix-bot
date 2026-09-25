/* Production host launcher. This never changes local prix-v3 volumes or publishes a dashboard. */
import {spawnSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {join} from 'node:path';
import {loadProjectEnvironment} from './startup-checks.js';
const root=fileURLToPath(new URL('..',import.meta.url));
loadProjectEnvironment(join(root,'.env.production'));
const action=process.argv[2]??'status';
if(!['up','stop','status','logs','deploy-commands','check'].includes(action))throw new Error('Use up, stop, status, logs, deploy-commands or check.');
const base=['compose','--project-directory',root,'--env-file',join(root,'.env.production'),'-p','prix-production','-f',join(root,'deployment/production/compose.yml')];
function run(args){const r=spawnSync(process.platform==='win32'?'docker.exe':'docker',[...base,...args],{cwd:root,env:process.env,stdio:'inherit'});if(r.error||r.status!==0)throw new Error('Production command failed; existing volumes were not removed.');}
try{
 if(['up','check'].includes(action)){
  const missing=['POSTGRES_PASSWORD','APP_DB_PASSWORD','DASHBOARD_API_KEY','BOT_TOKEN','CLIENT_ID','OWNER_USER_ID','API_HOSTNAME','ACME_EMAIL','PUBLIC_WEBSITE_URL'].filter(k=>!process.env[k]);
  if(missing.length)throw new Error('Complete .env.production: '+missing.join(', '));
  if(!/^[A-Za-z0-9_-]{32,}$/.test(process.env.APP_DB_PASSWORD))throw new Error('APP_DB_PASSWORD must be 32+ URL-safe random characters.');
  if(process.env.POSTGRES_PASSWORD.length<32)throw new Error('Use a separate production POSTGRES_PASSWORD with 32+ characters.');
  if(!/^(?=.{1,253}$)[a-z0-9](?:[a-z0-9.-]*[a-z0-9])?\.[a-z]{2,}$/i.test(process.env.API_HOSTNAME)||/(^|\.)example\.(com|org|net)$|\.(test|invalid|localhost)$/i.test(process.env.API_HOSTNAME))throw new Error('Set a real API_HOSTNAME controlled by the deployment operator.');
  if(process.env.DASHBOARD_API_KEY.length<32)throw new Error('DASHBOARD_API_KEY is too short.');
  if(!/^https:\/\//.test(process.env.PUBLIC_WEBSITE_URL))throw new Error('PUBLIC_WEBSITE_URL must use HTTPS.');
  run(['config','--quiet']);
 }
 if(action==='up'){run(['up','-d','--wait','postgres','redis']);run(['run','--rm','migrate']);run(['up','-d','--build','--wait','api','bot','worker','proxy']);}
 if(action==='stop')run(['stop']);
 if(action==='status')run(['ps']);
 if(action==='logs')run(['logs','--tail','100','api','bot','worker']);
 if(action==='deploy-commands')run(['exec','-T','bot','npm','--prefix','bot','run','deploy']);
}catch(e){console.error(e.message);process.exitCode=1;}
