// Staff are exempt from message filters. This never grants command or anti-nuke access.
import { PermissionFlagsBits as P } from 'discord.js';
const staffPermissions = [P.Administrator, P.ManageGuild, P.ManageMessages, P.ModerateMembers, P.KickMembers, P.BanMembers];
export function isMessageFilterExempt(message, settings) {
  const member = message.member;
  if (!message.guild || !member) return false;
  if (message.author?.id === message.guild.ownerId) return true;
  if (staffPermissions.some(permission => member.permissions?.has(permission))) return true;
  const rule = settings.automod ?? {};
  return (rule.exemptChannelIds ?? []).includes(message.channelId)
    || (rule.exemptRoleIds ?? []).some(id => member.roles?.cache?.has(id));
}
