// The browser receives only a short-lived opaque Prix session, never Discord tokens.
declare global {interface Window {PRIX_CONFIG?:{apiOrigin?:string}}}
const rawFetch=window.fetch.bind(window);
const tokenKey='prix-web-session-v1', pendingKey='prix-login-pending-v1';
export function apiOrigin(){
 const url=new URL(window.PRIX_CONFIG?.apiOrigin??'');
 const local=['localhost','127.0.0.1'].includes(url.hostname);
 if((url.protocol!=='https:'&&!(local&&url.protocol==='http:'))||url.username||url.password||url.pathname!=='/'||url.search||url.hash||url.hostname.includes('your-prix'))throw new Error('Set the Render API address in prix-config.js before using the dashboard.');
 return url.origin;
}
const bytes=(b:Uint8Array)=>btoa(String.fromCharCode(...b)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
export async function beginLogin(next='/servers'){
 const verifier=bytes(crypto.getRandomValues(new Uint8Array(32)));
 const challenge=bytes(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(verifier))));
 sessionStorage.setItem(pendingKey,JSON.stringify({verifier,created:Date.now()}));
 const url=new URL('/api/auth/login',apiOrigin());url.searchParams.set('challenge',challenge);url.searchParams.set('next',next);
 location.assign(url.href);
}
export function installTransport(){
 window.fetch=async(input,init)=>{
  const request=input instanceof Request?input:null;
  const url=new URL(request?.url??String(input),location.origin);
  if(url.origin!==location.origin||!url.pathname.startsWith('/api/'))return rawFetch(input,init);
  const headers=new Headers(init?.headers??request?.headers);
  const session=sessionStorage.getItem(tokenKey);if(session)headers.set('authorization',`Bearer ${session}`);
  const target=apiOrigin()+url.pathname+url.search;
  const response=await rawFetch(request?new Request(target,request):target,{...init,headers,credentials:'omit',mode:'cors',redirect:'error'});
  if(response.headers.get('x-prix-session-expired')==='true'||url.pathname==='/api/auth/session'&&(init?.method??request?.method)==='DELETE'&&response.ok)sessionStorage.removeItem(tokenKey);
  return response;
 };
 // Ordinary anchors and the existing Next-link shim both use this handler.
 document.addEventListener('click',e=>{
  const a=(e.target as Element)?.closest?.('a');if(!a)return;
  const u=new URL(a.href,location.href);
  if(u.origin===location.origin&&u.pathname.startsWith('/api/invite/')){
   e.preventDefault();void fetch(u.pathname).then(async r=>{const j=await r.json();if(!r.ok)throw Error(j.error??'Invite failed.');const dest=new URL(j.url);if(dest.origin!=='https://discord.com')throw Error('Invalid invite.');location.assign(dest.href);}).catch(error=>alert(error.message));return;
  }
  if(u.origin===location.origin&&u.pathname==='/api/auth/login'){
   e.preventDefault();void beginLogin(u.searchParams.get('next')??'/servers').catch(error=>alert(error.message));
  }
 });
}
export async function finishLogin(){
 if(location.pathname!=='/auth/complete')return;
 const code=new URLSearchParams(location.hash.slice(1)).get('code');
 // Erase the single-use code from browser history before loading UI or assets.
 history.replaceState(null,'','/auth/complete');
 let pending;try{pending=JSON.parse(sessionStorage.getItem(pendingKey)??'null');}catch{}
 sessionStorage.removeItem(pendingKey);
 if(!code||!pending||Date.now()-pending.created>600000)throw new Error('Login expired. Open the home page and sign in again.');
 const r=await rawFetch(apiOrigin()+'/api/auth/exchange',{method:'POST',credentials:'omit',headers:{'content-type':'application/json'},body:JSON.stringify({code,verifier:pending.verifier}),redirect:'error'});
 const j=await r.json();if(!r.ok||typeof j.session!=='string')throw new Error(j.error??'Login could not be completed. Please retry.');
 sessionStorage.setItem(tokenKey,j.session);
 const next=typeof j.next==='string'&&/^\/(?!\/)/.test(j.next)&&!j.next.includes('\\')?j.next:'/servers';
 history.replaceState(null,'',next);
}
