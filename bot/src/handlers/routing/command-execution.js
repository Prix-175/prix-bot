/* Command chalne se pehle permission, tier, cooldown aur server settings check karta hai. */
import { enforceCatalogPermission } from "./command-permissions.js";
import { commandReadiness } from "../../../../shared/src/command-readiness.js";
import { effectiveOverrides, policyFor } from "../../../../shared/src/command-policy.js";
import { applyMessageTemplate } from "../../../../shared/src/message-template.js";
import { PermissionFlagsBits } from "discord.js";
import { COMMAND_OPTIONS } from "../../../../shared/src/command-options.js";
import { userError } from "../../utils/discord.js";
import { commandContext } from "./interaction-context.js";
export async function checkCommandAccess({
  command,
  interaction,
  settings,
  services,
  commandId
}) {
  const catalog = services.commercialCache.get ? await services.commercialCache.get() : {
    tiers: []
  };
  const policy = policyFor(catalog, settings.plan, commandId ?? "utility.ping");
  const overrides = effectiveOverrides(settings.commands?.[commandId] ?? {}, policy);
  if (command.moduleKey && settings.modules[command.moduleKey] === false) throw userError(`The ${command.moduleKey} category is OFF in this server's dashboard.`);
  if (overrides.enabled === false) throw userError(`${commandId} is OFF in this server's dashboard.`);
  if (commandId && !(await services.commercialCache.allows(settings.plan, commandId))) throw userError("Command unavailable.");
  if (overrides.allowedRoleIds?.length && !overrides.allowedRoleIds.some(id => interaction.member?.roles?.cache?.has(id))) throw userError("Your role is not on this command's dashboard allowlist.");
  if (overrides.allowedChannelIds?.length && !overrides.allowedChannelIds.includes(interaction.channelId)) throw userError("This command is not enabled in this channel.");
  const cooldownMs = Math.max(policy.limits.minimumCooldown * 1000, overrides.cooldownSeconds === undefined ? command.cooldownMs ?? 3000 : overrides.cooldownSeconds * 1000);
  const limit = services.cooldowns.consume(`${interaction.guildId}:${interaction.user.id}:${commandId ?? command.data.name}`, cooldownMs);
  if (!limit.allowed) throw userError(`Please wait ${(limit.retryAfterMs / 1000).toFixed(1)}s before using this command again.`);
  if (commandId && policy.limits.dailyUses > 0 && services.commercialCache.get) {
    const usage = await services.database.pool.query("INSERT INTO command_daily_usage (guild_id,user_id,command_id,day,uses) VALUES ($1,$2,$3,CURRENT_DATE,1) ON CONFLICT (guild_id,user_id,command_id,day) DO UPDATE SET uses=command_daily_usage.uses+1 WHERE command_daily_usage.uses < $4 RETURNING uses", [interaction.guildId, interaction.user.id, commandId, policy.limits.dailyUses]);
    if (!usage.rowCount) throw userError("Command unavailable.");
  }
  return overrides;
}
export function decoratePayload(payload, overrides = {}, context = {}) {
  const data = typeof payload === "string" ? {
    content: payload
  } : {
    ...payload
  };
  data.allowedMentions = {
    parse: [],
    repliedUser: false
  };
  if (overrides.message?.enabled) return applyMessageTemplate(data, overrides.message, context);
  if (!overrides.embedTitle && !overrides.embedColor && !overrides.embedFooter) return data;
  const embeds = (data.embeds ?? []).map(e => e.toJSON ? e.toJSON() : {
    ...e
  });
  if (!embeds.length && data.content) {
    embeds.push({
      description: data.content.slice(0, 4096)
    });
    data.content = "";
  }
  if (embeds[0]) {
    if (overrides.embedTitle) embeds[0].title = overrides.embedTitle;
    if (overrides.embedColor) embeds[0].color = parseInt(overrides.embedColor.slice(1), 16);
    if (overrides.embedFooter) embeds[0].footer = {
      text: overrides.embedFooter
    };
    data.embeds = embeds;
  }
  return data;
}

// Preserve real Discord objects/permissions. Only normalize the response methods.
export function responseFacade(interaction, overrides = {}, members = {}) {
  return new Proxy(interaction, {
    get(target, key) {
      if (key === "options") return new Proxy(target.options, {
        get(options, prop) {
          if (prop === "getMember") return name => members[name] ?? options.getMember(name);
          const value = Reflect.get(options, prop, options);
          return typeof value === "function" ? value.bind(options) : value;
        }
      });
      if (key === "deferReply") return options => target.deferred || target.replied ? Promise.resolve() : target.deferReply(options);
      if (key === "followUp") return payload => target.followUp(decoratePayload(payload, overrides, {
        user: `<@${target.user?.id}>`,
        username: target.user?.username,
        server: target.guild?.name,
        channel: `<#${target.channelId}>`
      }));
      if (key === "reply" || key === "editReply") return payload => {
        const data = decoratePayload(payload, overrides, {
          user: `<@${target.user?.id}>`,
          username: target.user?.username,
          server: target.guild?.name,
          channel: `<#${target.channelId}>`
        });
        if (target.deferred || target.replied) {
          delete data.ephemeral;
          delete data.flags;
          return target.editReply(data);
        }
        return target.reply(data);
      };
      const value = Reflect.get(target, key, target);
      return typeof value === "function" ? value.bind(target) : value;
    }
  });
}
export async function executeCommand({
  command,
  interaction,
  settings,
  services,
  requestId
}) {
  const commandId = command.commandId?.(interaction);
  enforceCatalogPermission(interaction, settings, commandId);
  const readiness = commandReadiness(commandId);
  if (readiness.state === "in-development") throw userError("Command unavailable in this beta. " + readiness.note);
  const overrides = await checkCommandAccess({
    command,
    interaction,
    settings,
    services,
    commandId
  });
  const members = {};
  for (const option of COMMAND_OPTIONS[commandId] ?? []) {
    if (option.type === "channel") {
      const channel = interaction.options.getChannel(option.name);
      if (channel?.permissionsFor && !channel.permissionsFor(interaction.member)?.has(PermissionFlagsBits.ViewChannel)) throw userError("You cannot use this command on a channel you cannot view.");
    }
    if (option.type !== "user") continue;
    const user = interaction.options.getUser(option.name);
    if (user) members[option.name] = await interaction.guild.members.fetch(user.id).catch(() => null);
  }
  const facade = responseFacade(interaction, overrides, members);
  if (commandId?.startsWith("roles.") && ["permissions", "add", "remove", "toggle", "create", "delete", "rename", "color", "hoist", "mentionable", "copy"].includes(commandId.split(".")[1])) {
    const me = interaction.guild.members.me ?? (await interaction.guild.members.fetchMe());
    if (!me.permissions.has(PermissionFlagsBits.ManageRoles)) throw userError("Prix needs **Manage Roles**. Server Settings → Roles → Prix → enable Manage Roles, and move Prix above roles it should manage.");
  }
  const themedSettings = {
    ...settings,
    commandOverrides: overrides,
    moderation: {
      ...settings.moderation,
      requireReason: overrides.reasonPolicy && overrides.reasonPolicy !== "inherit" ? overrides.reasonPolicy === "required" : settings.moderation.requireReason,
      defaultReason: overrides.reasonPolicy === "default" ? overrides.defaultReason : undefined,
      confirmHighImpactActions: overrides.confirmationPolicy && overrides.confirmationPolicy !== "inherit" ? overrides.confirmationPolicy === "required" : settings.moderation.confirmHighImpactActions
    },
    accentColor: overrides.embedColor || settings.accentColor,
    embedFooter: overrides.embedFooter || settings.embedFooter
  };
  await command.execute(commandContext({
    interaction: facade,
    settings: themedSettings,
    services,
    requestId
  }));
}
export function commandErrorMessage(error, requestId) {
  if (error?.code === "USER_ERROR") return String(error.message).slice(0, 1850);
  if (Number(error?.code) === 50013) return "Discord denied this action. Check Prix's required permissions and move its role above the target role/member. Your own role must also be high enough.";
  if (Number(error?.code) === 50001) return "Prix cannot access that server/channel. Check View Channel permissions, invite scopes and the target ID.";
  if (Number(error?.code) === 10062) return "Discord's response window expired. Please try again once.";
  return `The command could not finish. Other commands can still run. Error ID: ${requestId}. For moderation/ticket actions, check the result before retrying.`;
}
