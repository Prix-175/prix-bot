// Optional full browser check. Uses fake Discord responses and an isolated PGlite DB.
import {createRequire} from 'node:module';import {createServer} from 'node:http';
import {readFile,readdir} from 'node:fs/promises';import {fileURLToPath} from 'node:url';import path from 'node:path';
import assert from 'node:assert/strict';import {PGlite} from '@electric-sql/pglite';
import {createGateway} from '../gateway/src/app.mjs';import {sessionStore} from '../gateway/src/store.mjs';import {configureGateway} from '../gateway/src/config.mjs';
import {buildServer} from '../backend/src/server.js';import {createSettingsRepository} from '../backend/src/repositories/settings.js';import {createCommercialRepository} from '../backend/src/repositories/commercial.js';
const require=createRequire(import.meta.url);
const {chromium}=process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES?require(process.env.CODEX_PRIMARY_RUNTIME_NODE_MODULES+'/playwright'):require('playwright');
const root=fileURLToPath(new URL('../',import.meta.url)),front='http://127.0.0.1:5198',api='http://localhost:5199',owner='223456789012345678',guild='323456789012345678';
Object.assign(process.env,{NODE_ENV:'test',PUBLIC_WEBSITE_URL:front,PUBLIC_API_URL:api,DISCORD_REDIRECT_URI:api+'/api/auth/callback',OWNER_USER_ID:owner,CLIENT_ID:'423456789012345678',OWNER_SESSION_SECRET:'s'.repeat(40),PRIX_DASHBOARD_API_KEY:'k'.repeat(40),DISCORD_CLIENT_SECRET:'d'.repeat(40),BOT_TOKEN:'b'.repeat(50),DATABASE_URL:'postgresql://test.invalid/prix',PRIX_API_URL:'http://private-api.test'});
const config=configureGateway(),db=new PGlite();await db.waitReady;
for(const file of (await readdir(root+'database/migrations')).sort())await db.exec(await readFile(root+'database/migrations/'+file,'utf8'));
const pool={async query(sql,args){const r=await db.query(sql,args);return {...r,rowCount:r.rows.length || r.affectedRows || 0};},async connect(){return {...pool,release(){}};}};
const repository=createSettingsRepository(pool),commercialRepository=createCommercialRepository(pool);
const backend=await buildServer({config:{LOG_LEVEL:'silent',OWNER_USER_ID:owner,DASHBOARD_API_KEY:process.env.PRIX_DASHBOARD_API_KEY},database:{pool,health:async()=>({ok:true})},publisher:{connected:true,publish:async()=>{}},repository,commercialRepository});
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
let browser;const errors=[];
try{
 browser=await chromium.launch({headless:true,args:['--no-sandbox']});const context=await browser.newContext();const page=await context.newPage();
 page.on('pageerror',e=>errors.push(e.message));
 await context.route('https://discord.com/oauth2/authorize**',route=>{const u=new URL(route.request().url());return route.fulfill({status:302,headers:{location:api+'/api/auth/callback?code=test&state='+u.searchParams.get('state')}});});
 await page.goto(front);await page.getByRole('heading',{name:/Your community/i}).waitFor();
 console.log('PASS static landing rendered');
 await page.getByRole('link',{name:'Sign in with Discord',exact:true}).click();await page.waitForURL(front+'/servers');await page.getByText('Prix test server',{exact:true}).first().waitFor();
 console.log('PASS real browser cross-origin OAuth roundtrip + server list');
 const session=await page.evaluate(()=>sessionStorage.getItem('prix-web-session-v1'));assert.match(session,/^[\w-]{43}$/);
 assert.equal((await context.cookies(api)).some(c=>c.name==='prix_discord_session'),false);
 await page.goto(front+'/dashboard?guild='+guild+'&view=identity');const prefix=page.locator('input[maxlength="5"]');await prefix.waitFor();await prefix.fill('?');
 const saved=page.waitForResponse(r=>r.url().includes('/api/guild-settings/')&&r.request().method()==='PUT');await page.getByRole('button',{name:'Save changes',exact:true}).click();const result=await saved;assert.equal(result.status(),200,await result.text());
 assert.equal((await repository.getOrCreate(guild)).prefix,'?');await page.reload();await prefix.waitFor();assert.equal(await prefix.inputValue(),'?');console.log('PASS prefix save persists through real backend/repository/SQL and reload');
 await page.goto(front+'/owner/operations');await page.getByRole('heading').first().waitFor();console.log('PASS owner page rendered');
 await page.goto(front+'/commands');await page.getByRole('heading',{name:'Commands and usage'}).waitFor();console.log('PASS command library rendered');
 await page.setViewportSize({width:390,height:844});await page.goto(front+'/');await page.getByRole('heading',{name:/Your community/i}).waitFor();assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+2),true);console.log('PASS mobile landing width');
 const logout=await page.evaluate(async()=>{const r=await fetch('/api/auth/session',{method:'DELETE'});return r.status;});assert.equal(logout,200);assert.equal(await page.evaluate(()=>sessionStorage.getItem('prix-web-session-v1')),null);console.log('PASS browser logout revokes session');
 assert.deepEqual(errors,[]);
 console.log('PASS no browser runtime exceptions');
}finally{if(browser)await browser.close();server.close();await gateway.close();await backend.close();globalThis.fetch=originalFetch;await db.close();}
