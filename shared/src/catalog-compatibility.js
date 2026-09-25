/* Purane saved tiers se sirf officially removed commands hatao; prices aur custom limits nahi badalte. */
import { REMOVED_COMMAND_IDS } from './catalog/extras.js';
import { EXTENDED_DEFINITIONS } from './catalog/modules.js';
const retired = new Set([...REMOVED_COMMAND_IDS, ...(EXTENDED_DEFINITIONS.games ?? []).map(([name]) => `games.${name}`)]);
const currentId = id => id.startsWith("reminders.schedule-") ? id.replace("reminders.schedule-", "embeds.announcement-") : id;
export function cleanRetiredCatalogEntries(catalog) {
  const copy = structuredClone(catalog);
  if (!Array.isArray(copy.tiers)) return copy;
  for (const tier of copy.tiers) {
    if (Array.isArray(tier.commandIds)) tier.commandIds = [...new Set(tier.commandIds.filter(id => !retired.has(id)).map(currentId))];
    if (tier.commandPolicies && typeof tier.commandPolicies === 'object') {
      for (const id of Object.keys(tier.commandPolicies)) {
        if (retired.has(id)) delete tier.commandPolicies[id];
        else if(currentId(id)!==id) {tier.commandPolicies[currentId(id)] ??= tier.commandPolicies[id];delete tier.commandPolicies[id];}
      }
    }
  }
  return copy;
}
