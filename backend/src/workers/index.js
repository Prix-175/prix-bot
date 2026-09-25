import {FREE_ACCESS_MODE} from '../../../shared/src/access-mode.js';
/* Separate mail/maintenance process. PostgreSQL outbox survives Redis/process restarts. */
import {loadConfig} from '../config/environment.js';
import {createDatabase} from '../database/connection.js';
import {deliverMailBatch} from '../services/email.js';
import {cleanupSandboxReceipts} from '../services/billing/checkout-sandbox.js';
import {startHeartbeat} from '../../../shared/src/runtime/heartbeat.js';
const config=loadConfig(),db=createDatabase(config.DATABASE_URL);
let stopping=false,running=null,lastMaintenance=0,lastSuccess=null,lastError=false;
const heartbeat=startHeartbeat(db.pool,'worker',()=>({lastSuccess,lastError}));
async function tick(){
 if(stopping||running)return;
 running=(async()=>{
  try{
   await deliverMailBatch(db.pool,config);
   if(Date.now()-lastMaintenance>3600000){
    if(!FREE_ACCESS_MODE) await cleanupSandboxReceipts(db.pool);
    // Existing history stays unless the operator explicitly enables metrics retention.
    if(config.METRICS_RETENTION_DAYS>0)await db.pool.query("DELETE FROM command_metrics_hourly WHERE bucket_start<NOW()-($1::int * INTERVAL '1 day')",[config.METRICS_RETENTION_DAYS]);
    lastMaintenance=Date.now();
   }
   lastSuccess=new Date().toISOString();lastError=false;
  }catch{lastError=true;console.warn(JSON.stringify({event:'worker_retry_later'}));}
 })();
 try{await running;}finally{running=null;}
}
const timer=setInterval(()=>void tick(),15000);void tick();
async function stop(){if(stopping)return;stopping=true;clearInterval(timer);const forced=setTimeout(()=>process.exit(1),30000).unref();await running;await heartbeat.close();await db.close();clearTimeout(forced);process.exit(0);}
process.once('SIGINT',()=>void stop());process.once('SIGTERM',()=>void stop());
