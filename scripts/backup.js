/* Encrypted pg_dump and disposable restore drill. Never overwrites the live database. */
import {spawn} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {join,resolve} from 'node:path';
import {createReadStream} from 'node:fs';
import {readFile,appendFile,mkdir,rename,rm,writeFile,mkdtemp,readdir,stat} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {randomBytes} from 'node:crypto';
import {pipeline} from 'node:stream/promises';
import {encryptBackup,decryptBackup} from './lib/backup-crypto.js';
import {loadProjectEnvironment} from './startup-checks.js';
const root=fileURLToPath(new URL('..',import.meta.url)),args=process.argv.slice(2),prod=args.includes('--production'),action=args.find(a=>!a.startsWith('--'))??'status';
const envFile=join(root,prod?'.env.production':'.env');loadProjectEnvironment(envFile);
const base=['compose','--project-directory',root,'--env-file',envFile,...(prod?['-p','prix-production','-f',join(root,'deployment/production/compose.yml')]:[])];
const folder=join(root,'backups',prod?'production':'local'),user=prod?'postgres':process.env.POSTGRES_USER||'prix',db=prod?'prix':process.env.POSTGRES_DB||'prix';
function child(command,{pipeOut=false,pipeIn=false}={}){
 const p=spawn(process.platform==='win32'?'docker.exe':'docker',[...base,'exec','-T','postgres',...command],{cwd:root,env:process.env,stdio:[pipeIn?'pipe':'ignore',pipeOut?'pipe':'inherit','inherit']});
 const done=new Promise((resolve,reject)=>{p.once('error',reject);p.once('exit',code=>code===0?resolve():reject(new Error('Database command failed; live database was not overwritten.')));});done.catch(()=>{});return {p,done};
}
async function run(command){await child(command).done;}
async function main(){
 await mkdir(folder,{recursive:true,mode:0o700});
 if(action==='init'){
  if(process.env.BACKUP_ENCRYPTION_KEY){if(!/^[a-f0-9]{64}$/i.test(process.env.BACKUP_ENCRYPTION_KEY))throw new Error('Existing BACKUP_ENCRYPTION_KEY is invalid; fix it without losing keys for old backups.');console.log('Existing backup key preserved.');return;}
  const content=await readFile(envFile,'utf8');
  if(/^BACKUP_ENCRYPTION_KEY=/m.test(content))await writeFile(envFile,content.replace(/^BACKUP_ENCRYPTION_KEY=.*$/m,'BACKUP_ENCRYPTION_KEY='+randomBytes(32).toString('hex')),{mode:0o600});
  else await appendFile(envFile,'\nBACKUP_ENCRYPTION_KEY='+randomBytes(32).toString('hex')+'\n');
  console.log('Backup key saved privately. Keep a separate secure copy; losing it makes backups unreadable.');return;
 }
 if(action==='create'){
  if(!/^[a-f0-9]{64}$/i.test(process.env.BACKUP_ENCRYPTION_KEY??''))throw new Error('Run node scripts/backup.js init first.');
  const name='prix-'+new Date().toISOString().replace(/[:.]/g,'-')+'.prixbak',partial=join(folder,name+'.partial'),target=join(folder,name);
  const {p,done}=child(['pg_dump','-U',user,'-d',db,'-Fc'],{pipeOut:true});
  try{await Promise.all([encryptBackup(p.stdout,partial,process.env.BACKUP_ENCRYPTION_KEY),done]);await rename(partial,target);console.log('Encrypted backup: '+target);}
  catch(e){p.kill();await rm(partial,{force:true});throw e;}return;
 }
 if(action==='verify'){
  const file=args[args.indexOf('verify')+1];if(!file||file.startsWith('--'))throw new Error('Use verify PATH_TO_BACKUP [--production].');
  const temp=await mkdtemp(join(tmpdir(),'prix-restore-')),plain=join(temp,'verified.dump'),target='prix_drill_'+Date.now()+'_'+randomBytes(3).toString('hex');let created=false;
  try{
   await decryptBackup(resolve(file),plain,process.env.BACKUP_ENCRYPTION_KEY);
   await run(['createdb','-U',user,target]);created=true;
   const {p,done}=child(['pg_restore','-U',user,'-d',target,'--no-owner','--no-privileges','--exit-on-error'],{pipeIn:true});
   try{await Promise.all([pipeline(createReadStream(plain),p.stdin),done]);}catch(e){p.kill();throw e;}
   await run(['psql','-U',user,'-d',target,'-v','ON_ERROR_STOP=1','-c','SELECT count(*) AS guilds FROM guild_settings; SELECT count(*) AS catalogs FROM commercial_catalog;']);
   console.log('Restore drill passed in a disposable database. Live data unchanged.');
  }finally{try{if(created)await run(['dropdb','-U',user,target]);}finally{await rm(temp,{recursive:true,force:true});}}return;
 }
 if(action==='status'){
  const files=(await readdir(folder)).filter(n=>n.endsWith('.prixbak')).sort();if(!files.length){console.log('No encrypted backups found.');return;}
  const latest=files.at(-1),s=await stat(join(folder,latest));console.log(JSON.stringify({latest,ageHours:Math.round((Date.now()-s.mtimeMs)/3600000),bytes:s.size,count:files.length,offHostCopyVerified:false},null,2));return;
 }
 throw new Error('Use init, create, verify FILE, or status; optional --production.');
}
main().catch(e=>{console.error(e.message);process.exitCode=1;});
