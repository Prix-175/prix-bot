/* moderation ka commands handler. Interaction se input leta hai aur result/reply deta hai. */
import { randomUUID } from "node:crypto";
import { baseEmbed, discordTimestamp, ensureMemberAction, permissions, reasonFrom, requirePermission, truncate, userError } from "../../utils/discord.js";
import { buildGroupedCommand } from "../routing/group-builder.js";
const labels = {
  ModerateMembers: [permissions.ModerateMembers, "Moderate Members"],
  KickMembers: [permissions.KickMembers, "Kick Members"],
  BanMembers: [permissions.BanMembers, "Ban Members"],
  ManageMessages: [permissions.ManageMessages, "Manage Messages"],
  ManageChannels: [permissions.ManageChannels, "Manage Channels"],
  ManageNicknames: [permissions.ManageNicknames, "Manage Nicknames"]
};
function guard(interaction, key) {
  const [permission, label] = labels[key];
  requirePermission(interaction, permission, label);
}
function protectedMember(member, settings) {
  return settings.moderation.protectedRoleIds.some(id => member.roles.cache.has(id));
}
function actionReason(interaction, settings, fallback = "No reason provided") {
  const value = interaction.options.getString("reason")?.trim();
  if (settings.moderation.requireReason && !value) throw userError("This server requires a reason for moderation actions.");
  return truncate(value || settings.moderation.defaultReason || fallback, 480);
}
function requireConfirmation(interaction, settings) {
  if (settings.moderation.confirmHighImpactActions && interaction.options.getBoolean("confirm") !== true) throw userError("This server requires confirmation. Run the command again with `confirm:true`.");
}
async function record(pool, interaction, action, targetType, targetId, metadata = {}) {
  const result = await pool.query("INSERT INTO audit_events (guild_id,actor_id,action,target_type,target_id,request_id,metadata) VALUES ($1,$2,$3,$4,$5,$6,$7::jsonb) RETURNING id,created_at", [interaction.guildId, interaction.user.id, action, targetType, targetId, randomUUID(), JSON.stringify({
    ...metadata,
    reasonSource: interaction.options.getString("reason")?.trim() ? "user" : "server-default-or-omitted"
  })]);
  return result.rows[0];
}
async function notify(member, settings, action, reason) {
  if (!settings.moderation.dmOnAction) return;
  await member.send(`**${member.guild.name}** moderation update: ${action}. Reason: ${reason}`).catch(() => {});
}
export const moderationCommand = {
  data: buildGroupedCommand("moderation"),
  moduleKey: "moderation",
  cooldownMs: 3_000,
  commandId: interaction => `moderation.${interaction.options.getSubcommand()}`,
  async execute({
    interaction,
    settings,
    services
  }) {
    const subcommand = interaction.options.getSubcommand();
    const pool = services.database.pool;
    if (subcommand === "chatpack") return services.chatPacks.execute(interaction);
    if (["warn", "warnings", "clear-warnings", "timeout", "untimeout", "cases", "case"].includes(subcommand)) guard(interaction, "ModerateMembers");
    // kick command ka kaam yahan hota hai.
    if (subcommand === "kick") guard(interaction, "KickMembers");
    if (["ban", "unban"].includes(subcommand)) guard(interaction, "BanMembers");
    // purge command ka kaam yahan hota hai.
    if (subcommand === "purge") guard(interaction, "ManageMessages");
    if (["slowmode", "lock", "unlock"].includes(subcommand)) guard(interaction, "ManageChannels");
    // nickname command ka kaam yahan hota hai.
    if (subcommand === "nickname") guard(interaction, "ManageNicknames");
    if (["warn", "warnings", "clear-warnings", "timeout", "untimeout", "kick", "ban", "nickname"].includes(subcommand)) {
      const member = interaction.options.getMember("member");
      if (!member?.user) throw userError("Member could not be found.");
      if (!["warnings"].includes(subcommand)) {
        ensureMemberAction(interaction, member);
        if (protectedMember(member, settings)) throw userError("That member has a protected role in Prix settings.");
      }
      // warn command ka kaam yahan hota hai.
      if (subcommand === "warn") {
        const reason = actionReason(interaction, settings);
        const id = randomUUID();
        await pool.query("INSERT INTO moderation_warnings (id,guild_id,member_id,moderator_id,reason) VALUES ($1,$2,$3,$4,$5)", [id, interaction.guildId, member.id, interaction.user.id, reason]);
        const audit = await record(pool, interaction, "WARN", "MEMBER", member.id, {
          reason,
          warningId: id
        });
        await notify(member, settings, "warning added", reason);
        return interaction.reply({
          embeds: [baseEmbed(settings, `Warning #${audit.id}`, `${member} was warned.\n**Reason:** ${reason}`)]
        });
      }
      // warnings command ka kaam yahan hota hai.
      if (subcommand === "warnings") {
        const result = await pool.query("SELECT id,moderator_id,reason,created_at FROM moderation_warnings WHERE guild_id=$1 AND member_id=$2 AND active=TRUE ORDER BY created_at DESC LIMIT 15", [interaction.guildId, member.id]);
        const lines = result.rows.map((row, index) => `**${index + 1}.** ${truncate(row.reason, 120)} • <@${row.moderator_id}> • ${discordTimestamp(new Date(row.created_at), "R")}\n\`${row.id}\``);
        return interaction.reply({
          embeds: [baseEmbed(settings, `${member.user.username} • ${result.rowCount} active warning(s)`, lines.join("\n") || "No active warnings.")],
          ephemeral: true
        });
      }
      // clear-warnings command ka kaam yahan hota hai.
      if (subcommand === "clear-warnings") {
        requireConfirmation(interaction, settings);
        const reason = actionReason(interaction, settings);
        const result = await pool.query("UPDATE moderation_warnings SET active=FALSE,cleared_at=NOW(),cleared_by=$3 WHERE guild_id=$1 AND member_id=$2 AND active=TRUE", [interaction.guildId, member.id, interaction.user.id]);
        await record(pool, interaction, "WARNINGS_CLEARED", "MEMBER", member.id, {
          reason,
          count: result.rowCount
        });
        return interaction.reply({
          content: `Cleared **${result.rowCount}** warning(s) for ${member}.`,
          ephemeral: true
        });
      }
      // timeout command ka kaam yahan hota hai.
      if (subcommand === "timeout") {
        const minutes = interaction.options.getInteger("minutes", true);
        const reason = actionReason(interaction, settings);
        if (!member.moderatable) throw userError("Prix cannot timeout that member. Check role order and permissions.");
        await member.timeout(minutes * 60_000, reason);
        await record(pool, interaction, "TIMEOUT", "MEMBER", member.id, {
          reason,
          minutes
        });
        await notify(member, settings, `timeout for ${minutes} minute(s)`, reason);
        return interaction.reply({
          content: `${member} timed out for **${minutes.toLocaleString("en-IN")} minute(s)**.`,
          allowedMentions: {
            users: []
          }
        });
      }
      // untimeout command ka kaam yahan hota hai.
      if (subcommand === "untimeout") {
        const reason = actionReason(interaction, settings);
        if (!member.moderatable) throw userError("Prix cannot update that member. Check role order and permissions.");
        await member.timeout(null, reason);
        await record(pool, interaction, "UNTIMEOUT", "MEMBER", member.id, {
          reason
        });
        await notify(member, settings, "timeout removed", reason);
        return interaction.reply({
          content: `${member}'s timeout was removed.`,
          allowedMentions: {
            users: []
          }
        });
      }
      // kick command ka kaam yahan hota hai.
      if (subcommand === "kick") {
        requireConfirmation(interaction, settings);
        const reason = actionReason(interaction, settings);
        if (!member.kickable) throw userError("Prix cannot kick that member. Check role order and permissions.");
        await notify(member, settings, "removed from the server", reason);
        await member.kick(reason);
        await record(pool, interaction, "KICK", "MEMBER", member.id, {
          reason
        });
        return interaction.reply({
          content: `**${member.user.tag}** was kicked.`,
          ephemeral: true
        });
      }
      // ban command ka kaam yahan hota hai.
      if (subcommand === "ban") {
        requireConfirmation(interaction, settings);
        const reason = actionReason(interaction, settings);
        if (!member.bannable) throw userError("Prix cannot ban that member. Check role order and permissions.");
        const deleteDays = interaction.options.getInteger("delete-days") ?? 0;
        await notify(member, settings, "banned from the server", reason);
        await member.ban({
          reason,
          deleteMessageSeconds: deleteDays * 86_400
        });
        await record(pool, interaction, "BAN", "MEMBER", member.id, {
          reason,
          deleteDays
        });
        return interaction.reply({
          content: `**${member.user.tag}** was banned.`,
          ephemeral: true
        });
      }
      // nickname command ka kaam yahan hota hai.
      if (subcommand === "nickname") {
        const nickname = interaction.options.getString("name")?.trim() || null;
        if (!member.manageable) throw userError("Prix cannot change that member's nickname. Check role order.");
        await member.setNickname(nickname, `Changed by ${interaction.user.tag}`);
        await record(pool, interaction, "NICKNAME", "MEMBER", member.id, {
          reset: !nickname
        });
        return interaction.reply({
          content: nickname ? `Nickname changed to **${truncate(nickname, 32)}**.` : "Nickname reset.",
          ephemeral: true
        });
      }
    }
    // unban command ka kaam yahan hota hai.
    if (subcommand === "unban") {
      const userId = interaction.options.getString("user-id", true);
      if (!/^\d{17,20}$/.test(userId)) throw userError("Enter a valid Discord user ID.");
      const reason = actionReason(interaction, settings);
      const user = await interaction.guild.members.unban(userId, reason).catch(() => null);
      if (!user) throw userError("That ID is not banned, or Prix cannot remove the ban.");
      await record(pool, interaction, "UNBAN", "MEMBER", userId, {
        reason
      });
      return interaction.reply({
        content: `**${user.tag}** was unbanned.`,
        ephemeral: true
      });
    }
    // purge command ka kaam yahan hota hai.
    if (subcommand === "purge") {
      if (!interaction.channel?.isTextBased() || !("bulkDelete" in interaction.channel)) throw userError("This channel does not support bulk deletion.");
      const amount = interaction.options.getInteger("amount", true);
      const member = interaction.options.getUser("member");
      if (amount >= 50) requireConfirmation(interaction, settings);
      await interaction.deferReply({
        ephemeral: true
      });
      let deleted;
      if (member) {
        const messages = await interaction.channel.messages.fetch({
          limit: 100
        });
        const selected = messages.filter(message => message.author.id === member.id).first(amount);
        deleted = await interaction.channel.bulkDelete(selected, true);
      } else deleted = await interaction.channel.bulkDelete(amount, true);
      await record(pool, interaction, "PURGE", "CHANNEL", interaction.channelId, {
        requested: amount,
        deleted: deleted.size,
        memberId: member?.id ?? null
      });
      return interaction.editReply(`Deleted **${deleted.size}** recent message(s). Messages older than 14 days are skipped by Discord.`);
    }
    // slowmode command ka kaam yahan hota hai.
    if (subcommand === "slowmode") {
      if (!interaction.channel?.isTextBased() || !("setRateLimitPerUser" in interaction.channel)) throw userError("Slowmode is unavailable here.");
      const seconds = interaction.options.getInteger("seconds", true);
      await interaction.channel.setRateLimitPerUser(seconds, `Changed by ${interaction.user.tag}`);
      await record(pool, interaction, "SLOWMODE", "CHANNEL", interaction.channelId, {
        seconds
      });
      return interaction.reply({
        content: seconds ? `Slowmode set to **${seconds}s**.` : "Slowmode disabled.",
        ephemeral: true
      });
    }
    if (["lock", "unlock"].includes(subcommand)) {
      if (!interaction.channel?.permissionOverwrites) throw userError("Channel permissions cannot be changed here.");
      const locked = subcommand === "lock";
      const reason = reasonFrom(interaction, locked ? "Channel locked" : "Channel unlocked");
      await interaction.channel.permissionOverwrites.edit(interaction.guild.roles.everyone, {
        SendMessages: locked ? false : null
      }, {
        reason
      });
      await record(pool, interaction, locked ? "LOCK" : "UNLOCK", "CHANNEL", interaction.channelId, {
        reason
      });
      return interaction.reply({
        content: locked ? "🔒 Channel locked." : "🔓 Channel unlocked.",
        ephemeral: true
      });
    }
    // cases command ka kaam yahan hota hai.
    if (subcommand === "cases") {
      const result = await pool.query("SELECT id,actor_id,action,target_type,target_id,created_at FROM audit_events WHERE guild_id=$1 AND action <> 'COMMERCIAL_CATALOG_UPDATED' ORDER BY created_at DESC LIMIT 15", [interaction.guildId]);
      const lines = result.rows.map(row => `**#${row.id} ${row.action}** • ${row.target_id ? `\`${row.target_id}\`` : row.target_type} • <@${row.actor_id}> • ${discordTimestamp(new Date(row.created_at), "R")}`);
      return interaction.reply({
        embeds: [baseEmbed(settings, "Recent moderation cases", lines.join("\n") || "No cases yet.")],
        ephemeral: true
      });
    }
    // case command ka kaam yahan hota hai.
    if (subcommand === "case") {
      const id = interaction.options.getInteger("id", true);
      const result = await pool.query("SELECT * FROM audit_events WHERE guild_id=$1 AND id=$2", [interaction.guildId, id]);
      if (!result.rowCount) throw userError("Case not found in this server.");
      const row = result.rows[0];
      const safeMetadata = Object.entries(row.metadata ?? {}).filter(([key]) => !/content|token|secret/i.test(key)).map(([key, value]) => `**${key}:** ${truncate(value, 300)}`).join("\n");
      return interaction.reply({
        embeds: [baseEmbed(settings, `Case #${row.id} • ${row.action}`, `Actor: <@${row.actor_id}>\nTarget: \`${row.target_id ?? "none"}\`\nCreated: ${discordTimestamp(new Date(row.created_at), "F")}\n${safeMetadata}`)],
        ephemeral: true
      });
    }
    throw userError("That moderation command is unavailable.");
  }
};
