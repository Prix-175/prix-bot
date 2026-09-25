/* Pehle se maujood test checkout; real payment charge nahi karta. */
import { randomUUID } from "node:crypto";
import { z } from "zod";
const input = z.object({
  tierId: z.string().min(1).max(48),
  priceIndex: z.number().int().min(0).max(11),
  promoCode: z.string().max(32).default(""),
  catalogVersion: z.number().int().positive(),
  simulate: z.boolean().default(false),
  requestId: z.string().uuid().optional()
}).strict();
export function quoteTest(catalog, body, now = Date.now()) {
  if (body.catalogVersion !== catalog.version) throw Object.assign(new Error("Pricing changed. Reload the server before trying again."), {
    statusCode: 409
  });
  const tier = catalog.tiers.find(t => t.id === body.tierId && t.active);
  if (!tier || tier.seasonal && (tier.startsAt && Date.parse(tier.startsAt) > now || tier.endsAt && Date.parse(tier.endsAt) <= now)) throw Object.assign(new Error("That tier is unavailable."), {
    statusCode: 400
  });
  const price = tier.prices[body.priceIndex];
  if (!price) throw Object.assign(new Error("Choose an available billing period."), {
    statusCode: 400
  });
  let promo;
  if (body.promoCode) {
    promo = catalog.promos.find(p => p.code === body.promoCode.trim().toUpperCase() && p.active && (!p.startsAt || Date.parse(p.startsAt) <= now) && (!p.endsAt || Date.parse(p.endsAt) > now) && (!p.applicableTierIds.length || p.applicableTierIds.includes(tier.id)));
    if (!promo) throw Object.assign(new Error("Promo code is unavailable for this period or tier."), {
      statusCode: 400
    });
  }
  if (promo && (!Number.isInteger(promo.discountPercent) || promo.discountPercent < 1 || promo.discountPercent > 100)) throw Object.assign(new Error("Promo discount is invalid. Ask the owner to update it."), {
    statusCode: 400
  });
  const discountPaise = promo ? Math.floor(price.amountPaise * promo.discountPercent / 100) : 0;
  return {
    mode: "TEST",
    tierId: tier.id,
    tierName: tier.name,
    period: price.label,
    months: price.months,
    subtotalPaise: price.amountPaise,
    discountPaise,
    totalPaise: price.amountPaise - discountPaise,
    currency: "INR",
    promoCode: promo?.code ?? null,
    promoMax: promo?.maxRedemptions ?? 0,
    chargedPaise: 0,
    grantsAccess: false
  };
}
export function registerTestBilling(app, {
  authenticate,
  commercialRepository,
  database
}) {
  app.post("/v1/guilds/:guildId/billing/test", {
    preHandler: authenticate
  }, async (request, reply) => {
    const parsed = input.safeParse(request.body);
    if (!parsed.success || !/^\d{17,20}$/.test(request.params.guildId)) return reply.code(400).send({
      error: "Invalid test checkout."
    });
    const body = parsed.data;
    try {
      const catalog = await commercialRepository.getOrCreate(),
        quote = quoteTest(catalog, body);
      if (!body.simulate) return quote;
      if (!body.requestId) return reply.code(400).send({
        error: "A test request ID is required."
      });
      const db = await database.pool.connect();
      try {
        await db.query("BEGIN");
        await db.query("SELECT pg_advisory_xact_lock(hashtext('prix-test-checkout'))");
        const existing = await db.query("SELECT * FROM billing_test_orders WHERE id=$1", [body.requestId]);
        if (existing.rowCount) {
          if (existing.rows[0].guild_id !== request.params.guildId || existing.rows[0].actor_id !== request.actor.id) throw Object.assign(new Error("Request ID is already in use."), {
            statusCode: 409
          });
          await db.query("COMMIT");
          return {
            ...quote,
            id: body.requestId,
            status: "SIMULATED",
            totalPaise: existing.rows[0].amount_paise,
            chargedPaise: 0
          };
        }
        if (quote.promoCode && quote.promoMax) {
          const count = await db.query("SELECT COUNT(*)::int AS total FROM billing_test_orders WHERE promo_code=$1", [quote.promoCode]);
          if (count.rows[0].total >= quote.promoMax) throw Object.assign(new Error("This promo has reached its test redemption limit."), {
            statusCode: 400
          });
        }
        await db.query("INSERT INTO billing_test_orders(id,guild_id,actor_id,mode,status,tier_id,amount_paise,promo_code) VALUES($1,$2,$3,'TEST','SIMULATED',$4,$5,$6)", [body.requestId, request.params.guildId, request.actor.id, quote.tierId, quote.totalPaise, quote.promoCode]);
        await db.query("COMMIT");
        return {
          ...quote,
          id: body.requestId,
          status: "SIMULATED",
          message: "Simulation complete. No money was collected and no plan was activated."
        };
      } catch (error) {
        await db.query("ROLLBACK");
        throw error;
      } finally {
        db.release();
      }
    } catch (error) {
      if (error.statusCode) return reply.code(error.statusCode).send({
        error: error.message
      });
      throw error;
    }
  });
}
