import Fastify from 'fastify';
import {createRequire} from 'node:module';
const require=createRequire(new URL('../../backend/package.json',import.meta.url));
const rateLimit=require('@fastify/rate-limit');
export async function createGateway({config,store,bundle,health=async()=>true,logger=true}){
 const {routes,NextRequest,seal,unseal,STATE_COOKIE,SESSION_COOKIE,sessionCookieOptions}=bundle;
 const app=Fastify({bodyLimit:8*1024*1024,requestTimeout:30000,logger:logger?{redact:['req.headers.authorization','req.headers.cookie','res.headers.set-cookie'],serializers:{req:r=>({method:r.method,url:r.url?.split('?')[0]})}}:false});
 await app.register(rateLimit,{max:300,timeWindow:'1 minute',keyGenerator:req=>req.ip});
 // Behind Render's proxy, clients may share an IP bucket. Do not trust
 // arbitrary forwarded IP headers to bypass limits. Increase only after monitoring.
 app.addHook('onSend',async(req,reply)=>{
  reply.header('cache-control','no-store').header('referrer-policy','no-referrer').header('x-content-type-options','nosniff').header('x-frame-options','DENY');
  if(config.api.startsWith('https:'))reply.header('strict-transport-security','max-age=31536000');
  reply.header('vary','Origin');
  if(req.headers.origin===config.frontend)reply.header('access-control-allow-origin',config.frontend).header('access-control-expose-headers','x-prix-session-expired, retry-after');
 });
 app.get('/health',async(_req,reply)=>{try{await health();return {status:'ok',service:'prix-web-api'};}catch{return reply.code(503).send({status:'degraded'});}});
 app.get('/',async(_req,reply)=>reply.redirect(config.frontend));
 const compiled=routes.map(r=>({...r,names:[...r.path.matchAll(/\[([^\]]+)\]/g)].map(x=>x[1]),pattern:new RegExp('^'+r.path.replace(/\[([^\]]+)\]/g,'([^/]+)')+'$')}));
 app.route({method:['GET','POST','PUT','DELETE','PATCH','OPTIONS'],url:'/api/*',handler:async(req,reply)=>{
  const url=new URL(req.raw.url,config.api);
  if(url.origin!==config.api)return reply.code(400).send({error:'Invalid request URL.'});
  const path=url.pathname,origin=req.headers.origin;
  if(origin&&origin!==config.frontend&&origin!==config.api)return reply.code(403).send({error:'Origin not allowed.'});
  if(req.method==='OPTIONS'){
   if(origin!==config.frontend)return reply.code(403).send({error:'Origin not allowed.'});
   const headers=String(req.headers['access-control-request-headers']??'').toLowerCase().split(',').map(x=>x.trim()).filter(Boolean);
   if(headers.some(h=>!['authorization','content-type'].includes(h)))return reply.code(403).send({error:'Headers not allowed.'});
   return reply.code(204).header('access-control-allow-methods','GET, POST, PUT, DELETE, OPTIONS').header('access-control-allow-headers','Authorization, Content-Type').send();
  }
  const navigation=['/api/auth/login','/api/auth/callback'].includes(path)&&req.method==='GET';
  if(!['GET','HEAD'].includes(req.method)&&origin!==config.frontend)return reply.code(403).send({error:'Origin not allowed.'});
  if(path==='/api/auth/exchange'&&req.method==='POST'){
   const result=await store.exchange(req.body?.code,req.body?.verifier);return result??reply.code(401).send({error:'Login code expired or invalid. Sign in again.'});
  }
  const route=compiled.find(r=>r.pattern.test(path));
  if(!route)return reply.code(404).send({error:'Route not found.'});
  const fn=route.handlers[req.method];if(typeof fn!=='function')return reply.code(405).send({error:'Method not allowed.'});
  const match=route.pattern.exec(path);const params=Object.fromEntries(route.names.map((n,i)=>[n,decodeURIComponent(match[i+1])]));
  const token=(req.headers.authorization??'').replace(/^Bearer /,'');
  const jar=navigation?null:await store.get(token);
  if(token&&!jar&&!navigation)reply.header('x-prix-session-expired','true');
  const h=new Headers();
  // Host-only OAuth state cookies are used solely in top-level login navigation.
  // Ordinary API calls ignore browser cookies entirely and require opaque sessions.
  if(navigation){if(req.headers.cookie)h.set('cookie',req.headers.cookie);}else if(jar)h.set('cookie',Object.entries(jar).filter(([,v])=>v).map(([k,v])=>`${k}=${v}`).join('; '));
  if(origin===config.frontend||origin===config.api)h.set('origin',config.api);
  if(req.headers['content-type'])h.set('content-type',req.headers['content-type']);
  const body=['GET','HEAD'].includes(req.method)?undefined:JSON.stringify(req.body??{});
  const request=new NextRequest(url,{method:req.method,headers:h,body});
  if(path==='/api/auth/login'){
   const challenge=url.searchParams.get('challenge');
   if(!/^[\w-]{43}$/.test(challenge??''))return reply.code(400).send({error:'Start sign-in from the Prix website.'});
   const response=await fn(request,{params:Promise.resolve(params)});
   const cookie=response.cookies?.get(STATE_COOKIE)?.value;
   if(!cookie)return reply.code(503).send({error:'Discord sign-in is not configured.'});
   const state=await unseal(cookie);response.cookies.set(STATE_COOKIE,await seal({...state,challenge}),sessionCookieOptions(600));
   reply.header('set-cookie',response.headers.getSetCookie());return reply.code(response.status).header('location',response.headers.get('location')).send();
  }
  const response=await fn(request,{params:Promise.resolve(params)});
  if(path==='/api/auth/callback'){
   const state=await unseal(request.cookies.get(STATE_COOKIE)?.value??'');
   const session=response.cookies?.get(SESSION_COOKIE)?.value;
   const decoded=session?await unseal(session):null;
   reply.header('set-cookie',`${STATE_COOKIE}=; Max-Age=0; Path=/; HttpOnly; SameSite=Lax${config.api.startsWith('https:')?'; Secure':''}`);
   if(!decoded||!state?.challenge)return reply.redirect(config.frontend+'/?login=failed');
   const next=typeof state.next==='string'&&/^\/(?!\/)/.test(state.next)&&!state.next.includes('\\')?state.next:'/servers';
   const code=await store.handoff({challenge:state.challenge,cookies:{[SESSION_COOKIE]:session},next,expires:Math.min(decoded.expires,Date.now()+3600000)});
   return reply.redirect(config.frontend+'/auth/complete#code='+encodeURIComponent(code));
  }
  if(jar){
   if(path==='/api/auth/session'&&req.method==='DELETE'&&response.ok)await store.revoke(token);
   else{const patch=Object.fromEntries((response.cookies?.getAll()??[]).map(c=>[c.name,c.maxAge===0?'':c.value]));await store.patch(token,patch);}
  }
  // Bot invitation is fetched with the session before navigating to Discord.
  if(path.startsWith('/api/invite/')&&response.status>=300&&response.status<400){
   const target=new URL(response.headers.get('location'));
   if(target.origin!=='https://discord.com'||target.pathname!=='/oauth2/authorize')throw Error('Unexpected invite target.');
   return {url:target.href};
  }
  for(const [k,v] of response.headers)if(!['set-cookie','x-middleware-set-cookie','content-length','transfer-encoding','connection'].includes(k))reply.header(k,v);
  return reply.code(response.status).send(Buffer.from(await response.arrayBuffer()));
 }});
 app.setErrorHandler((error,req,reply)=>{
  const status=error.statusCode>=400&&error.statusCode<500?error.statusCode:503;
  req.log.error({event:'web_api_request_failed',requestId:req.id,code:error.code??'UPSTREAM_ERROR'},'Request failed');
  reply.code(status).send({error:status===413?'Request too large.':'The request could not be completed. Please retry.',requestId:req.id});
 });
 return app;
}
