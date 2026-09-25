/* plan bulk: bot aur dashboard dono me use hone wala common code. */
import { COMMAND_CATALOG } from './command-catalog.js';
import { applicableFeatures, storedPolicyFor, CUSTOMIZATION_FEATURES } from './command-policy.js';
// Inactive/seasonal draft edit karte waqt runtime restriction ko saved defaults mat samjho.
export const draftPolicyFor = (tier, id) => storedPolicyFor({tiers:[{...tier, active:true, seasonal:false}]}, tier.code, id);
export function bulkTierPatch(catalog, tier, {
  ids,
  access = 'keep',
  customization = 'keep',
  features = {},
  cooldown = null,
  daily = null,
  source = null
}) {
  const valid = new Set(COMMAND_CATALOG.map(c => c.id)),
    chosen = [...new Set(ids)].filter(id => valid.has(id));
  const allowed = new Set(tier.commandIds.filter(id => valid.has(id))),
    policies = {
      ...tier.commandPolicies
    };
  if (cooldown !== null && (!Number.isInteger(cooldown) || cooldown < 1 || cooldown > 3600)) throw new Error('Cooldown must be 1–3600 seconds.');
  if (daily !== null && (!Number.isInteger(daily) || daily < 0 || daily > 1000000)) throw new Error('Daily uses must be 0–1,000,000.');
  if (!['keep', 'allow', 'block', 'copy'].includes(access) || !['keep', 'allow', 'block', 'copy'].includes(customization)) throw new Error('Invalid bulk action.');
  const featureIds = new Set(CUSTOMIZATION_FEATURES.map(f => f.id));
  for (const [id, action] of Object.entries(features)) if (!featureIds.has(id) || !['keep','allow','block','copy'].includes(action)) throw new Error('Invalid customization selection.');
  if ((access === 'copy' || customization === 'copy' || Object.values(features).includes('copy')) && !source) throw new Error('Choose a source tier.');
  for (const id of chosen) {
    if (access === 'allow' || access === 'copy' && source.commandIds.includes(id)) allowed.add(id);
    if (access === 'block' || access === 'copy' && !source.commandIds.includes(id)) allowed.delete(id);
    if (customization === 'keep' && cooldown === null && daily === null && !Object.values(features).some(action => action !== 'keep')) continue;
    const base = customization === 'copy' ? draftPolicyFor(source, id) : draftPolicyFor(tier, id);
    const selected = new Set(customization === 'allow' ? applicableFeatures(id).map(f => f.id) : customization === 'block' ? [] : base.features);
    for (const feature of applicableFeatures(id)) {
      const action = features[feature.id] ?? 'keep';
      if (action === 'allow' || action === 'copy' && draftPolicyFor(source, id).features.includes(feature.id)) selected.add(feature.id);
      if (action === 'block' || action === 'copy' && !draftPolicyFor(source, id).features.includes(feature.id)) selected.delete(feature.id);
    }
    policies[id] = {
      features: [...selected],
      limits: {
        ...base.limits,
        ...(cooldown === null ? {} : {
          minimumCooldown: cooldown
        }),
        ...(daily === null ? {} : {
          dailyUses: daily
        })
      }
    };
  }
  return {
    commandIds: [...allowed],
    commandPolicies: policies
  };
}

// All target tiers use the same original source. Prices and other tier fields stay untouched.
export function bulkCatalogPatch(catalog, { tierIds, ...options }) {
  if (!Array.isArray(tierIds) || !tierIds.length) throw new Error('Select at least one target tier.');
  if (tierIds.some(id => !catalog.tiers.some(t => t.id === id))) throw new Error('A selected tier no longer exists.');
  if (!options.ids?.length) throw new Error('Select at least one command.');
  if (options.source && tierIds.includes(options.source.id) && (options.access === 'copy' || options.customization === 'copy' || Object.values(options.features ?? {}).includes('copy'))) throw new Error('The source tier must be different from the target tiers.');
  return { ...catalog, tiers: catalog.tiers.map(t => tierIds.includes(t.id) ? { ...t, ...bulkTierPatch(catalog, t, options) } : t) };
}
