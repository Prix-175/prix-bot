/* Command ke permission label ko Discord permission se match karta hai. */
import { PermissionFlagsBits } from 'discord.js';
import { COMMANDS_BY_ID } from '../../../../shared/src/command-catalog.js';
import { requireTicketStaff, userError } from '../../utils/discord.js';
export const CATALOG_PERMISSIONS = Object.freeze({
  'Ban Members': PermissionFlagsBits.BanMembers,
  'Manage Channels': PermissionFlagsBits.ManageChannels,
  'Manage Server': PermissionFlagsBits.ManageGuild,
  'Manage Roles': PermissionFlagsBits.ManageRoles,
  'Manage Threads': PermissionFlagsBits.ManageThreads,
  'Create Invite': PermissionFlagsBits.CreateInstantInvite,
  'Moderate Members': PermissionFlagsBits.ModerateMembers,
  'Kick Members': PermissionFlagsBits.KickMembers,
  'Manage Messages': PermissionFlagsBits.ManageMessages,
  'Manage Nicknames': PermissionFlagsBits.ManageNicknames
});
export function enforceCatalogPermission(interaction, settings, commandId) {
  const definition = COMMANDS_BY_ID[commandId];
  if (!definition || definition.permission === 'Everyone') return;
  if (definition.permission === 'Server Owner') {
    if (interaction.user.id !== interaction.guild.ownerId) throw userError('Only the server owner can use this command.');
    return;
  }
  if (definition.permission === 'Ticket staff') return requireTicketStaff(interaction, settings);
  const permission = CATALOG_PERMISSIONS[definition.permission];
  if (!permission) throw userError('Command unavailable. Its permission configuration needs review.');
  if (!interaction.memberPermissions?.has(permission)) throw userError(`You need **${definition.permission}** permission to use this command.`);
}
