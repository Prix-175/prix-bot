/* Account access and its ten server slots. These controls grant complimentary access only. */
import {z} from 'zod';
import {PrixError} from '../../../shared/src/errors.js';
import {DEFAULT_GUILD_SETTINGS} from '../../../shared/src/settings.js';
import {activeTier} from '../../../shared/src/public-site.js';
const id=z.string().regex(/^\d{17,20}$/);
const fail=(message,statusCode=409)=>{throw new PrixError(message,{code:'SUBSCRIPTION_ACCESS',statusCode});};
export const slotInput=z.object({action:z.enum(['link','unlink']),guildId:id}).strict();
const ownerInput=z.discriminatedUnion('action',[
 z.object({action:z.literal('grant'),userId:id,tierId:z.string().min(1).max(80),days:z.number().int().min(1).max(366),version:z.number().int().min(0)}).strict(),
 z.object({action:z.literal('revoke'),userId:id,version:z.number().int().min(1)}).strict()
]);
async function notify(publisher,ids){
 // Publish after commit. If Redis is unavailable, the bot's bounded cache TTL is the fallback.
 await Promise.allSettled(ids.map(guildId=>publisher.publish(guildId,0)));
}
export function createSubscriptionService(pool,publisher){
 async function read(userId){
  const result=await pool.query(`SELECT user_id,tier_code,status,source,expires_at,version,
   (status='ACTIVE' AND expires_at>NOW()) AS active FROM account_subscriptions WHERE user_id=$1`,[userId]);
  const row=result.rows[0];
  const links=await pool.query('SELECT guild_id AS "guildId",slot,linked_at AS "linkedAt" FROM subscription_servers WHERE user_id=$1 ORDER BY slot',[userId]);
  return {subscription:row?{tierCode:row.tier_code,status:row.active?'ACTIVE':row.status==='REVOKED'?'REVOKED':'EXPIRED',source:row.source,expiresAt:new Date(row.expires_at).toISOString(),version:row.version}:null,servers:links.rows,used:links.rows.length,maxServers:10,automaticRenewal:false,livePayments:false};
 }
 async function change(userId,{action,guildId}){
  const client=await pool.connect();
  try{
   await client.query('BEGIN');
   // Account lock serializes simultaneous additions. Slot constraints also enforce the cap in SQL.
   const sub=(await client.query("SELECT *, (status='ACTIVE' AND expires_at>NOW()) AS active FROM account_subscriptions WHERE user_id=$1 FOR UPDATE",[userId])).rows[0];
   if(!sub)fail('No account subscription is available.',403);
   if(action==='link'&&!sub.active)fail('Your account subscription is not active.',403);
   // Guild advisory lock coordinates two different subscribers claiming the same server.
   await client.query("SELECT pg_advisory_xact_lock(hashtextextended('prix-sub-guild:' || $1,0))",[guildId]);
   const existing=(await client.query('SELECT user_id FROM subscription_servers WHERE guild_id=$1',[guildId])).rows[0];
   if(action==='unlink'){
    if(existing&&existing.user_id!==userId)fail('This server is not linked to your subscription.',403);
    await client.query('DELETE FROM subscription_servers WHERE guild_id=$1 AND user_id=$2',[guildId,userId]);
   }else if(existing){
    if(existing.user_id!==userId)fail('This server is already linked to another account. Ask that subscriber to unlink it.');
   }else{
    const slots=(await client.query('SELECT slot FROM subscription_servers WHERE user_id=$1',[userId])).rows.map(r=>r.slot);
    const slot=Array.from({length:10},(_,i)=>i+1).find(n=>!slots.includes(n));
    if(!slot)fail('All 10 server slots are in use. Remove one server first.');
    await client.query('INSERT INTO guild_settings(guild_id,settings) VALUES($1,$2::jsonb) ON CONFLICT DO NOTHING',[guildId,JSON.stringify(DEFAULT_GUILD_SETTINGS)]);
    const base=(await client.query('SELECT settings FROM guild_settings WHERE guild_id=$1 FOR UPDATE',[guildId])).rows[0].settings;
    if(base.plan&&base.plan!=='FREE'&&(!base.planExpiresAt||Date.parse(base.planExpiresAt)>Date.now()))fail('This server already has separate access. Return its existing test access to Free first.');
    await client.query('INSERT INTO subscription_servers(guild_id,user_id,slot) VALUES($1,$2,$3)',[guildId,userId,slot]);
   }
   // Settings version changes prevent an old editor tab silently overwriting newer state.
   await client.query('UPDATE guild_settings SET version=version+1,updated_at=NOW() WHERE guild_id=$1',[guildId]);
   await client.query('INSERT INTO subscription_events(user_id,actor_id,action,guild_id) VALUES($1,$1,$2,$3)',[userId,action==='link'?'SERVER_LINKED':'SERVER_UNLINKED',guildId]);
   await client.query('COMMIT');
  }catch(e){await client.query('ROLLBACK');throw e;}finally{client.release();}
  await notify(publisher,[guildId]);return read(userId);
 }
 async function ownerChange(actorId,input,tier){
  const client=await pool.connect();let linked=[];
  try{
   await client.query('BEGIN');
   // Also serialize the first grant, when no account row exists yet.
   await client.query("SELECT pg_advisory_xact_lock(hashtextextended('prix-sub-user:' || $1,0))",[input.userId]);
   const current=(await client.query('SELECT version FROM account_subscriptions WHERE user_id=$1 FOR UPDATE',[input.userId])).rows[0];
   if((current?.version??0)!==input.version)fail('Account access changed. Reload before saving.');
   if(input.action==='grant')await client.query(`INSERT INTO account_subscriptions(user_id,tier_code,status,expires_at)
    VALUES($1,$2,'ACTIVE',NOW()+($3::int * INTERVAL '1 day')) ON CONFLICT(user_id) DO UPDATE
    SET tier_code=$2,status='ACTIVE',expires_at=NOW()+($3::int * INTERVAL '1 day'),version=account_subscriptions.version+1,updated_at=NOW()`,[input.userId,tier.code,input.days]);
   else await client.query("UPDATE account_subscriptions SET status='REVOKED',version=version+1,updated_at=NOW() WHERE user_id=$1",[input.userId]);
   linked=(await client.query('SELECT guild_id FROM subscription_servers WHERE user_id=$1 ORDER BY guild_id',[input.userId])).rows.map(r=>r.guild_id);
   if(linked.length)await client.query('UPDATE guild_settings SET version=version+1,updated_at=NOW() WHERE guild_id=ANY($1::text[])',[linked]);
   await client.query('INSERT INTO subscription_events(user_id,actor_id,action) VALUES($1,$2,$3)',[input.userId,actorId,input.action==='grant'?'COMPLIMENTARY_ACCESS_GRANTED':'ACCESS_REVOKED']);
   await client.query('COMMIT');
  }catch(e){await client.query('ROLLBACK');throw e;}finally{client.release();}
  await notify(publisher,linked);return read(input.userId);
 }
 return {read,change,ownerChange};
}
export function registerSubscriptions(app,{authenticate,config,database,publisher,commercialRepository}){
 const service=createSubscriptionService(database.pool,publisher);
 const member=async(req,reply)=>{if(!id.safeParse(req.actor?.id).success)return reply.code(401).send({error:'Sign in with Discord.'});};
 const owner=async(req,reply)=>{if(!config.OWNER_USER_ID||req.actor?.id!==config.OWNER_USER_ID)return reply.code(403).send({error:'Owner access required.'});};
 app.get('/v1/account/subscription',{preHandler:[authenticate,member]},req=>service.read(req.actor.id));
 app.post('/v1/account/subscription',{preHandler:[authenticate,member]},async(req,reply)=>{
  const parsed=slotInput.safeParse(req.body);if(!parsed.success)return reply.code(400).send({error:'Invalid server action.'});
  // The authenticated dashboard proxy freshly verifies Discord manager permission and bot presence for links.
  return service.change(req.actor.id,parsed.data);
 });
 app.get('/v1/owner/subscriptions/:userId',{preHandler:[authenticate,owner]},async(req,reply)=>{
  if(!id.safeParse(req.params.userId).success)return reply.code(400).send({error:'Invalid Discord user ID.'});
  return service.read(req.params.userId);
 });
 app.post('/v1/owner/subscriptions',{preHandler:[authenticate,owner]},async(req,reply)=>{
  const parsed=ownerInput.safeParse(req.body);if(!parsed.success)return reply.code(400).send({error:'Check user ID, duration and current version.'});
  let tier;
  if(parsed.data.action==='grant'){
   tier=(await commercialRepository.getOrCreate()).tiers.find(t=>t.id===parsed.data.tierId&&t.code!=='FREE'&&activeTier(t));
   if(!tier)return reply.code(400).send({error:'Choose an active premium tier from Plan Maker.'});
  }
  return service.ownerChange(req.actor.id,parsed.data,tier);
 });
}
