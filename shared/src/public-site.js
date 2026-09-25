import {runtimeCatalog} from "./free-catalog.js";
/* public site: bot aur dashboard dono me use hone wala common code. */
import { COMMANDS_BY_ID, COMMAND_CATEGORIES } from './command-catalog.js';
import { policyFor } from './command-policy.js';
export const WEBSITE_DEFAULTS = Object.freeze({
  headline: 'Manage your Discord server with Prix.',
  description: 'Manage moderation, roles, tickets and community tools from one dashboard. Set command permissions, customize responses and review server activity.',
  discordInvite: '',
  contactEmail: '',
  terms: '',
  privacy: '',
  refunds: '',
  legalPublished: false
});
export function activeTier(tier, now = Date.now()) {
  return tier.active && (!tier.startsAt || Date.parse(tier.startsAt) <= now) && (!tier.endsAt || Date.parse(tier.endsAt) > now);
}
// Explicit projection: public visitors must never receive promos or owner drafts.
export function publicCatalog(catalog, now = Date.now()) {
  catalog = runtimeCatalog(catalog);
  const website = {
    ...WEBSITE_DEFAULTS,
    ...catalog.website
  };
  if (!website.legalPublished) Object.assign(website, {
    terms: '',
    privacy: '',
    refunds: ''
  });
  return {
    version: catalog.version,
    currency: 'INR',
    website,
    tiers: catalog.tiers.filter(t => activeTier(t, now)).sort((a, b) => a.priority - b.priority).map(t => ({
      id: t.id,
      code: t.code,
      name: t.name,
      description: t.description,
      color: t.color,
      prices: t.prices,
      free: t.code === 'FREE',
      startsAt: t.startsAt,
      endsAt: t.endsAt,
      features: [...COMMAND_CATEGORIES.map(c => ({
        id: c.id,
        label: c.name,
        value: t.commandIds.filter(id => COMMANDS_BY_ID[id]?.category === c.id).length,
        kind: 'commands'
      })), {
        id: 'message',
        label: 'Full embed & message editor',
        value: t.commandIds.filter(id => policyFor(catalog, t.code, id, now).features.includes('message')).length,
        kind: 'commands'
      }, {
        id: 'short',
        label: 'Short moderation controls',
        value: t.commandIds.filter(id => policyFor(catalog, t.code, id, now).features.includes('reason')).length,
        kind: 'commands'
      }, {
        id: 'blockedWords',
        label: 'AutoMod blocked words',
        value: t.limits.blockedWords ?? 50,
        kind: 'limit'
      }],
      commandCount: t.commandIds.length
    })),
    updatedAt: catalog.updatedAt
  };
}
