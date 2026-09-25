/* discord: kai commands me use hone wale chhote common helpers. */
import { EmbedBuilder, PermissionFlagsBits } from "discord.js";
export function userError(message) {
  const error = new Error(message);
  error.code = "USER_ERROR";
  return error;
}
export function requirePermission(interaction, permission, label) {
  if (!interaction.memberPermissions?.has(permission)) throw userError(`You need **${label}** permission to use this.`);
}
export function requireTicketStaff(interaction, settings) {
  const member = interaction.member;
  const isStaff = interaction.memberPermissions?.has(PermissionFlagsBits.ManageChannels) || settings.tickets.supportRoleIds.some(id => member?.roles?.cache?.has(id));
  if (!isStaff) throw userError("This action is limited to configured ticket staff.");
}
export function ensureMemberAction(interaction, member, {
  allowSelf = false
} = {}) {
  if (!member || !interaction.guild) throw userError("Member could not be found.");
  if (member.id === interaction.user.id) {
    if (allowSelf) return;
    throw userError("You cannot use this action on yourself.");
  }
  if (member.id === interaction.guild.ownerId) throw userError("The server owner cannot be targeted.");
  const actor = interaction.member;
  const bot = interaction.guild.members.me;
  if (actor?.id !== interaction.guild.ownerId && actor?.roles?.highest?.comparePositionTo(member.roles.highest) <= 0) {
    throw userError("That member is equal to or above your highest role.");
  }
  if (!bot || bot.roles.highest.comparePositionTo(member.roles.highest) <= 0) throw userError("Move Prix's role above that member first.");
}
export function ensureManageableRole(interaction, role) {
  if (!role || !interaction.guild) throw userError("Role could not be found.");
  if (role.id === interaction.guild.id || role.managed) throw userError("That role cannot be managed.");
  const actor = interaction.member;
  const bot = interaction.guild.members.me;
  if (actor?.id !== interaction.guild.ownerId && actor?.roles?.highest?.comparePositionTo(role) <= 0) throw userError("That role is equal to or above your highest role.");
  if (!bot || bot.roles.highest.comparePositionTo(role) <= 0) throw userError("Move Prix's role above that role first.");
}
export function baseEmbed(settings, title, description) {
  const embed = new EmbedBuilder().setColor(settings.accentColor).setTitle(truncate(title, 256)).setTimestamp();
  if (description) embed.setDescription(truncate(description, 4096));
  if (settings.embedFooter) embed.setFooter({
    text: settings.embedFooter
  });
  return embed;
}
export function truncate(text, length = 1_000) {
  const value = String(text ?? "");
  return value.length <= length ? value : `${value.slice(0, length - 1)}…`;
}
export function humanDuration(milliseconds) {
  let seconds = Math.max(0, Math.floor(milliseconds / 1000));
  const days = Math.floor(seconds / 86_400);
  seconds %= 86_400;
  const hours = Math.floor(seconds / 3_600);
  seconds %= 3_600;
  const minutes = Math.floor(seconds / 60);
  seconds %= 60;
  return [[days, "d"], [hours, "h"], [minutes, "m"], [seconds, "s"]].filter(([value]) => value).map(([value, unit]) => `${value}${unit}`).join(" ") || "0s";
}
export function discordTimestamp(date, style = "F") {
  return `<t:${Math.floor(date.getTime() / 1000)}:${style}>`;
}
export function reasonFrom(interaction, fallback = "No reason provided") {
  return truncate(interaction.options.getString("reason")?.trim() || fallback, 480);
}
export async function auditAction(pool, {
  guildId,
  actorId,
  action,
  targetType,
  targetId = null,
  requestId,
  metadata = {}
}) {
  await pool.query("INSERT INTO audit_events (guild_id,actor_id,action,target_type,target_id,request_id,metadata) VALUES ($1,$2,$3,$4,$5,$6,$7::jsonb)", [guildId, actorId, action, targetType, targetId, requestId, JSON.stringify(metadata)]);
}
export function cleanChannelName(input) {
  return String(input ?? "ticket").toLowerCase().replace(/[^a-z0-9-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 80) || "ticket";
}
export const permissions = PermissionFlagsBits;
