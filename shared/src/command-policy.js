import {FREE_ACCESS_MODE} from "./access-mode.js";
/* Tier rules ke hisab se command settings ka final result nikalta hai. */
// PostgreSQL jsonb reorders object keys. Entitlement checks compare values,
// not serialization order, so unchanged saved designs survive downgrades.
function sameJson(a, b) {
  if (a === b) return true;
  if (!a || !b || typeof a !== 'object' || typeof b !== 'object') return false;
  if (Array.isArray(a) || Array.isArray(b)) return Array.isArray(a) && Array.isArray(b) && a.length === b.length && a.every((v, i) => sameJson(v, b[i]));
  const keys = Object.keys(a).filter(k => a[k] !== undefined),
    other = Object.keys(b).filter(k => b[k] !== undefined);
  return keys.length === other.length && keys.every(k => Object.hasOwn(b, k) && sameJson(a[k], b[k]));
}
export const CUSTOMIZATION_FEATURES = Object.freeze([{
  id: "aliases",
  name: "Custom prefix aliases"
}, {
  id: "cooldown",
  name: "Custom cooldown"
}, {
  id: "message",
  name: "Full message and button editor"
}, {
  id: "reason",
  name: "Optional or default moderation reason"
}, {
  id: "confirmation",
  name: "Optional moderation confirmation"
}, {
  id: "rolePermissions",
  name: "Role permission defaults"
}]);
export function applicableFeatures(id) {
  return CUSTOMIZATION_FEATURES.filter(f => !["reason", "confirmation", "rolePermissions"].includes(f.id) || (f.id === "rolePermissions" ? id === "roles.create" : id.startsWith("moderation.")));
}
export function policyFor(catalog, plan, id, now = Date.now()) {
  if (FREE_ACCESS_MODE) return {features:applicableFeatures(id).map(f=>f.id),limits:{minimumCooldown:1,dailyUses:0}};
  return storedPolicyFor(catalog,plan,id,now);
}
// Archived tier editors must read saved policy, not the current free runtime policy.
export function storedPolicyFor(catalog,plan,id,now=Date.now()){
  const tier = catalog.tiers.find(t => t.code === plan && t.active && (!t.seasonal || (!t.startsAt || Date.parse(t.startsAt) <= now) && (!t.endsAt || Date.parse(t.endsAt) > now)));
  if (!tier) return {
    features: [],
    limits: {
      minimumCooldown: 5,
      dailyUses: 1
    }
  };
  const defaults = applicableFeatures(id).filter(f => ["aliases", "cooldown"].includes(f.id) || plan !== "FREE").map(f => f.id);
  return {
    features: tier.commandPolicies?.[id]?.features ?? defaults,
    limits: {
      minimumCooldown: 1,
      dailyUses: 0,
      ...(tier.commandPolicies?.[id]?.limits ?? {})
    }
  };
}
export function effectiveOverrides(saved = {}, policy) {
  const result = {
    ...saved
  };
  for (const [feature, fields] of Object.entries({
    aliases: ["aliases"],
    cooldown: ["cooldownSeconds"],
    message: ["message"],
    reason: ["reasonPolicy", "defaultReason"],
    confirmation: ["confirmationPolicy"],
    rolePermissions: ["defaultPermissions"]
  })) {
    if (!policy.features.includes(feature)) for (const field of fields) delete result[field];
  }
  if (!policy.features.includes("reason")) result.reasonPolicy = "required";
  if (!policy.features.includes("confirmation")) result.confirmationPolicy = "required";
  if (result.cooldownSeconds !== undefined) result.cooldownSeconds = Math.max(result.cooldownSeconds, policy.limits.minimumCooldown);
  return result;
}
export function restrictedChanges(before = {}, after = {}, policy) {
  const restricted = [];
  const filtered = effectiveOverrides(after, policy);
  for (const key of ["aliases", "cooldownSeconds", "message", "reasonPolicy", "defaultReason", "confirmationPolicy", "defaultPermissions"]) {
    if (!sameJson(before[key], after[key]) && after[key] !== undefined && !sameJson(after[key], filtered[key])) restricted.push(key);
  }
  return restricted;
}
