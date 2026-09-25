import {FREE_ACCESS_MODE} from "./access-mode.js";
/* New server ki default settings aur saved settings ko merge karne ka code. */
import { EXTENDED_CATEGORIES } from "./catalog/modules.js";
import { COMMUNITY_CATEGORIES, COMMUNITY_DEFAULTS } from "./catalog/community.js";
export const PLAN_TIERS = Object.freeze(["FREE", "PRO", "ELITE", "PRIME"]);
export const MODULE_KEYS = Object.freeze([...EXTENDED_CATEGORIES.map(c => c[0]), ...COMMUNITY_CATEGORIES.map(c => c[0]), "utility", "information", "moderation", "roles", "tickets", "automod", "fun"]);
export const DEFAULT_GUILD_SETTINGS = Object.freeze({
  prefix: "!",
  onboarding: {
    completed: false,
    updateChannelId: "",
    completedAt: null
  },
  planExpiresAt: null,
  locale: "en-IN",
  timezone: "Asia/Kolkata",
  plan: "FREE",
  accentColor: "#7955ef",
  embedFooter: "Powered by Prix",
  commands: {},
  community: structuredClone(COMMUNITY_DEFAULTS),
  dashboard: {
    managerRoleIds: []
  },
  modules: {
    ...Object.fromEntries(EXTENDED_CATEGORIES.map(c => [c[0], true])),
    ...Object.fromEntries(COMMUNITY_CATEGORIES.map(c => [c[0], true])),
    utility: true,
    information: true,
    moderation: true,
    roles: true,
    tickets: true,
    automod: true,
    fun: true
  },
  moderation: {
    logChannelId: "",
    dmOnAction: true,
    requireReason: true,
    protectedRoleIds: [],
    confirmHighImpactActions: true
  },
  roles: {
    managerRoleIds: [],
    maxSelfRoles: 5,
    removeOnUnreact: true,
    preventManagedRoleChanges: true
  },
  tickets: {
    panelName: "Support Desk",
    categoryId: "",
    supportRoleIds: [],
    maxOpenPerUser: 1,
    claimRequired: true,
    transcriptEnabled: true,
    autoCloseHours: 72,
    welcomeTitle: "How can we help?",
    welcomeMessage: "Describe your issue clearly and a staff member will respond.",
    bannerUrl: ""
  },
  automod: {
    enabled: false,
    blockedWords: [],
    blockLinks: false,
    blockInvites: true,
    capsPercentage: 0,
    maxMentions: 0,
    maxEmojis: 0,
    exemptRoleIds: [],
    exemptChannelIds: []
  }
});
function clone(value) {
  return structuredClone(value);
}
export function mergeGuildSettings(stored = {}) {
  const defaults = clone(DEFAULT_GUILD_SETTINGS);
  return {
    ...defaults,
    ...stored,
    planExpiresAt: FREE_ACCESS_MODE ? null : stored.planExpiresAt ?? null,
    plan: FREE_ACCESS_MODE ? "FREE" : stored.planExpiresAt && Date.parse(stored.planExpiresAt) <= Date.now() ? "FREE" : stored.plan ?? defaults.plan,
    onboarding: {
      ...defaults.onboarding,
      ...stored.onboarding
    },
    commands: {
      ...(stored.commands ?? {})
    },
    community: Object.fromEntries(Object.entries(COMMUNITY_DEFAULTS).map(([key, value]) => [key, {
      ...value,
      ...(stored.community?.[key] ?? {})
    }])),
    dashboard: {
      ...defaults.dashboard,
      ...(stored.dashboard ?? {})
    },
    modules: {
      ...defaults.modules,
      ...(stored.modules ?? {})
    },
    moderation: {
      ...defaults.moderation,
      ...(stored.moderation ?? {})
    },
    roles: {
      ...defaults.roles,
      ...(stored.roles ?? {})
    },
    tickets: {
      ...defaults.tickets,
      ...(stored.tickets ?? {})
    },
    automod: {
      ...defaults.automod,
      ...(stored.automod ?? {})
    }
  };
}
export function toPublicGuildSettings(row) {
  const config = mergeGuildSettings(row.settings);
  return {
    guildId: row.guild_id,
    version: Number(row.version),
    ...config,
    updatedAt: new Date(row.updated_at).toISOString()
  };
}
