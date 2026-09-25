import test from 'node:test';
import assert from 'node:assert/strict';
import {BoundedQueue} from '../shared/src/runtime/bounded-queue.js';
import {encryptBackup,decryptBackup} from '../scripts/lib/backup-crypto.js';
import {Readable} from 'node:stream';
import {mkdtemp,readFile,writeFile,rm,stat,readdir} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {randomBytes} from 'node:crypto';
import {PGlite} from '@electric-sql/pglite';
import {guildOverview,operationsSnapshot} from '../backend/src/services/operations/overview.js';
import {createSettingsRepository} from '../backend/src/repositories/settings.js';
const pause=ms=>new Promise(r=>setTimeout(r,ms));
test('bounded queue limits running work and per-guild concurrency, including rejected tasks',async()=>{
 const q=new BoundedQueue({concurrency:4,maxPending:200,maxWaitMs:1000,perKey:2});let peak=0,per=0,perPeak=0;
 const jobs=Array.from({length:50},(_,i)=>q.run('guild',async()=>{peak=Math.max(peak,q.active);per++;perPeak=Math.max(perPeak,per);await pause(1);per--;if(i===5)throw new Error('simulated');return i;}));
 const r=await Promise.allSettled(jobs);await pause(0);assert.equal(r.filter(x=>x.status==='fulfilled').length,49);assert.ok(peak<=4&&perPeak<=2);assert.equal(q.active,0);assert.equal(q.pending.length,0);q.close();
});
test('queue overflow and expired pending work never execute; shutdown rejects queued work',async()=>{
 const q=new BoundedQueue({concurrency:1,maxPending:1,maxWaitMs:15,perKey:1});let release,ran=false;
 const a=q.run('a',()=>new Promise(r=>{release=r;}));await pause(0);
 const b=q.run('b',()=>{ran=true;});const rejected=assert.rejects(b,/busy/);
 await assert.rejects(q.run('c',()=>{}),/busy/);await rejected;assert.equal(ran,false);assert.equal(q.active,1);
 const next=q.run('b',()=>{ran=true;});q.close();await assert.rejects(next,/restarting/);release();await a;assert.equal(ran,false);
});
test('one noisy guild does not hold all running slots',async()=>{
 const q=new BoundedQueue({concurrency:2,maxPending:10,maxWaitMs:1000,perKey:1});let release;
 const a=q.run('a',()=>new Promise(r=>{release=r;}));const b=q.run('a',async()=>2);assert.equal(await q.run('b',async()=>3),3);release();await Promise.all([a,b]);q.close();
});
test('encrypted backup round-trip, wrong key, tampering, truncation and existing-file protection',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'prix-backup-test-')),file=join(dir,'data.prixbak'),plain=join(dir,'restored'),key=randomBytes(32).toString('hex'),data=randomBytes(300000);
 try{
  await encryptBackup(Readable.from([data]),file,key);const encoded=await readFile(file);assert.notDeepEqual(encoded,data);
  await decryptBackup(file,plain,key);assert.deepEqual(await readFile(plain),data);await rm(plain);
  await assert.rejects(decryptBackup(file,plain,randomBytes(32).toString('hex')),/authentication/);await assert.rejects(stat(plain));
  const damaged=Buffer.from(encoded);damaged[30]^=1;await writeFile(join(dir,'bad'),damaged);await assert.rejects(decryptBackup(join(dir,'bad'),plain,key),/authentication/);await assert.rejects(stat(plain));
  await writeFile(join(dir,'short'),encoded.subarray(0,10));await assert.rejects(decryptBackup(join(dir,'short'),plain,key),/Invalid/);
  await writeFile(plain,'keep me');await assert.rejects(decryptBackup(file,plain,key));assert.equal(await readFile(plain,'utf8'),'keep me');
  await assert.rejects(encryptBackup(Readable.from(['x']),file,key));assert.deepEqual(await readFile(file),encoded);
 }finally{await rm(dir,{recursive:true,force:true});}
});
test('overview isolates guild metrics and activity; stale heartbeat is not online; ops aggregates omit recipients',async()=>{
 const db=new PGlite();await db.waitReady;
 try{
  for(const name of(await readdir(new URL('../database/migrations/',import.meta.url))).sort())await db.exec(await readFile(new URL('../database/migrations/'+name,import.meta.url),'utf8'));
  const pool={query:async(sql,args)=>{const r=await db.query(sql,args);return {...r,rowCount:r.affectedRows||r.rows.length};}},repository=createSettingsRepository(pool),database={pool},publisher={connected:false};
  const id='222222222222222222';
  await pool.query(`INSERT INTO command_metrics_hourly(bucket_start,guild_id,command_name,success_count,error_count,total_latency_ms) VALUES(NOW(),$1,'utility.ping',9,1,1000),(NOW(),'333333333333333333','utility.ping',900,10,9999)`,[id]);
  await pool.query(`INSERT INTO service_heartbeats(service,checked_at,details) VALUES('bot',NOW(),'{"discord":true,"latencyMs":45,"queue":{"active":2}}')`);
  let r=await guildOverview({database,repository,publisher,guildId:id});assert.equal(r.usage.commands24h,10);assert.equal(r.usage.averageLatencyMs,100);assert.equal(r.health.bot.state,'online');assert.equal(r.health.redis,false);assert.equal(r.health.bot.queue,undefined);
  await pool.query("UPDATE service_heartbeats SET checked_at=NOW()-INTERVAL '2 minutes'");r=await guildOverview({database,repository,publisher,guildId:id});assert.equal(r.health.bot.state,'unknown');assert.equal(r.health.bot.latencyMs,null);
  const ops=await operationsSnapshot(database);assert.equal(ops.services[0].fresh,false);assert.equal(ops.email.pending,0);assert.ok(!JSON.stringify(ops).includes('recipient'));
 }finally{await db.close();}
});
