/* Owner ke private test server par no-money checkout ka end-to-end test.
   Production gateway deliberately absent: environment flag se live charging nahi ho sakti. */
import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import { quoteTest } from '../test-billing.js';
import { sandboxKeys, lookup, seal, unseal, signEvent, validSignature } from './sandbox-crypto.js';
import { PrixError, ConflictError } from '../../../../shared/src/errors.js';
import { DEFAULT_GUILD_SETTINGS } from '../../../../shared/src/settings.js';
const bad = (message, code = 'SANDBOX_REQUEST', statusCode = 400) => new PrixError(message, {code, statusCode});
const input = z.discriminatedUnion('action', [
  z.object({action:z.literal('create'), requestId:z.string().uuid(), tierId:z.string().min(1).max(48), priceIndex:z.number().int().min(0).max(11), promoCode:z.string().max(32).default(''), catalogVersion:z.number().int().positive()}).strict(),
  z.object({action:z.enum(['complete','fail','cancel','status']), orderId:z.string().uuid()}).strict()
]);
const eventSchema = z.object({mode:z.literal('LOCAL_TEST'), id:z.string().uuid(), orderId:z.string().uuid(), status:z.literal('CAPTURED_TEST'), amount:z.number().int().nonnegative(), currency:z.literal('INR'), merchant:z.literal('prix-local-sandbox'), method:z.literal('upi-test'), createdAt:z.number().int()}).strict();
export const publicReceipt = (row, keys) => {
  const { quote } = unseal(keys, row.id, row.encrypted_details);
  return {
    ...quote, id: row.id, mode: 'LOCAL_TEST', status: row.status,
    chargedPaise: 0, automaticRenewal: false, grantsAccess: row.status === 'SIMULATED', accessKind: 'PRIVATE_SERVER_TEST',
    expiresAt: new Date(row.expires_at).toISOString(),
    accessExpiresAt: row.access_expires_at ? new Date(row.access_expires_at).toISOString() : null,
    message: row.status === 'SIMULATED' ? 'Congratulations — your test tier is active for 24 hours. No payment was made.' : 'Local checkout test. No money is collected.'
  };
};
export async function settleSandboxOrder({pool, keys, raw, signature, actorId, guildId, publisher, now = Date.now()}) {
  // Raw bytes verify hote hain, phir parsed event; browser success flag par access nahi milta.
  if (!validSignature(keys, raw, signature)) throw bad('Invalid test event signature.', 'SANDBOX_SIGNATURE', 403);
  let body;
  try { body = eventSchema.parse(JSON.parse(raw)); } catch { throw bad('Invalid test event.'); }
  if (Math.abs(now - body.createdAt) > 300000) throw bad('Test event expired.');
  const client = await pool.connect();
  let result, version;
  try {
    await client.query('BEGIN');
    // Same test guild ke simultaneous attempts serialize hote hain.
    await client.query('SELECT pg_advisory_xact_lock(hashtext($1))', [`prix-checkout-sandbox:${guildId}`]);
    const found = await client.query('SELECT * FROM checkout_sandbox_orders WHERE id=$1 FOR UPDATE',[body.orderId]);
    if (!found.rowCount) throw bad('Test order not found.', 'NOT_FOUND', 404);
    const order = found.rows[0];
    if (order.actor_lookup !== lookup(keys,'actor',actorId) || order.guild_lookup !== lookup(keys,'guild',guildId)) throw bad('Test order access denied.', 'FORBIDDEN', 403);
    const details = unseal(keys, order.id, order.encrypted_details);
    if (details.actorId !== actorId || details.guildId !== guildId || details.receiver !== body.merchant || details.quote.totalPaise !== body.amount || details.quote.currency !== body.currency) throw bad('Test event does not match its order.');
    if (order.status === 'SIMULATED') {
      // Retry par wahi receipt; tier expiry extend nahi hoti.
      result = order;
    } else {
      if (order.status !== 'PENDING' || new Date(order.expires_at).getTime() <= now) throw bad('Test order is cancelled, failed or expired.');
      await client.query('INSERT INTO guild_settings(guild_id,settings) VALUES($1,$2::jsonb) ON CONFLICT(guild_id) DO NOTHING',[guildId,JSON.stringify(DEFAULT_GUILD_SETTINGS)]);
      const current = (await client.query('SELECT settings,version FROM guild_settings WHERE guild_id=$1 FOR UPDATE',[guildId])).rows[0];
      if ((await client.query('SELECT 1 FROM subscription_servers WHERE guild_id=$1',[guildId])).rowCount) throw bad('Unlink account subscription access before using the old private checkout test.');
      const settings = current.settings;
      if (settings.plan !== 'FREE' && (!settings.planExpiresAt || Date.parse(settings.planExpiresAt) > now)) throw bad('Return the private test server to Free before testing another purchase. Existing access was not changed.');
      const accessExpiresAt = new Date(now + 86400000).toISOString();
      const saved = await client.query('UPDATE guild_settings SET settings=$2::jsonb,version=version+1,updated_at=NOW() WHERE guild_id=$1 RETURNING version',[guildId,JSON.stringify({...settings,plan:details.quote.tierCode,planExpiresAt:accessExpiresAt})]);
      version = Number(saved.rows[0].version);
      const receipt = {...details, eventId:body.id, confirmedAt:new Date(now).toISOString(), receiver:'prix-local-sandbox'};
      result = (await client.query("UPDATE checkout_sandbox_orders SET status='SIMULATED',event_lookup=$2,encrypted_details=$3,settled_at=NOW(),access_expires_at=$4 WHERE id=$1 RETURNING *",[order.id,lookup(keys,'event',body.id),seal(keys,order.id,receipt),accessExpiresAt])).rows[0];
      await client.query("INSERT INTO audit_events(guild_id,actor_id,action,target_type,target_id,request_id,metadata) VALUES($1,$2,'CHECKOUT_SANDBOX_ACTIVATED','GUILD',$1,$3,$4::jsonb)",[guildId,actorId,randomUUID(),JSON.stringify({mode:'LOCAL_TEST',chargedPaise:0,tier:details.quote.tierCode,expiresAt:accessExpiresAt})]);
    }
    await client.query('COMMIT');
  } catch (error) { await client.query('ROLLBACK'); throw error; } finally { client.release(); }
  // Redis failure cannot undo a committed receipt. Bot cache also refreshes on TTL.
  if (version) await publisher.publish(guildId,version).catch(()=>{});
  return publicReceipt(result, keys);
}
export function registerCheckoutSandbox(app,{config,authenticate,commercialRepository,database,publisher}) {
  const authorize = async(request,reply) => {
    if (!config.OWNER_USER_ID || request.actor?.id !== config.OWNER_USER_ID) return reply.code(403).send({error:'Owner access required.'});
    if (!/^\d{17,20}$/.test(config.TEST_GUILD_ID ?? '')) return reply.code(400).send({error:'A private TEST_GUILD_ID is required.'});
    if (config.ENABLE_CHECKOUT_SANDBOX !== 'true') return reply.code(412).send({error:'Local checkout testing is disabled. Run npm run prepare:checkout-test and restart Prix.'});
    try { sandboxKeys(config.CHECKOUT_SANDBOX_KEY); } catch { return reply.code(412).send({error:'The local test encryption key is missing or invalid. Run npm run prepare:checkout-test.'}); }
  };
  app.post('/v1/owner/checkout-sandbox',{preHandler:[authenticate,authorize],bodyLimit:4096,config:{rateLimit:{max:20,timeWindow:'1 minute'}}},async(request,reply)=>{
    const parsed=input.safeParse(request.body);
    if (!parsed.success) return reply.code(400).send({error:'Invalid local test request. Payment credentials are not accepted.'});
    const body=parsed.data, keys=sandboxKeys(config.CHECKOUT_SANDBOX_KEY), pool=database.pool, guildId=config.TEST_GUILD_ID, actorId=request.actor.id;
    if (body.action === 'create') {
      const client=await pool.connect();
      try {
        await client.query('BEGIN');
        await client.query("SELECT pg_advisory_xact_lock(hashtext('prix-sandbox-orders'))");
        const existing=await client.query('SELECT * FROM checkout_sandbox_orders WHERE id=$1 FOR UPDATE',[body.requestId]);
        if(existing.rowCount){
          const row=existing.rows[0];
          if(row.actor_lookup!==lookup(keys,'actor',actorId) || row.guild_lookup!==lookup(keys,'guild',guildId)) throw new ConflictError('Test request ID was already used.');
          const data=unseal(keys,row.id,row.encrypted_details);
          if(data.tierId!==body.tierId || data.priceIndex!==body.priceIndex || data.promoCode!==body.promoCode.trim().toUpperCase() || data.catalogVersion!==body.catalogVersion) throw new ConflictError('Test request ID was already used for another order.');
          await client.query('COMMIT');return publicReceipt(row,keys);
        }
      const catalog=await commercialRepository.getOrCreate();
      let quote;
      try { quote=quoteTest(catalog,body); } catch(error) { throw bad(error.message,'INVALID_QUOTE',error.statusCode ?? 400); }
      const tier=catalog.tiers.find(t=>t.id===body.tierId);
      if (!tier || tier.code==='FREE') throw bad('Choose a paid tier to test. No real payment will be collected.');
      const snapshot={...quote,mode:'LOCAL_TEST',tierCode:tier.code,catalogVersion:catalog.version,commandCount:tier.commandIds.length,grantsAccess:false};
        if(quote.promoCode && quote.promoMax){
          const count=await client.query("SELECT COUNT(*)::int AS total FROM checkout_sandbox_orders WHERE promo_lookup=$1 AND (status='SIMULATED' OR (status='PENDING' AND expires_at>NOW()))",[lookup(keys,'promo',quote.promoCode)]);
          if(count.rows[0].total>=quote.promoMax) throw bad('This promo has reached its local-test redemption limit.');
        }
        const details={actorId,guildId,receiver:'prix-local-sandbox',tierId:body.tierId,priceIndex:body.priceIndex,promoCode:body.promoCode.trim().toUpperCase(),catalogVersion:body.catalogVersion,quote:snapshot};
        const saved=await client.query('INSERT INTO checkout_sandbox_orders(id,actor_lookup,guild_lookup,encrypted_details,promo_lookup,expires_at) VALUES($1,$2,$3,$4,$5,$6) RETURNING *',[body.requestId,lookup(keys,'actor',actorId),lookup(keys,'guild',guildId),seal(keys,body.requestId,details),quote.promoCode ? lookup(keys,'promo',quote.promoCode) : null,new Date(Date.now()+900000).toISOString()]);
        await client.query('COMMIT');return publicReceipt(saved.rows[0],keys);
      } catch(error){await client.query('ROLLBACK');throw error;} finally {client.release();}
    }
    const found=await pool.query('SELECT * FROM checkout_sandbox_orders WHERE id=$1',[body.orderId]);
    const order=found.rows[0];
    if(!order || order.actor_lookup!==lookup(keys,'actor',actorId) || order.guild_lookup!==lookup(keys,'guild',guildId)) throw bad('Test order not found.','NOT_FOUND',404);
    if(body.action==='status') return publicReceipt(order,keys);
    if(body.action==='cancel' || body.action==='fail') {
      await pool.query("UPDATE checkout_sandbox_orders SET status=$2 WHERE id=$1 AND status='PENDING'",[order.id,body.action==='cancel'?'CANCELLED':'FAILED']);
      return publicReceipt((await pool.query('SELECT * FROM checkout_sandbox_orders WHERE id=$1',[order.id])).rows[0],keys);
    }
    const details=unseal(keys,order.id,order.encrypted_details);
    // Local fake gateway: never calls a bank or external payment service.
    const raw=JSON.stringify({mode:'LOCAL_TEST',id:randomUUID(),orderId:order.id,status:'CAPTURED_TEST',amount:details.quote.totalPaise,currency:'INR',merchant:'prix-local-sandbox',method:'upi-test',createdAt:Date.now()});
    return settleSandboxOrder({pool,keys,raw,signature:signEvent(keys,raw),actorId,guildId,publisher});
  });
}

// Only synthetic receipts. Never apply this retention rule to live transaction records.
export async function cleanupSandboxReceipts(pool) {
  await pool.query("DELETE FROM checkout_sandbox_orders WHERE created_at < NOW()-INTERVAL '30 days' AND expires_at < NOW() AND (access_expires_at IS NULL OR access_expires_at < NOW())");
}
