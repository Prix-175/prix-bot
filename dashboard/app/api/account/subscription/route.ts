import {FREE_ACCESS_MODE} from "../../../../../shared/src/access-mode.js";
/* The actor comes only from the signed Discord session, never from browser JSON. */
import {NextRequest,NextResponse} from 'next/server';
import {getSession,userGuilds,managesGuild} from '@/server/discord-auth';
import {sameOrigin} from '@/server/owner-auth';
import {prixApiRequest} from '@/server/prix-api';
import {botDiscord} from '@/server/bot-discord';
import {ConnectionError,connectionFailure} from '@/server/connection-errors';
import {readJsonBounded} from '@/server/request-body';
async function handle(request:NextRequest,write=false){
 if(FREE_ACCESS_MODE)return NextResponse.json({code:"COMMERCIAL_PAUSED",error:"Prix is currently free. No subscription or server slots are required."},{status:409,headers:{"cache-control":"no-store"}});
 const requestId=crypto.randomUUID();
 try{
  if(write&&!sameOrigin(request))throw new ConnectionError('CSRF_REJECTED','Cross-origin request rejected.',403);
  const session=await getSession(request);
  if(!session)throw new ConnectionError('LOGIN_REQUIRED','Sign in with Discord.',401);
  let body:{action:'link'|'unlink';guildId:string}|undefined;
  if(write){
   const input=await readJsonBounded(request,2048) as Record<string,unknown>;
   if(!input||typeof input!=='object'||Array.isArray(input)||Object.keys(input).some(k=>!['action','guildId'].includes(k))||!['link','unlink'].includes(String(input.action))||typeof input.guildId!=='string'||!/^\d{17,20}$/.test(input.guildId))throw new ConnectionError('INVALID_INPUT','Choose a valid server action.',400);
   body={action:input.action as 'link'|'unlink',guildId:input.guildId};
   if(body.action==='link'){
    const guild=(await userGuilds(session,{fresh:true})).find(g=>g.id===body!.guildId);
    if(!guild||!managesGuild(guild))throw new ConnectionError('GUILD_ACCESS_DENIED','You need Owner, Administrator or Manage Server permission.',403);
    if(!await botDiscord('/guilds/'+body.guildId,true))throw new ConnectionError('BOT_NOT_INSTALLED','Add Prix to this server before linking premium access.',409);
   }
   // A subscriber may release their own slot even after leaving a server.
   // The API verifies slot ownership; this does not grant dashboard access to that server.
  }
  const result=await prixApiRequest('/v1/account/subscription',{method:write?'POST':'GET',body,actorId:session.user.id,requestId});
  return NextResponse.json(result.data,{status:result.status,headers:{'cache-control':'no-store','x-prix-request-id':requestId}});
 }catch(error){const f=connectionFailure(error,requestId);return NextResponse.json(f.body,{status:f.status,headers:f.headers});}
}
export function GET(request:NextRequest){return handle(request);}
export function POST(request:NextRequest){return handle(request,true);}
