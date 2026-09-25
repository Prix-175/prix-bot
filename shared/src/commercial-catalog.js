import {FREE_ACCESS_MODE} from "./access-mode.js";
/* Default plans aur owner catalog ke data helpers. */
import { COMMAND_CATALOG } from "./command-catalog.js";
export const DEFAULT_PROMO_DISCOUNT_PERCENT = 20;
const order = {
  FREE: 0,
  PRO: 1,
  ELITE: 2,
  PRIME: 3
};
const commands = tier => COMMAND_CATALOG.filter(item => order[item.defaultTier] <= order[tier]).map(item => item.id);
const paid = (id, code, name, color, priority, amounts, limits, description) => ({
  id,
  code,
  name,
  color,
  priority,
  active: true,
  seasonal: false,
  startsAt: null,
  endsAt: null,
  description,
  prices: amounts.map(([interval, months, amountPaise, label]) => ({
    interval,
    months,
    amountPaise,
    label
  })),
  limits,
  commandIds: commands(code)
});
export const DEFAULT_COMMERCIAL_CATALOG = Object.freeze({
  version: 1,
  currency: "INR",
  billingEnabled: false,
  tiers: [{
    id: "free",
    code: "FREE",
    name: "Free",
    description: "Free forever starter access.",
    color: "#94a3b8",
    priority: 0,
    active: true,
    seasonal: false,
    startsAt: null,
    endsAt: null,
    prices: [],
    limits: {
      blockedWords: 50,
      ticketPanels: 1,
      ticketQuestions: 3,
      rolePanels: 2,
      logRetentionDays: 3
    },
    commandIds: commands("FREE")
  }, paid("pro", "PRO", "Pro", "#60a5fa", 10, [["MONTH", 1, 14900, "1 month"], ["SIX_MONTHS", 6, 64900, "6 months"], ["YEAR", 12, 129900, "12 months"]], {
    blockedWords: 250,
    ticketPanels: 5,
    ticketQuestions: 8,
    rolePanels: 15,
    logRetentionDays: 30
  }, "Expanded customization and staff tools."), paid("elite", "ELITE", "Elite", "#a78bfa", 20, [["MONTH", 1, 24900, "1 month"], ["SIX_MONTHS", 6, 99900, "6 months"], ["YEAR", 12, 219900, "12 months"]], {
    blockedWords: 1000,
    ticketPanels: 20,
    ticketQuestions: 15,
    rolePanels: 75,
    logRetentionDays: 180
  }, "Advanced automation and larger limits."), paid("prime", "PRIME", "Prime", "#fbbf24", 30, [["MONTH", 1, 34900, "1 month"], ["SIX_MONTHS", 6, 169900, "6 months"], ["YEAR", 12, 339900, "12 months"]], {
    blockedWords: 5000,
    ticketPanels: 50,
    ticketQuestions: 25,
    rolePanels: 250,
    logRetentionDays: 365
  }, "Highest standard limits and full customization.")],
  promos: [],
  updatedAt: new Date(0).toISOString()
});
export function tierAllowsCommand(catalog, tierCode, commandId, now = new Date()) {
  if (FREE_ACCESS_MODE) return COMMAND_CATALOG.some(command => command.id === commandId);
  const tier = catalog.tiers.find(item => item.code === tierCode && item.active);
  if (!tier) return false;
  const time = now.getTime();
  if (tier.seasonal && (tier.startsAt && time < Date.parse(tier.startsAt) || tier.endsAt && time > Date.parse(tier.endsAt))) return false;
  return tier.commandIds.includes(commandId);
}
