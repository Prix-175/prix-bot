// HTTP integration: actual API/repositories/SQL; Discord responses are simulated.
import {createRequire} from 'node:module';import {createServer} from 'node:http';
import {readFile,readdir} from 'node:fs/promises';import {fileURLToPath} from 'node:url';import path from 'node:path';
import assert from 'node:assert/strict';import {PGlite} from '@electric-sql/pglite';
import {createGateway} from '../gateway/src/app.mjs';import {sessionStore} from '../gateway/src/store.mjs';import {configureGateway} from '../gateway/src/config.mjs';
import {buildServer} from '../backend/src/server.js';import {createSettingsRepository} from '../backend/src/repositories/settings.js';import {createCommercialRepository} from '../backend/src/repositories/commercial.js';
const require=createRequire(import.meta.url);
import {newSecret,digest} from '../gateway/src/store.mjs';
const root=fileURLToPath(new URL('../',import.meta.url)),front='http://127.0.0.1:5198',api='http://localhost:5199',owner='223456789012345678',guild='323456789012345678';
Object.assign(process.env,{NODE_ENV:'test',PUBLIC_WEBSITE_URL:front,PUBLIC_API_URL:api,DISCORD_REDIRECT_URI:api+'/api/auth/callback',OWNER_USER_ID:owner,CLIENT_ID:'423456789012345678',OWNER_SESSION_SECRET:'s'.repeat(40),PRIX_DASHBOARD_API_KEY:'k'.repeat(40),DISCORD_CLIENT_SECRET:'d'.repeat(40),BOT_TOKEN:'b'.repeat(50),DATABASE_URL:'postgresql://test.invalid/prix',PRIX_API_URL:'http://private-api.test'});
const config=configureGateway(),db=new PGlite();await db.waitReady;
for(const file of (await readdir(root+'database/migrations')).sort())await db.exec(await readFile(root+'database/migrations/'+file,'utf8'));
const pool={async query(sql,args){const r=await db.query(sql,args);return {...r,rowCount:r.rows.length || r.affectedRows || 0};},async connect(){return {...pool,release(){}};}};
const repository=createSettingsRepository(pool),commercialRepository=createCommercialRepository(pool);
const backend=await buildServer({config:{LOG_LEVEL:'error',OWNER_USER_ID:owner,DASHBOARD_API_KEY:process.env.PRIX_DASHBOARD_API_KEY},database:{pool,health:async()=>({ok:true})},publisher:{connected:true,publish:async()=>{}},repository,commercialRepository});
const originalFetch=globalThis.fetch;
globalThis.fetch=async(input,init={})=>{
 const u=new URL(String(input));
 if(u.hostname==='discord.com'){
  if(u.pathname==='/api/oauth2/token')return Response.json({access_token:'test-token-server-only',expires_in:3600});
  if(u.pathname==='/api/v10/users/@me')return Response.json({id:owner,username:'PrixTest'});
  if(u.pathname==='/api/v10/users/@me/guilds')return Response.json([{id:guild,name:'Prix test server',permissions:'32',owner:true,icon:null}]);
  if(u.pathname.endsWith('/channels'))return Response.json([{id:'623456789012345678',name:'general',type:0,permission_overwrites:[]}]);
  if(u.pathname.endsWith('/roles'))return Response.json([{id:guild,name:'@everyone',permissions:'1049600'}]);
  if(u.pathname.includes('/members/'))return Response.json({roles:[],user:{id:owner}});
  if(u.pathname===`/api/v10/guilds/${guild}`)return Response.json({id:guild,name:'Prix test server',owner_id:owner,icon:null,approximate_member_count:200,approximate_presence_count:30});
  throw Error('Unexpected Discord route '+u.pathname);
 }
 if(u.hostname==='private-api.test'){
  const headers=Object.fromEntries(new Headers(init.headers));
  const r=await backend.inject({method:init.method??'GET',url:u.pathname+u.search,headers,...(init.body?{payload:init.body}:{})});
  return new Response(r.body,{status:r.statusCode,headers:r.headers});
 }
 return originalFetch(input,init);
};
const bundle=await import('../gateway/dist/routes.mjs'),gateway=await createGateway({config,store:sessionStore(pool),bundle,logger:false});await gateway.listen({port:5199,host:'127.0.0.1'});
const mime={'.html':'text/html','.js':'text/javascript','.css':'text/css','.jpg':'image/jpeg','.png':'image/png','.svg':'image/svg+xml'};
const server=createServer(async(req,res)=>{
 try{
  const url=new URL(req.url,front);
  if(url.pathname==='/prix-config.js'){res.setHeader('content-type','text/javascript');res.end(`window.PRIX_CONFIG={apiOrigin:${JSON.stringify(api)}}`);return;}
  const target=path.resolve(root+'frontend/dist','.'+decodeURIComponent(url.pathname));
  if(!target.startsWith(path.resolve(root+'frontend/dist')+path.sep)&&url.pathname!=='/')throw Error('Invalid path');
  let file=target;try{if(!path.extname(file))throw Error('route');await readFile(file);}catch{file=root+'frontend/dist/index.html';}
  res.setHeader('content-type',mime[path.extname(file)]??'application/octet-stream');res.end(await readFile(file));
 }catch{res.writeHead(404);res.end('Not found');}
});await new Promise(resolve=>server.listen(5198,resolve));

try {
 const call=(url,options={})=>originalFetch(api+url,{...options,redirect:'manual',headers:{origin:front,...options.headers}});
 const verifier=newSecret();
 const login=await call('/api/auth/login?next=/servers&challenge='+digest(verifier));assert.equal(login.status,307);
 const state=new URL(login.headers.get('location')).searchParams.get('state');
 const cookie=login.headers.getSetCookie()[0].split(';')[0];
 const callback=await call('/api/auth/callback?code=test&state='+state,{headers:{cookie}});assert.equal(callback.status,302);
 const code=new URLSearchParams(new URL(callback.headers.get('location')).hash.slice(1)).get('code');
 const exchange=await call('/api/auth/exchange',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({code,verifier})});assert.equal(exchange.status,200);
 const {session}=await exchange.json();const auth={authorization:'Bearer '+session};
 const directory=await call('/api/servers',{headers:auth});assert.equal(directory.status,200);assert.equal((await directory.json()).servers[0].id,guild);
 console.log('PASS full HTTP login handoff + managed server directory');
 const current=await call('/api/guild-settings/'+guild,{headers:auth});assert.equal(current.status,200);const settings=await current.json();
 settings.prefix='?';
 const saved=await call('/api/guild-settings/'+guild,{method:'PUT',headers:{...auth,'content-type':'application/json'},body:JSON.stringify(settings)});const body=await saved.text();assert.equal(saved.status,200,body);
 assert.equal((await repository.getOrCreate(guild)).prefix,'?');
 assert.equal((await (await call('/api/guild-settings/'+guild,{headers:auth})).json()).prefix,'?');
 console.log('PASS prefix persisted through real API + repository + SQL');
 assert.equal((await call('/api/guild-catalog/'+guild,{headers:auth})).status,200);
 assert.equal((await call('/api/owner/operations',{headers:auth})).status,200);
 assert.equal((await call('/api/auth/session',{method:'DELETE',headers:auth})).status,200);
 assert.equal((await call('/api/guild-settings/'+guild,{headers:auth})).status,401);
 console.log('PASS catalog, owner operations and logout revocation');
 const page=await originalFetch(front+'/dashboard?guild='+guild);assert.equal(page.status,200);const html=await page.text();assert.match(html,/prix-config.js/);
 const script=html.match(/src="([^" ]*assets[^" ]*\.js)"/)[1];const js=await (await originalFetch(front+script)).text();
 for(const secret of [process.env.BOT_TOKEN,process.env.OWNER_SESSION_SECRET,process.env.PRIX_DASHBOARD_API_KEY,'test-token-server-only'])assert.ok(!js.includes(secret));
 console.log('PASS static route fallback + built JS asset + secret checks');
}finally{server.close();await gateway.close();await backend.close();globalThis.fetch=originalFetch;await db.close();}
