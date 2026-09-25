// Public origins are exact matches. No wildcard origins, client secrets or cookies in UI.
export function configureGateway(env=process.env){
 const parse=(value,label)=>{let u;try{u=new URL(value);}catch{throw Error(`Set ${label}.`);}
 const local=env.NODE_ENV==='test'&&['127.0.0.1','localhost'].includes(u.hostname);
 if((u.protocol!=='https:'&&!(local&&u.protocol==='http:'))||u.username||u.password||u.pathname!=='/'||u.search||u.hash)throw Error(`${label} must be one HTTPS origin.`);return u.origin;};
 const frontend=parse(env.PUBLIC_WEBSITE_URL,'PUBLIC_WEBSITE_URL (InfinityFree HTTPS address)');
 const api=parse(env.PUBLIC_API_URL||(env.RENDER_EXTERNAL_HOSTNAME?`https://${env.RENDER_EXTERNAL_HOSTNAME}`:''),'PUBLIC_API_URL');
 const callback=api+'/api/auth/callback';
 if(env.DISCORD_REDIRECT_URI&&env.DISCORD_REDIRECT_URI!==callback)throw Error('DISCORD_REDIRECT_URI must use the Render web API address + /api/auth/callback.');
 env.DISCORD_REDIRECT_URI=callback;env.ENABLE_LOCAL_OWNER_ACCESS='false';env.ENABLE_CHECKOUT_SANDBOX='false';
 if(!env.PRIX_API_URL&&env.PRIX_API_HOSTPORT){if(!/^[a-zA-Z0-9.-]+:\d{1,5}$/.test(env.PRIX_API_HOSTPORT))throw Error('Invalid private API host/port.');env.PRIX_API_URL='http://'+env.PRIX_API_HOSTPORT;}
 for(const [key,min] of [['PRIX_DASHBOARD_API_KEY',32],['OWNER_SESSION_SECRET',32],['BOT_TOKEN',20],['DISCORD_CLIENT_SECRET',20]])if((env[key]?.length??0)<min||env[key].startsWith('replace-with-'))throw Error(`Set ${key} in Render Environment.`);
 for(const key of ['CLIENT_ID','OWNER_USER_ID'])if(!/^\d{17,20}$/.test(env[key]??''))throw Error(`Set ${key}.`);
 if(!env.PRIX_API_URL||!env.DATABASE_URL)throw Error('Private API/database connection is missing.');
 return {frontend,api};
}
