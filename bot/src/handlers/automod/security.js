// Only the Discord server owner changes raid/nuke containment or trusted users.
import { PermissionFlagsBits as P } from 'discord.js';
import { buildGroupedCommand } from '../routing/group-builder.js';
import { securityConfig } from '../../services/server-security.js';
import { withRecords } from '../../services/records.js';
import { baseEmbed, userError } from '../../utils/discord.js';
import { destination } from '../../utils/record-helpers.js';
export const securityCommand = {
  data: buildGroupedCommand('automod', 'security'),
  moduleKey: 'automod',
  cooldownMs: 3000,
  commandId: i => 'automod.security-' + i.options.getSubcommand(),
  async execute({
    interaction: i,
    services,
    settings
  }) {
    const a = i.options.getSubcommand();
    if (a === 'status') {
      if (!i.memberPermissions?.has(P.ManageGuild)) throw userError('You need Manage Server.');
    } else if (i.user.id !== i.guild.ownerId) throw userError('Only the Discord server owner can change security containment.');
    await i.deferReply({
      ephemeral: true
    });
    const c = await withRecords(services.database.pool, i.guildId, 'security-config', async db => {
      const c = await securityConfig(db, i.guildId),
        get = n => i.options.getInteger(n);
      if (a === 'anti-raid') c.raid = {
        ...c.raid,
        enabled: i.options.getBoolean('enabled'),
        joins: get('joins') ?? c.raid.joins,
        seconds: get('seconds') ?? c.raid.seconds,
        action: i.options.getString('action') ?? c.raid.action,
        accountHours: get('account-hours') ?? c.raid.accountHours
      };else if (a === 'anti-nuke') c.nuke = {
        ...c.nuke,
        enabled: i.options.getBoolean('enabled'),
        actions: get('actions') ?? c.nuke.actions,
        seconds: get('seconds') ?? c.nuke.seconds,
        action: i.options.getString('action') ?? c.nuke.action
      };else if (a === 'log-channel') c.channelId = destination(i, i.options.getChannel('channel')).id;else if (a === 'trusted-add') {
        const id = i.options.getUser('member').id;
        if (!c.trusted.includes(id)) {
          if (c.trusted.length >= 25) throw userError('At most 25 trusted members.');
          c.trusted.push(id);
        }
      } else if (a === 'trusted-remove') c.trusted = c.trusted.filter(id => id !== i.options.getUser('member').id);
      if (a !== 'status') await db.query("INSERT INTO prix_member_state(guild_id,user_id,kind,data) VALUES($1,$1,'server-security',$2) ON CONFLICT(guild_id,user_id,kind) DO UPDATE SET data=EXCLUDED.data,updated_at=NOW()", [i.guildId, JSON.stringify(c)]);
      return c;
    });
    const me = i.guild.members.me.permissions;
    return i.editReply({
      embeds: [baseEmbed(settings, 'Server protection', `Anti-raid: ${c.raid.enabled ? 'ON' : 'OFF'} · ${c.raid.joins} joins / ${c.raid.seconds}s · ${c.raid.action}\nAnti-nuke: ${c.nuke.enabled ? 'ON' : 'OFF'} · ${c.nuke.actions} actions / ${c.nuke.seconds}s · ${c.nuke.action}\nLog channel: ${c.channelId ? '<#' + c.channelId + '>' : 'not set'}\nTrusted members: ${c.trusted.map(id => '<@' + id + '>').join(', ') || 'none'}\n\nMember events: ${services.config?.ENABLE_MEMBER_EVENTS ? 'enabled' : 'OFF — anti-raid needs ENABLE_MEMBER_EVENTS=true and Server Members Intent'}\nView Audit Log: ${me.has(P.ViewAuditLog) ? 'yes' : 'MISSING'}\nManage Roles: ${me.has(P.ManageRoles) ? 'yes' : 'MISSING for containment'}\nModerate Members: ${me.has(P.ModerateMembers) ? 'yes' : 'MISSING for raid timeouts'}\n\nPrix must be above the roles it contains. Owner/higher roles cannot be contained. Audit monitoring reacts after actions; it cannot restore deleted messages. Filters use /automod and /shield.`)],
      allowedMentions: {
        parse: []
      }
    });
  }
};
