import { recordRef } from "../../services/records.js";
/* Role/ticket panels ke buttons, publishing aur access checks. */
import { ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
import { createRecord, findRecord, updateRecord, withRecords } from '../../services/records.js';
import { userError, baseEmbed } from '../../utils/discord.js';
import { output, recordLines, currentRole, destination } from '../../utils/record-helpers.js';
import { openTicket } from '../tickets/commands.js';
import { checkCommandAccess } from '../routing/command-execution.js';
import { DAY7_GROUPS } from '../../../../shared/src/catalog/panels-and-records.js';
export async function panelPayload(group, row, i, settings) {
  const components = [];
  if (group === 'ticketpanel') components.push(new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId(`prix:day7:ticket:${row.id}`).setLabel(row.data.label || 'Open ticket').setStyle(ButtonStyle.Primary).setDisabled(row.state !== 'active')));else {
    const roles = [];
    for (const id of row.data.roleIds ?? []) roles.push(await currentRole(i, id, settings));
    if (!roles.length) throw userError('Add at least one safe role first.');
    for (let index = 0; index < roles.length; index += 5) components.push(new ActionRowBuilder().addComponents(roles.slice(index, index + 5).map(role => new ButtonBuilder().setCustomId(`prix:day7:role:${row.id}:${role.id}`).setLabel(role.name.slice(0, 80)).setStyle(ButtonStyle.Secondary).setDisabled(row.state !== 'active'))));
  }
  return {
    embeds: [baseEmbed(settings, row.title, row.body)],
    components,
    allowedMentions: {
      parse: []
    }
  };
}
export async function panelCommand(group, context) {
  const {
      interaction: i,
      settings,
      services
    } = context,
    action = i.options.getSubcommand(),
    text = n => i.options.getString(n),
    say = (title, value) => output(settings, title, value);
  // Ticket opening has its own per-member transaction, not a nested panel transaction.
  if (group === 'ticketpanel' && action === 'open') {
    const row = await withRecords(services.database.pool, i.guildId, group, db => findRecord(db, i.guildId, group, text('id'), i.user.id));
    if (row.state !== 'active') throw userError('Command unavailable.');
    await checkCommandAccess({
      command: {
        moduleKey: 'tickets',
        cooldownMs: 3000
      },
      interaction: i,
      settings,
      services,
      commandId: 'tickets.open'
    });
    const channel = await openTicket(i, settings, services, text('subject'));
    return say('Ticket created', `${channel}`);
  }
  return withRecords(services.database.pool, i.guildId, group, async db => {
    // create command ka kaam yahan hota hai.
    if (action === 'create') {
      const catalog = await services.commercialCache.get(),
        tier = catalog.tiers.find(t => t.code === settings.plan),
        limit = tier?.limits?.[group === 'rolemenu' ? 'rolePanels' : 'ticketPanels'] ?? 1;
      const row = await createRecord(db, {
        guild: i.guildId,
        category: group,
        owner: i.user.id,
        title: text('name'),
        body: text('text'),
        data: group === 'rolemenu' ? {
          roleIds: []
        } : {
          label: 'Open ticket'
        },
        limit: Math.min(250, limit)
      });
      return say('Panel created', `ID: \`${recordRef(row)}\`\nConfigure it, then use /${group} publish.`);
    }
    // list command ka kaam yahan hota hai.
    if (action === 'list') {
      const rows = await db.query('SELECT * FROM community_records WHERE guild_id=$1 AND category=$2 ORDER BY created_at DESC LIMIT 10 OFFSET $3', [i.guildId, group, ((i.options.getInteger('page') ?? 1) - 1) * 10]);
      return say('Panels • page ' + (i.options.getInteger('page') ?? 1), recordLines(rows.rows));
    }
    const row = await findRecord(db, i.guildId, group, text('id'), i.user.id);
    // show command ka kaam yahan hota hai.
    if (action === 'show') return say(row.title, `${row.body}\nID: \`${recordRef(row)}\`\nState: ${row.state}\n${JSON.stringify(row.data, null, 2)}`);
    if (group === 'rolemenu' && ['join', 'leave'].includes(action)) {
      if (row.state !== 'active') throw userError('Command unavailable.');
      const requested = i.options.getRole('role');
      if (!row.data.roleIds?.includes(requested?.id)) throw userError('This role is not in that panel.');
      const role = await currentRole(i, requested.id, settings),
        member = await i.guild.members.fetch(i.user.id);
      await member.roles[action === 'join' ? 'add' : 'remove'](role, 'Prix self-role panel');
      return say('Role updated', `${role.name} ${action === 'join' ? 'added' : 'removed'}.`);
    }
    // delete command ka kaam yahan hota hai.
    if (action === 'delete') {
      if (i.options.getBoolean('confirm') !== true) throw userError('Set confirm:true to delete the panel.');
      await db.query('DELETE FROM community_records WHERE id=$1', [row.id]);
      // Old messages remain visible but their IDs no longer authorize an action.
      return say('Panel deleted', 'Old panel buttons are invalid. Existing roles and tickets are preserved.');
    }
    // publish command ka kaam yahan hota hai.
    if (action === 'publish') {
      const channel = destination(i, i.options.getChannel('channel'));
      const payload = await panelPayload(group, row, i, settings);
      let message;
      if (row.data.channelId === channel.id && row.data.messageId) message = await channel.messages.fetch(row.data.messageId).catch(() => null);
      if (message?.author?.id === i.guild.members.me.id) message = await message.edit(payload);else message = await channel.send(payload);
      await updateRecord(db, row, {
        data: {
          channelId: channel.id,
          messageId: message.id
        }
      });
      return say('Panel published', `<#${channel.id}> • ${message.id}\nPublish again after editing to refresh its appearance.`);
    }
    let changes;
    if (['rename', 'title'].includes(action)) changes = {
      title: text('name')
    };else // description command ka kaam yahan hota hai.
      if (action === 'description') changes = {
        body: text('text')
      };else // button command ka kaam yahan hota hai.
        if (action === 'button') {
          if (text('label').length > 80) throw userError('Button labels can contain at most 80 characters.');
          changes = {
            data: {
              label: text('label')
            }
          };
        } else if (['enable', 'disable'].includes(action)) changes = {
          state: action === 'enable' ? 'active' : 'paused'
        };else if (group === 'rolemenu' && ['add', 'remove'].includes(action)) {
          const role = i.options.getRole('role');
          // add command ka kaam yahan hota hai.
          if (action === 'add') await currentRole(i, role.id, settings, {
            manager: true
          });
          const roleIds = action === 'add' ? [...new Set([...(row.data.roleIds ?? []), role.id])] : (row.data.roleIds ?? []).filter(id => id !== role.id);
          if (roleIds.length > 20) throw userError('A panel supports at most 20 roles.');
          changes = {
            data: {
              roleIds
            }
          };
        } else throw userError('Command unavailable.');
    await updateRecord(db, row, changes);
    return say('Panel updated', 'Access changes apply immediately. Publish again to refresh the message appearance.');
  });
}
export async function handleDay7Panel(interaction, services) {
  const match = interaction.customId.match(/^prix:day7:(ticket|role):([0-9a-f-]{36})(?::(\d{17,20}))?$/);
  if (!match) return false;
  await interaction.deferReply({
    ephemeral: true
  });
  const [, type, id, roleId] = match,
    settings = await services.settingsCache.get(interaction.guildId),
    group = type === 'ticket' ? 'ticketpanel' : 'rolemenu';
  const row = await withRecords(services.database.pool, interaction.guildId, group, db => findRecord(db, interaction.guildId, group, id, interaction.user.id));
  if (row.state !== 'active' || row.data.messageId !== interaction.message.id || row.data.channelId !== interaction.channelId) throw userError('This panel is unavailable.');
  const member = await interaction.guild.members.fetch(interaction.user.id);
  const action = type === 'ticket' ? 'open' : member.roles.cache.has(roleId) ? 'leave' : 'join';
  await checkCommandAccess({
    command: {
      moduleKey: DAY7_GROUPS[group],
      cooldownMs: 3000
    },
    interaction,
    settings,
    services,
    commandId: `${DAY7_GROUPS[group]}.${group}-${action}`
  });
  if (type === 'ticket') {
    await checkCommandAccess({
      command: {
        moduleKey: 'tickets',
        cooldownMs: 3000
      },
      interaction,
      settings,
      services,
      commandId: 'tickets.open'
    });
    const channel = await openTicket(interaction, settings, services, row.title);
    await interaction.editReply({
      content: `Ticket created: ${channel}`,
      allowedMentions: {
        parse: []
      }
    });
  } else {
    if (!row.data.roleIds?.includes(roleId)) throw userError('Role is no longer available in this panel.');
    const role = await currentRole(interaction, roleId, settings);
    await member.roles[action === 'join' ? 'add' : 'remove'](role, 'Prix self-role button');
    await interaction.editReply({
      content: `${role.name} ${action === 'join' ? 'added' : 'removed'}.`,
      allowedMentions: {
        parse: []
      }
    });
  }
  return true;
}
