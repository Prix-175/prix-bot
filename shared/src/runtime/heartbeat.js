/* Only operational numbers are stored; no member data, secrets or message contents. */
import {monitorEventLoopDelay} from 'node:perf_hooks';
export function startHeartbeat(pool,service,snapshot=()=>({})) {
 const lag=monitorEventLoopDelay({resolution:20});lag.enable();let busy=false,closed=false;
 const tick=async()=>{
  if(busy||closed)return;busy=true;
  try{await pool.query(`INSERT INTO service_heartbeats(service,checked_at,details) VALUES($1,NOW(),$2) ON CONFLICT(service) DO UPDATE SET checked_at=NOW(),details=$2`,[service,JSON.stringify({uptimeSeconds:Math.round(process.uptime()),rssBytes:process.memoryUsage().rss,eventLoopP95Ms:Number.isFinite(lag.percentile(95))?Math.round(lag.percentile(95)/1e6):0,...snapshot()})]);}catch{}finally{busy=false;lag.reset();}
 };
 void tick();const timer=setInterval(tick,15000).unref();
 return {async close(){closed=true;clearInterval(timer);lag.disable();await pool.query('DELETE FROM service_heartbeats WHERE service=$1',[service]).catch(()=>{});}};
}
