/* prix types: dashboard me share hone wale data aur helpers. */
import { DEFAULT_GUILD_SETTINGS } from "../../shared/src/settings.js";
export type PlanTier = string;
export type ModuleKey = "management" | "embeds" | "games" | "economy" | "events" | "productivity" | "profiles" | "knowledge" | "analytics" | "utility" | "information" | "moderation" | "roles" | "tickets" | "automod" | "fun" | "notes" | "reminders" | "polls" | "suggestions" | "tags" | "welcome" | "levels" | "logging";
export interface MessageTemplate {
  enabled: boolean;
  content: string;
  title: string;
  description: string;
  color: string;
  author: string;
  authorIcon: string;
  footer: string;
  footerIcon: string;
  thumbnail: string;
  image: string;
  url: string;
  timestamp: boolean;
  fields: {
    name: string;
    value: string;
    inline: boolean;
  }[];
  buttons: {
    label: string;
    emoji: string;
    style: number;
    action: "link" | "help" | "ticket";
    url: string;
  }[];
}
export interface CommandSettings {
  message?: MessageTemplate;
  reasonPolicy?: "inherit" | "required" | "optional" | "default";
  defaultReason?: string;
  confirmationPolicy?: "inherit" | "required" | "optional";
  defaultPermissions?: string[];
  enabled?: boolean;
  cooldownSeconds?: number;
  aliases?: string[];
  allowedRoleIds?: string[];
  allowedChannelIds?: string[];
  embedTitle?: string;
  embedColor?: string;
  embedFooter?: string;
}
export interface GuildSettings {
  guildId: string;
  version: number;
  prefix: string;
  planExpiresAt?: string | null;
  onboarding: {
    completed: boolean;
    updateChannelId: string;
    completedAt: string | null;
  };
  locale: string;
  timezone: string;
  plan: PlanTier;
  accentColor: string;
  embedFooter: string;
  commands: Record<string, CommandSettings>;
  dashboard: {
    managerRoleIds: string[];
  };
  community: {
    welcome: {
      enabled: boolean;
      channelId: string;
      message: string;
      banner: string;
      color: string;
      dm: boolean;
      roleIds: string[];
    };
    levels: {
      enabled: boolean;
      channelId: string;
      xpRate: number;
      cooldown: number;
      rewards: {
        level: number;
        roleId: string;
      }[];
    };
    logging: {
      enabled: boolean;
      channelId: string;
      events: string[];
      retentionDays: number;
    };
  };
  modules: Record<ModuleKey, boolean>;
  moderation: {
    logChannelId: string;
    dmOnAction: boolean;
    requireReason: boolean;
    protectedRoleIds: string[];
    confirmHighImpactActions: boolean;
  };
  roles: {
    managerRoleIds: string[];
    maxSelfRoles: number;
    removeOnUnreact: boolean;
    preventManagedRoleChanges: boolean;
  };
  tickets: {
    panelName: string;
    categoryId: string;
    supportRoleIds: string[];
    maxOpenPerUser: number;
    claimRequired: boolean;
    transcriptEnabled: boolean;
    autoCloseHours: number;
    welcomeTitle: string;
    welcomeMessage: string;
    bannerUrl: string;
  };
  automod: {
    enabled: boolean;
    blockedWords: string[];
    blockLinks: boolean;
    blockInvites: boolean;
    capsPercentage: number;
    maxMentions: number;
    maxEmojis: number;
    exemptRoleIds: string[];
    exemptChannelIds: string[];
  };
  updatedAt: string;
}
export const DEMO_GUILD_ID = "123456789012345678";
export const defaultGuildSettings = {
  ...structuredClone(DEFAULT_GUILD_SETTINGS),
  guildId: DEMO_GUILD_ID,
  version: 1,
  updatedAt: new Date(0).toISOString()
} as unknown as GuildSettings;
