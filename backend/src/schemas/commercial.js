/* Owner se aaye plans, prices aur limits validate karta hai. */
import { WEBSITE_DEFAULTS } from "../../../shared/src/public-site.js";
import { z } from "zod";
import { COMMANDS_BY_ID } from "../../../shared/src/command-catalog.js";
const date = z.union([z.string().datetime({
  offset: true
}), z.null()]);
const id = z.string().regex(/^[a-z0-9][a-z0-9-]{0,47}$/);
const price = z.object({
  interval: z.enum(["MONTH", "SIX_MONTHS", "YEAR", "CUSTOM"]),
  months: z.number().int().min(1).max(60),
  amountPaise: z.number().int().min(0).max(100_000_000),
  label: z.string().trim().min(1).max(40)
}).strict();
const tier = z.object({
  id,
  code: z.string().regex(/^[A-Z0-9][A-Z0-9_]{0,23}$/),
  name: z.string().trim().min(1).max(40),
  description: z.string().trim().max(240),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  priority: z.number().int().min(0).max(10_000),
  active: z.boolean(),
  seasonal: z.boolean(),
  startsAt: date,
  endsAt: date,
  prices: z.array(price).max(12),
  limits: z.record(z.string().regex(/^[a-z][a-zA-Z0-9]{0,39}$/), z.number().int().min(0).max(1_000_000_000)),
  commandPolicies: z.record(z.string().refine(id => !!COMMANDS_BY_ID[id]), z.object({
    features: z.array(z.enum(["aliases", "cooldown", "message", "reason", "confirmation", "rolePermissions"])).max(6),
    limits: z.object({
      minimumCooldown: z.number().int().min(1).max(3600),
      dailyUses: z.number().int().min(0).max(1000000)
    }).strict()
  }).strict()).default({}),
  commandIds: z.array(z.string().regex(/^[a-z]+\.[a-z0-9-]+$/)).max(1_000)
}).strict();
const promo = z.object({
  id,
  code: z.string().trim().toUpperCase().regex(/^[A-Z0-9][A-Z0-9_-]{2,31}$/),
  description: z.string().trim().max(160),
  discountPercent: z.number().int().min(1).max(100),
  active: z.boolean(),
  startsAt: date,
  endsAt: date,
  maxRedemptions: z.number().int().min(0).max(10_000_000),
  applicableTierIds: z.array(id).max(100)
}).strict();
export const commercialCatalogSchema = z.object({
  version: z.number().int().positive(),
  currency: z.literal("INR"),
  billingEnabled: z.literal(false),
  website: z.object({
    headline: z.string().trim().min(1).max(150),
    description: z.string().trim().max(600),
    discordInvite: z.union([z.literal(''), z.string().url().regex(/^https:\/\/(discord\.gg\/|discord\.com\/invite\/)/)]),
    contactEmail: z.union([z.literal(''), z.string().email()]),
    terms: z.string().max(20000),
    privacy: z.string().max(20000),
    refunds: z.string().max(10000),
    legalPublished: z.boolean()
  }).strict().default(WEBSITE_DEFAULTS),
  tiers: z.array(tier).min(1).max(100),
  promos: z.array(promo).max(500),
  updatedAt: z.string().optional()
}).strict().superRefine((catalog, context) => {
  const free = catalog.tiers.find(t => t.code === 'FREE');
  if (!free || !free.active || free.seasonal || free.startsAt || free.endsAt || free.prices.some(p => p.amountPaise !== 0)) context.addIssue({
    code: 'custom',
    path: ['tiers'],
    message: 'Keep one active, non-seasonal FREE tier with zero prices.'
  });
  // Built-in legal pages are already published. These fields are optional operator supplements.
  const ids = new Set();
  const codes = new Set();
  catalog.tiers.forEach((item, index) => {
    if (ids.has(item.id)) context.addIssue({
      code: "custom",
      path: ["tiers", index, "id"],
      message: "Tier IDs must be unique."
    });
    if (codes.has(item.code)) context.addIssue({
      code: "custom",
      path: ["tiers", index, "code"],
      message: "Tier codes must be unique."
    });
    ids.add(item.id);
    codes.add(item.code);
    if (item.seasonal && (!item.startsAt || !item.endsAt)) context.addIssue({
      code: "custom",
      path: ["tiers", index, "startsAt"],
      message: "Seasonal tiers need both start and end dates."
    });
    if (item.startsAt && item.endsAt && Date.parse(item.startsAt) >= Date.parse(item.endsAt)) context.addIssue({
      code: "custom",
      path: ["tiers", index, "endsAt"],
      message: "End must be after start."
    });
    const commandIds = new Set();
    item.commandIds.forEach((commandId, commandIndex) => {
      if (commandIds.has(commandId)) context.addIssue({
        code: "custom",
        path: ["tiers", index, "commandIds", commandIndex],
        message: "Command IDs must be unique within a tier."
      });
      if (!COMMANDS_BY_ID[commandId]) context.addIssue({
        code: "custom",
        path: ["tiers", index, "commandIds", commandIndex],
        message: `Unknown command ${commandId}.`
      });
      commandIds.add(commandId);
    });
  });
  const promoCodes = new Set();
  catalog.promos.forEach((item, index) => {
    if (promoCodes.has(item.code)) context.addIssue({
      code: "custom",
      path: ["promos", index, "code"],
      message: "Promo codes must be unique."
    });
    promoCodes.add(item.code);
    if (item.startsAt && item.endsAt && Date.parse(item.startsAt) >= Date.parse(item.endsAt)) context.addIssue({
      code: "custom",
      path: ["promos", index, "endsAt"],
      message: "End must be after start."
    });
    const applicable = new Set();
    item.applicableTierIds.forEach((tierId, tierIndex) => {
      if (!ids.has(tierId)) context.addIssue({
        code: "custom",
        path: ["promos", index, "applicableTierIds", tierIndex],
        message: `Unknown tier ${tierId}.`
      });
      if (applicable.has(tierId)) context.addIssue({
        code: "custom",
        path: ["promos", index, "applicableTierIds", tierIndex],
        message: "Applicable tiers must be unique."
      });
      applicable.add(tierId);
    });
  });
});
