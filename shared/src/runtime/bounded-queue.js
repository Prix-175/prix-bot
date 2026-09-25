/* Commands wait only in a small queue. Running work keeps its slot until it really finishes. */
export class BusyError extends Error {
  constructor(message='Prix is busy. Please try again shortly.') { super(message); this.code='USER_ERROR'; }
}
export class BoundedQueue {
  constructor({concurrency=32,maxPending=200,maxWaitMs=5000,perKey=8}={}) {
    for(const [k,v] of Object.entries({concurrency,maxPending,maxWaitMs,perKey})) if(!Number.isInteger(v)||v<1)throw new Error(`Invalid queue ${k}`);
    Object.assign(this,{concurrency,maxPending,maxWaitMs,perKey});
    this.active=0;this.pending=[];this.keys=new Map();this.closed=false;this.rejected=0;this.completed=0;
  }
  run(key,work) {
    if(this.closed||this.pending.length>=this.maxPending){this.rejected++;return Promise.reject(new BusyError());}
    return new Promise((resolve,reject)=>{
      const item={key,work,resolve,reject,created:Date.now()};
      item.timer=setTimeout(()=>{const i=this.pending.indexOf(item);if(i!==-1){this.pending.splice(i,1);this.rejected++;reject(new BusyError());}},this.maxWaitMs);
      this.pending.push(item);this.drain();
    });
  }
  drain() {
    while(!this.closed&&this.active<this.concurrency){
      const i=this.pending.findIndex(x=>(this.keys.get(x.key)||0)<this.perKey);
      if(i<0)return;
      const item=this.pending.splice(i,1)[0];clearTimeout(item.timer);
      this.active++;this.keys.set(item.key,(this.keys.get(item.key)||0)+1);
      Promise.resolve().then(item.work).then(item.resolve,item.reject).finally(()=>{
        this.active--;this.completed++;const n=this.keys.get(item.key)-1;
        if(n)this.keys.set(item.key,n);else this.keys.delete(item.key);this.drain();
      });
    }
  }
  snapshot(){return {active:this.active,waiting:this.pending.length,oldestWaitMs:this.pending.length?Date.now()-this.pending[0].created:0,rejected:this.rejected,completed:this.completed,capacity:this.concurrency};}
  close(){this.closed=true;for(const p of this.pending){clearTimeout(p.timer);p.reject(new BusyError('Prix is restarting. Please try again shortly.'));}this.pending=[];}
}
