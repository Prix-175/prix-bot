/* Synthetic local queue probe only. Never sends Discord messages or provider requests. */
import {BoundedQueue} from '../shared/src/runtime/bounded-queue.js';
const delay=ms=>new Promise(r=>setTimeout(r,ms));
for(const size of [25,50,100,200]){
 const queue=new BoundedQueue(),start=performance.now();let peak=0;
 const results=await Promise.allSettled(Array.from({length:size},(_,i)=>queue.run('synthetic-guild-'+i%10,async()=>{peak=Math.max(peak,queue.active);await delay(10);return performance.now()-start;})));
 const times=results.filter(r=>r.status==='fulfilled').map(r=>r.value).sort((a,b)=>a-b);
 console.log(JSON.stringify({burst:size,accepted:times.length,rejected:size-times.length,resultP95Ms:Math.round(times[Math.ceil(times.length*.95)-1]??0),peakActive:peak,note:'Synthetic 10ms tasks; not a Discord/API/database capacity benchmark'}));queue.close();
}
