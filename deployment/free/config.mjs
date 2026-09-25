// Single-service beta: public gateway + local API + bot share one Render instance.
import {createHmac} from 'node:crypto';
import {configureGateway} from '../../gateway/src/config.mjs';
export function freeEnvironment(source=process.env){
 const env={...source,NODE_ENV:'production'};
 const port=Number(env.PORT||10000);
 if(!Number.isInteger(port)||port<1024||port>65535||[3100,4100,18012,18013,19099].includes(port))throw Error('Invalid public PORT. Leave Render PORT unchanged.');
 let db;try{db=new URL(env.DATABASE_URL);}catch{throw Error('Set DATABASE_URL to the cloud PostgreSQL connection URL.');}
 if(!['postgres:','postgresql:'].includes(db.protocol)||['localhost','127.0.0.1','[::1]','postgres'].includes(db.hostname))throw Error('DATABASE_URL must use cloud PostgreSQL, not your PC or Docker hostname.');
 if(/-pooler\./.test(db.hostname))throw Error('Use a direct PostgreSQL connection; the bot lease needs a persistent database session.');
 const secret=env.OWNER_SESSION_SECRET??'';
 if(secret.length<32||secret.startsWith('replace-with-'))throw Error('Set OWNER_SESSION_SECRET to a random secret of at least 32 characters.');
 // One stored owner secret derives a distinct internal key; nothing goes to browser.
 const apiKey=createHmac('sha256',secret).update('prix:free-web:private-api:v1').digest('base64url');
 Object.assign(env,{PORT:String(port),API_HOST:'127.0.0.1',API_PORT:'3100',PRIX_API_URL:'http://127.0.0.1:3100',PRIX_API_HOSTPORT:'',
 DASHBOARD_API_KEY:apiKey,PRIX_DASHBOARD_API_KEY:apiKey,REDIS_URL:'',HEALTH_HOST:'127.0.0.1',HEALTH_PORT:'4100',
 ENABLE_LOCAL_OWNER_ACCESS:'false',ENABLE_CHECKOUT_SANDBOX:'false',BILLING_ENABLED:'false',TRUST_PROXY:'false',
 SETTINGS_CACHE_TTL_MS:'15000',COMMAND_CONCURRENCY:'8',COMMAND_QUEUE_LIMIT:'50',DEPLOY_SLASH_COMMANDS:env.DEPLOY_SLASH_COMMANDS||'false'});
 // Clear stale PC callback; the gateway computes its callback from its public URL.
 delete env.DISCORD_REDIRECT_URI;
 configureGateway(env);
 return env;
}
