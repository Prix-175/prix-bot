/* Dashboard se aayi server settings valid hain ya nahi, yeh check karta hai. */
import { EXTENDED_CATEGORIES } from "../../../shared/src/catalog/modules.js";
import { messageTemplateErrors } from "../../../shared/src/message-validation.js";
import { COMMUNITY_DEFAULTS, COMMUNITY_CATEGORIES, LOG_EVENTS } from "../../../shared/src/catalog/community.js";
import { z } from "zod";
import { COMMANDS_BY_ID, COMMAND_CATALOG } from "../../../shared/src/command-catalog.js";
const httpsUrl = z.union([z.literal(""), z.string().url().max(2048).refine(s => s.startsWith("https://"), "Use HTTPS")]);
const messageTemplate = z.object({
  enabled: z.boolean(),
  content: z.string().max(1000).default(""),
  title: z.string().max(256).default(""),
  description: z.string().max(3500).default(""),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  author: z.string().max(100).default(""),
  authorIcon: httpsUrl.default(""),
  footer: z.string().max(200).default(""),
  footerIcon: httpsUrl.default(""),
  thumbnail: httpsUrl.default(""),
  image: httpsUrl.default(""),
  url: httpsUrl.default(""),
  timestamp: z.boolean().default(false),
  fields: z.array(z.object({
    name: z.string().min(1).max(80),
    value: z.string().min(1).max(120),
    inline: z.boolean().default(false)
  }).strict()).max(10).default([]),
  buttons: z.array(z.object({
    label: z.string().min(1).max(80),
    emoji: z.string().max(20).default(""),
    style: z.number().int().min(1).max(4).default(1),
    action: z.enum(["link", "help", "ticket"]),
    url: httpsUrl.default("")
  }).strict().refine(b => b.action !== "link" || !!b.url, "Link buttons need a URL")).max(5).default([])
}).strict();
const snowflakeOrEmpty = z.union([z.literal(""), z.string().regex(/^\d{17,20}$/)]);
const snowflakeArray = z.array(z.string().regex(/^\d{17,20}$/)).max(100);
export const guildIdSchema = z.string().regex(/^\d{17,20}$/);
export const guildSettingsSchema = z.object({
  guildId: guildIdSchema,
  version: z.number().int().positive(),
  onboarding: z.object({
    completed: z.boolean(),
    updateChannelId: snowflakeOrEmpty,
    completedAt: z.union([z.string().datetime(), z.null()])
  }).strict().default({
    completed: false,
    updateChannelId: "",
    completedAt: null
  }),
  planExpiresAt: z.union([z.string().datetime(), z.null()]).optional(),
  prefix: z.string().trim().min(1).max(5).regex(/^\S+$/),
  locale: z.string().min(2).max(20),
  timezone: z.string().min(1).max(80),
  plan: z.string().regex(/^[A-Z0-9][A-Z0-9_]{0,23}$/),
  accentColor: z.string().regex(/^#[0-9a-fA-F]{6}$/),
  embedFooter: z.string().max(200),
  commands: z.record(z.string().refine(id => Object.hasOwn(COMMANDS_BY_ID, id), "Unknown command"), z.object({
    message: messageTemplate.optional(),
    reasonPolicy: z.enum(["inherit", "required", "optional", "default"]).optional(),
    defaultReason: z.string().max(300).optional(),
    confirmationPolicy: z.enum(["inherit", "required", "optional"]).optional(),
    defaultPermissions: z.array(z.string().min(1).max(60)).max(60).optional(),
    enabled: z.boolean().optional(),
    cooldownSeconds: z.number().int().min(1).max(3600).optional(),
    aliases: z.array(z.string().regex(/^[a-z][a-z0-9-]{0,31}$/)).max(5).optional(),
    allowedRoleIds: snowflakeArray.optional(),
    allowedChannelIds: snowflakeArray.optional(),
    embedTitle: z.string().max(200).optional(),
    embedColor: z.union([z.literal(""), z.string().regex(/^#[0-9a-fA-F]{6}$/)]).optional(),
    embedFooter: z.string().max(200).optional()
  }).strict()).default({}),
  modules: z.object({
    ...Object.fromEntries(EXTENDED_CATEGORIES.map(c => [c[0], z.boolean().default(true)])),
    ...Object.fromEntries(COMMUNITY_CATEGORIES.map(c => [c[0], z.boolean().default(true)])),
    utility: z.boolean(),
    information: z.boolean(),
    moderation: z.boolean(),
    roles: z.boolean(),
    tickets: z.boolean(),
    automod: z.boolean(),
    fun: z.boolean()
  }),
  community: z.object({
    welcome: z.object({
      enabled: z.boolean(),
      channelId: snowflakeOrEmpty,
      message: z.string().max(1500),
      banner: httpsUrl,
      color: z.string().regex(/^#[0-9a-fA-F]{6}$/),
      dm: z.boolean(),
      roleIds: snowflakeArray.max(5)
    }).strict(),
    levels: z.object({
      enabled: z.boolean(),
      channelId: snowflakeOrEmpty,
      xpRate: z.number().int().min(1).max(100),
      cooldown: z.number().int().min(10).max(3600),
      rewards: z.array(z.object({
        level: z.number().int().min(1).max(1000),
        roleId: z.string().regex(/^\d{17,20}$/)
      }).strict()).max(25)
    }).strict(),
    logging: z.object({
      enabled: z.boolean(),
      channelId: snowflakeOrEmpty,
      events: z.array(z.enum(LOG_EVENTS)).max(7),
      retentionDays: z.number().int().min(1).max(365)
    }).strict()
  }).strict().default(COMMUNITY_DEFAULTS),
  dashboard: z.object({
    managerRoleIds: snowflakeArray
  }).default({
    managerRoleIds: []
  }),
  moderation: z.object({
    logChannelId: snowflakeOrEmpty,
    dmOnAction: z.boolean(),
    requireReason: z.boolean(),
    protectedRoleIds: snowflakeArray,
    confirmHighImpactActions: z.boolean()
  }),
  roles: z.object({
    managerRoleIds: snowflakeArray,
    maxSelfRoles: z.number().int().min(1).max(50),
    removeOnUnreact: z.boolean(),
    preventManagedRoleChanges: z.boolean()
  }),
  tickets: z.object({
    panelName: z.string().trim().min(1).max(80),
    categoryId: snowflakeOrEmpty,
    supportRoleIds: snowflakeArray,
    maxOpenPerUser: z.number().int().min(1).max(20),
    claimRequired: z.boolean(),
    transcriptEnabled: z.boolean(),
    autoCloseHours: z.number().int().min(0).max(2160),
    welcomeTitle: z.string().max(100),
    welcomeMessage: z.string().max(2000),
    bannerUrl: z.union([z.literal(""), z.string().url().max(2048)])
  }),
  automod: z.object({
    enabled: z.boolean(),
    blockedWords: z.array(z.string().trim().min(1).max(80)).max(10_000),
    blockLinks: z.boolean(),
    blockInvites: z.boolean(),
    capsPercentage: z.number().int().min(0).max(100),
    maxMentions: z.number().int().min(0).max(50),
    maxEmojis: z.number().int().min(0).max(100).default(0),
    exemptRoleIds: snowflakeArray,
    exemptChannelIds: snowflakeArray
  }),
  updatedAt: z.string().optional()
}).strict().superRefine((value, ctx) => {
  const reserved = new Set(["help", "commands", "ping", "latency", "server", "config", "role", "mod", "create", "delete", ...COMMAND_CATALOG.flatMap(c => [c.command, c.category, c.name])]);
  const used = new Set();
  for (const [id, command] of Object.entries(value.commands)) {
    if (command.message) for (const message of messageTemplateErrors(command.message)) ctx.addIssue({
      code: 'custom',
      path: ['commands', id, 'message'],
      message
    });
    for (const alias of command.aliases ?? []) {
      if (reserved.has(alias) || used.has(alias)) ctx.addIssue({
        code: "custom",
        path: ["commands", id, "aliases"],
        message: `Alias '${alias}' is reserved or already used.`
      });
      used.add(alias);
    }
  }
  if (value.dashboard.managerRoleIds.includes(value.guildId)) ctx.addIssue({
    code: "custom",
    path: ["dashboard", "managerRoleIds"],
    message: "Do not delegate dashboard access to @everyone."
  });
  if (value.tickets.supportRoleIds.includes(value.guildId)) ctx.addIssue({
    code: "custom",
    path: ["tickets", "supportRoleIds"],
    message: "Do not use @everyone as ticket staff."
  });
});
