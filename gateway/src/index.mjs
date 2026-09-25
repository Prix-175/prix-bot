import {createRequire} from 'node:module';
import {setTimeout as wait} from 'node:timers/promises';
import {configureGateway} from './config.mjs';
import {sessionStore} from './store.mjs';
import {createGateway} from './app.mjs';
import {readMigrations,schemaReady} from '../../shared/src/deployment/schema.js';
const require=createRequire(new URL('../../backend/package.json',import.meta.url));
const {Pool}=require('pg');
const config=configureGateway();
const pool=new Pool({connectionString:process.env.DATABASE_URL,max:5,connectionTimeoutMillis:10000,statement_timeout:15000});
pool.on('error',()=>console.error('[Prix] Web session database temporarily unavailable.'));
const migrations=await readMigrations(new URL('../../database/migrations/',import.meta.url));
let ready=false;
for(let n=0;n<120;n++){if(await schemaReady(pool,migrations)){ready=true;break;}if(n%12===0)console.log('[Prix] Waiting for API database migrations...');await wait(5000);}
if(!ready){await pool.end();throw Error('API migrations not ready. Check prix-api logs.');}
const store=sessionStore(pool),bundle=await import('../dist/routes.mjs');
const app=await createGateway({config,store,bundle,health:()=>pool.query('SELECT 1')});
let cleaning=false;
const timer=setInterval(async()=>{if(cleaning)return;cleaning=true;try{await store.clean();}catch{console.warn('[Prix] Session cleanup will retry.');}finally{cleaning=false;}},60000).unref();
await app.listen({host:'0.0.0.0',port:Number(process.env.PORT||10000)});
let stopping=false;
for(const signal of ['SIGINT','SIGTERM'])process.once(signal,async()=>{if(stopping)return;stopping=true;clearInterval(timer);const hard=setTimeout(()=>process.exit(1),15000).unref();await app.close();await pool.end();clearTimeout(hard);process.exit(0);});
