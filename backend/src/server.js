import {isDeepStrictEqual} from "node:util";
import {FREE_ACCESS_MODE,commercialPathPaused} from "../../shared/src/access-mode.js";
import {runtimeCatalog} from "../../shared/src/free-catalog.js";
import {registerSubscriptions} from './services/subscriptions.js';
import {guildOverview,operationsSnapshot} from "./services/operations/overview.js";
/* HTTP API routes, access checks aur error replies yahan set hote hain. */
import { requestRateKey, hasServiceCredential, clientFailure } from "./middleware/request-security.js";
import { registerEmailRoutes } from "./services/email.js";
import { publicCatalog, activeTier } from "../../shared/src/public-site.js";
import { registerCheckoutSandbox } from "./services/billing/checkout-sandbox.js";
import { registerTestBilling } from "./services/test-billing.js";
import { policyFor, restrictedChanges } from "../../shared/src/command-policy.js";
import Fastify from "fastify";
import helmet from "@fastify/helmet";
import rateLimit from "@fastify/rate-limit";
import { randomUUID } from "node:crypto";
import { publicError } from "../../shared/src/errors.js";
import { createDashboardAuth } from "./middleware/auth.js";
import { guildIdSchema, guildSettingsSchema } from "./schemas/settings.js";
import { commercialCatalogSchema } from "./schemas/commercial.js";
import { COMMAND_CATALOG, COMMAND_CATEGORIES } from "../../shared/src/command-catalog.js";
export async function buildServer({
  config,
  database,
  repository,
  commercialRepository,
  publisher
}) {
  const app = Fastify({
    logger: {
      level: config.LOG_LEVEL,
      redact: ["req.headers.authorization", "headers.authorization", "req.headers.cookie", "res.headers.set-cookie"],
      serializers: {
        req: r => ({
          id: r.id,
          method: r.method,
          url: r.url?.split("?")[0]
        })
      }
    },
    bodyLimit: 256 * 1024,
    requestIdHeader: "x-prix-request-id",
    genReqId: () => randomUUID(),
    trustProxy: config.TRUST_PROXY
  });
  await app.register(helmet, {
    contentSecurityPolicy: false,
    referrerPolicy: {
      policy: "no-referrer"
    }
  });
  app.addHook("onSend", async (_request, reply) => {
    reply.header("x-content-type-options", "nosniff");
    reply.header("x-frame-options", "DENY");
    reply.header("permissions-policy", "camera=(), microphone=(), geolocation=()");
    reply.header("cache-control", "no-store");
  });
  await app.register(rateLimit, {
    max: req => hasServiceCredential(req, config.DASHBOARD_API_KEY) ? 600 : 60,
    timeWindow: "1 minute",
    keyGenerator: req => requestRateKey(req, config.DASHBOARD_API_KEY)
  });
  app.get("/health", async (_request, reply) => {
    try {
      const db = await database.health();
      return {
        status: "ok",
        database: db,
        redis: publisher.connected,
        uptimeSeconds: Math.round(process.uptime())
      };
    } catch {
      return reply.code(503).send({
        status: "degraded",
        database: {
          ok: false
        },
        redis: publisher.connected
      });
    }
  });
  // Commercial handlers remain registered below, but are unreachable while paused.
  app.addHook('onRequest',async(request,reply)=>{
    if(commercialPathPaused(request.url))return reply.code(409).send({code:'COMMERCIAL_PAUSED',error:'Prix is currently free. Payments, tier grants and subscription slots are paused.'});
  });
  const authenticate = createDashboardAuth(config.DASHBOARD_API_KEY);
  app.get('/v1/guilds/:guildId/overview', {preHandler:authenticate}, async (request,reply)=>{
    if(!guildIdSchema.safeParse(request.params.guildId).success)return reply.code(400).send({error:'Invalid server.'});
    return guildOverview({database,repository,publisher,guildId:request.params.guildId});
  });
  app.get('/v1/owner/operations', {preHandler:authenticate}, async (request,reply)=>{
    if(!config.OWNER_USER_ID||request.actor.id!==config.OWNER_USER_ID)return reply.code(403).send({error:'Owner access required.'});
    return operationsSnapshot(database);
  });
  app.post('/v1/directory/delegated', {
    preHandler: authenticate
  }, async (request, reply) => {
    const ids = request.body?.guildIds;
    if (!Array.isArray(ids) || ids.length > 2000 || ids.some(id => !guildIdSchema.safeParse(id).success)) return reply.code(400).send({
      error: 'Invalid server directory.'
    });
    const result = await database.pool.query("SELECT guild_id FROM guild_settings WHERE guild_id=ANY($1::text[]) AND jsonb_array_length(COALESCE(settings->'dashboard'->'managerRoleIds','[]'::jsonb))>0", [ids]);
    return {
      guildIds: result.rows.map(r => r.guild_id)
    };
  });
  app.get('/v1/public/catalog', {
    preHandler: authenticate
  }, async () => publicCatalog(await commercialRepository.getOrCreate()));
  app.get('/v1/public/status', {
    preHandler: authenticate
  }, async (_request, reply) => {
    let db = false;
    try {
      db = !!(await database.health()).ok;
    } catch {}
    return reply.code(db ? 200 : 503).send({
      api: true,
      database: db,
      redis: !!publisher.connected,
      checkedAt: new Date().toISOString()
    });
  });
  app.get('/v1/guilds/:guildId/catalog', {
    preHandler: authenticate
  }, async () => {
    const catalog = await commercialRepository.getOrCreate();
    return {
      ...runtimeCatalog(catalog),
      promos: [],
      website: undefined
    };
  });
  app.get('/v1/guilds/:guildId/activity', {
    preHandler: authenticate
  }, async (request, reply) => {
    if (!guildIdSchema.safeParse(request.params.guildId).success) return reply.code(400).send({
      error: 'Invalid server.'
    });
    const filter = ['all', 'moderation', 'automod', 'settings', 'community'].includes(request.query.kind) ? request.query.kind : 'all';
    const before = request.query.before ? new Date(request.query.before) : new Date();
    if (Number.isNaN(before.valueOf())) return reply.code(400).send({
      error: 'Invalid date.'
    });
    const result = await database.pool.query(`SELECT * FROM (
      SELECT id::text,action,actor_id,target_id,created_at,CASE WHEN action ILIKE '%AUTOMOD%' THEN 'automod' WHEN action ILIKE '%SETTINGS%' THEN 'settings' ELSE 'moderation' END AS kind FROM audit_events WHERE guild_id=$1
      UNION ALL SELECT id::text,action,NULL::text AS actor_id,target_id,created_at,'community' AS kind FROM community_events WHERE guild_id=$1
    ) e WHERE ($2='all' OR kind=$2) AND created_at<$3 ORDER BY created_at DESC LIMIT 50`, [request.params.guildId, filter, before]);
    return {
      events: result.rows
    };
  });
  app.get('/v1/guilds/:guildId/stats', {
    preHandler: authenticate
  }, async (request, reply) => {
    if (!guildIdSchema.safeParse(request.params.guildId).success) return reply.code(400).send({
      error: 'Invalid server.'
    });
    const metrics = await database.pool.query(`SELECT COALESCE(SUM(success_count+error_count),0)::int AS commands FROM command_metrics_hourly WHERE guild_id=$1 AND bucket_start>NOW()-INTERVAL '24 hours'`, [request.params.guildId]);
    return {
      commands24h: metrics.rows[0]?.commands ?? 0
    };
  });
  registerSubscriptions(app, {authenticate, config, database, publisher, commercialRepository});
  registerCheckoutSandbox(app, {config, authenticate, commercialRepository, database, publisher});
  registerTestBilling(app, {
    authenticate,
    commercialRepository,
    database
  });
  registerEmailRoutes(app, {
    config,
    database,
    authenticate
  });
  app.get("/v1/guilds/:guildId/settings", {
    preHandler: authenticate
  }, async (request, reply) => {
    const parsed = guildIdSchema.safeParse(request.params.guildId);
    if (!parsed.success) return reply.code(400).send({
      error: "Invalid Discord server ID.",
      code: "INVALID_GUILD_ID",
      requestId: request.id
    });
    return repository.getOrCreate(parsed.data);
  });
  app.put("/v1/guilds/:guildId/settings", {
    preHandler: authenticate,
    bodyLimit: 2 * 1024 * 1024
  }, async (request, reply) => {
    const guildId = guildIdSchema.safeParse(request.params.guildId);
    const body = guildSettingsSchema.safeParse(request.body);
    if (!guildId.success || !body.success || body.data.guildId !== guildId.data) {
      return reply.code(400).send({
        error: "Settings validation failed.",
        code: "INVALID_SETTINGS",
        details: body.success ? [] : body.error.issues.map(issue => ({
          path: issue.path.join("."),
          message: issue.message
        })).slice(0, 20),
        requestId: request.id
      });
    }
    const current = await repository.getOrCreate(guildId.data);
    const catalog = await commercialRepository.getOrCreate();
    for (const [id, overrides] of Object.entries(body.data.commands)) {
      const denied = restrictedChanges(current.commands?.[id], overrides, policyFor(catalog, current.plan, id));
      if (denied.length) return reply.code(403).send({
        error: "This server cannot change: " + id + " / " + denied.join(", "),
        code: "CUSTOMIZATION_UNAVAILABLE"
      });
    }
    const tier = runtimeCatalog(catalog).tiers.find(t => t.code === current.plan);
    const wordLimit = Math.min(10000, tier?.limits?.blockedWords ?? 50);
    if (body.data.automod.blockedWords.length > wordLimit) return reply.code(400).send({
      error: `${current.plan} allows ${wordLimit} blocked words. Edit the limit in Plan Maker first.`,
      code: "PLAN_LIMIT"
    });
    const saved = await repository.update(guildId.data, body.data, request.actor.id, request.id);
    await publisher.publish(guildId.data, saved.version).catch(error => request.log.warn({
      err: error
    }, "Settings cache notification failed"));
    return saved;
  });
  app.post('/v1/owner/test-tier', {
    preHandler: authenticate
  }, async (request, reply) => {
    if (!config.OWNER_USER_ID || request.actor.id !== config.OWNER_USER_ID) return reply.code(403).send({
      error: 'Owner access required.',
      code: 'OWNER_REQUIRED'
    });
    const guildId = config.TEST_GUILD_ID;
    if (!guildIdSchema.safeParse(guildId).success) return reply.code(400).send({
      error: 'Set TEST_GUILD_ID to your private test server first.'
    });
    const catalog = await commercialRepository.getOrCreate(),
      tier = catalog.tiers.find(t => t.id === request.body?.tierId && activeTier(t));
    if (!tier) return reply.code(400).send({
      error: 'Choose an active tier.'
    });
    await repository.getOrCreate(guildId);
    const client = await database.pool.connect();
    let saved;
    try {
      await client.query('BEGIN');
      const current = await client.query('SELECT settings FROM guild_settings WHERE guild_id=$1 FOR UPDATE', [guildId]);
      if ((await client.query('SELECT 1 FROM subscription_servers WHERE guild_id=$1', [guildId])).rowCount) throw new Error('Unlink this server from its account subscription before using legacy test access.');
      const settings = {
        ...current.rows[0].settings,
        plan: tier.code,
        planExpiresAt: tier.code === 'FREE' ? null : new Date(Date.now() + 86400000).toISOString()
      };
      saved = await client.query('UPDATE guild_settings SET settings=$2::jsonb,version=version+1,updated_at=NOW() WHERE guild_id=$1 RETURNING version', [guildId, JSON.stringify(settings)]);
      await client.query("INSERT INTO audit_events(guild_id,actor_id,action,target_type,target_id,request_id,metadata) VALUES($1,$2,'OWNER_TEST_TIER','GUILD',$1,$3,$4::jsonb)", [guildId, request.actor.id, request.id, JSON.stringify({
        tier: tier.code,
        expiresAt: settings.planExpiresAt
      })]);
      await client.query('COMMIT');
    } catch (e) {
      await client.query('ROLLBACK');
      throw e;
    } finally {
      client.release();
    }
    await publisher.publish(guildId, Number(saved.rows[0].version)).catch(() => {});
    return {
      guildId,
      tier: tier.name,
      message: tier.code === 'FREE' ? 'Test server returned to Free.' : 'Test tier activated for 24 hours. No payment was made.'
    };
  });
  const ownerOnly = async (request, reply) => {
    // The dashboard performs the user/session check; this second check protects
    // the owner API if it is ever reached by another internal client.
    if (!config.OWNER_USER_ID || request.actor?.id !== config.OWNER_USER_ID) return reply.code(403).send({
      error: "Owner access required.",
      code: "OWNER_REQUIRED",
      requestId: request.id
    });
  };
  app.get("/v1/owner/commands", {
    preHandler: [authenticate, ownerOnly]
  }, async () => ({
    categories: COMMAND_CATEGORIES,
    commands: COMMAND_CATALOG
  }));
  app.get("/v1/owner/catalog", {
    preHandler: [authenticate, ownerOnly]
  }, async () => commercialRepository.getOrCreate());
  app.put("/v1/owner/catalog", {
    preHandler: [authenticate, ownerOnly],
    bodyLimit: 8 * 1024 * 1024
  }, async (request, reply) => {
    const body = commercialCatalogSchema.safeParse(request.body);
    if (!body.success) return reply.code(400).send({
      error: "Plan catalog validation failed.",
      code: "INVALID_COMMERCIAL_CATALOG",
      details: body.error.issues.map(issue => ({
        path: issue.path.join("."),
        message: issue.message
      })).slice(0, 20),
      requestId: request.id
    });
    if(FREE_ACCESS_MODE){
      const stored=commercialCatalogSchema.parse(await commercialRepository.getOrCreate());
      if(!isDeepStrictEqual(body.data.tiers,stored.tiers)||!isDeepStrictEqual(body.data.promos,stored.promos))return reply.code(409).send({code:'COMMERCIAL_PAUSED',error:'Tier and promo editing is paused. Saved commercial data is preserved; website settings can still be edited.'});
    }
    const saved = await commercialRepository.update(body.data, request.actor.id, request.id);
    await publisher.publishCatalog(saved.version).catch(error => request.log.warn({
      err: error
    }, "Catalog notification failed"));
    return saved;
  });
  app.setNotFoundHandler((_request, reply) => reply.code(404).send({
    error: "Route not found.",
    code: "NOT_FOUND"
  }));
  app.setErrorHandler((error, request, reply) => {
    if (!clientFailure(error, request.id)) request.log.error({
      code: error.code ?? "INTERNAL_ERROR",
      requestId: request.id
    }, "Request failed");
    const result = clientFailure(error, request.id) ?? publicError(error, request.id);
    reply.code(result.statusCode).send(result.body);
  });
  return app;
}
