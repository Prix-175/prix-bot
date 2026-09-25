import { recordRef } from "../services/records.js";
/* record helpers: kai commands me use hone wale chhote common helpers. */
import { PermissionFlagsBits, AttachmentBuilder } from 'discord.js';
import { COMMAND_CATALOG } from '../../../shared/src/command-catalog.js';
import { baseEmbed, userError, ensureManageableRole } from './discord.js';
export const snapshotKeys = ['prefix', 'accentColor', 'embedFooter', 'timezone', 'modules'];
export const snapshot = settings => Object.fromEntries(snapshotKeys.filter(k => settings[k] !== undefined).map(k => [k, structuredClone(settings[k])]));
export const output = (settings, title, description) => ({
  embeds: [baseEmbed(settings, title, description)],
  ephemeral: true,
  allowedMentions: {
    parse: []
  }
});
export const upload = (value, name) => ({
  files: [new AttachmentBuilder(Buffer.from(JSON.stringify(value, null, 2)), {
    name
  })],
  ephemeral: true
});
export function triggerName(value, settings) {
  const name = String(value ?? '').trim().toLowerCase();
  const reserved = new Set(['help', 'commands', 'ping', 'latency', 'server', 'config', 'create', 'delete', 'role', 'mod', 'info', 'ticket', ...COMMAND_CATALOG.flatMap(c => [c.name, c.command, c.category]), ...Object.values(settings.commands ?? {}).flatMap(c => c.aliases ?? [])]);
  if (!/^[a-z][a-z0-9_-]{1,31}$/.test(name) || reserved.has(name)) throw userError('Choose a 2–32 character trigger using letters, digits, _ or -. Built-in commands and aliases are reserved.');
  return name;
}
export function renderResponse(text, interaction) {
  return String(text).replace(/\{\{(username|server|user)\}\}/g, (_, key) => ({
    username: interaction.user.username,
    server: interaction.guild.name,
    user: `<@${interaction.user.id}>`
  })[key]).slice(0, 1900);
}
export function destination(interaction, channel) {
  if (!channel || channel.guildId !== interaction.guildId || !channel.isTextBased() || channel.isThread?.() || !channel.permissionsFor(interaction.member)?.has([PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages]) || !channel.permissionsFor(interaction.guild.members.me)?.has([PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.EmbedLinks])) throw userError('Choose a server text channel where you and Prix can view and send messages, and Prix can embed links.');
  return channel;
}
export function safeSelfRole(interaction, role, settings, {
  manager = false
} = {}) {
  if (!role || role.id === interaction.guildId || role.managed || role.permissions.bitfield !== 0n || !role.editable) throw userError('Self-role panels accept editable roles with no server-wide permissions.');
  if ([...(settings.roles?.managerRoleIds ?? []), ...(settings.tickets?.supportRoleIds ?? []), ...(settings.community?.welcome?.roleIds ?? [])].includes(role.id)) throw userError('This role is reserved for staff or automatic role assignment.');
  const dangerous = [PermissionFlagsBits.Administrator, PermissionFlagsBits.ManageChannels, PermissionFlagsBits.ManageRoles, PermissionFlagsBits.ManageWebhooks, PermissionFlagsBits.ManageMessages, PermissionFlagsBits.ManageThreads, PermissionFlagsBits.MentionEveryone, PermissionFlagsBits.MuteMembers, PermissionFlagsBits.MoveMembers, PermissionFlagsBits.DeafenMembers];
  for (const c of interaction.guild.channels.cache.values()) {
    const allow = c.permissionOverwrites?.cache?.get(role.id)?.allow;
    if (allow && dangerous.some(bit => allow.has(bit))) throw userError('This role has staff permissions in a channel. Choose another role.');
  }
  if (manager) ensureManageableRole(interaction, role);
  return role;
}
export async function currentRole(interaction, id, settings, options) {
  const role = await interaction.guild.roles.fetch(id).catch(() => null);
  return safeSelfRole(interaction, role, settings, options);
}
export const recordLines = rows => rows.map(row => `**${row.title}** • ${row.state}\nID: \`${recordRef(row)}\`${row.due_at ? `\nDue: <t:${Math.floor(new Date(row.due_at).getTime() / 1000)}:R>` : ''}`).join('\n\n') || 'No entries.';
