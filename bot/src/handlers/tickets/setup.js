// One setup command posts a durable panel; the existing panel router handles its button.
import { ActionRowBuilder, ButtonBuilder, ButtonStyle, PermissionFlagsBits, ChannelType } from 'discord.js';
import { withRecords, createRecord, updateRecord } from '../../services/records.js';
import { baseEmbed, userError } from '../../utils/discord.js';
import { destination } from '../../utils/record-helpers.js';
export async function setupTicket({
  interaction: i,
  settings,
  services
}) {
  if (!i.memberPermissions?.has(PermissionFlagsBits.ManageGuild)) throw userError('You need Manage Server.');
  if (!i.guild.members.me.permissions.has(PermissionFlagsBits.ManageChannels)) throw userError('Prix needs Manage Channels to create private tickets.');
  const channel = destination(i, i.options.getChannel('channel') ?? i.channel);
  const role = i.options.getRole('support-role'),
    category = i.options.getChannel('category');
  if (role && (role.id === i.guildId || role.guild?.id && role.guild.id !== i.guildId || role.managed)) throw userError('Choose a normal support role, not @everyone or a managed role.');
  if (category && (category.guildId !== i.guildId || category.type !== ChannelType.GuildCategory)) throw userError('Choose a category in this server.');
  await i.deferReply({
    ephemeral: true
  });
  if (role || category) {
    const tickets = {
      ...settings.tickets,
      ...(role ? {
        supportRoleIds: [...new Set([...settings.tickets.supportRoleIds, role.id])]
      } : {}),
      ...(category ? {
        categoryId: category.id
      } : {})
    };
    const saved = await services.database.pool.query("UPDATE guild_settings SET settings=jsonb_set(settings,'{tickets}',$3::jsonb),version=version+1,updated_at=NOW() WHERE guild_id=$1 AND version=$2 RETURNING version", [i.guildId, settings.version, JSON.stringify(tickets)]);
    if (!saved.rowCount) throw userError('Settings changed. Retry setup.');
    settings = {
      ...settings,
      tickets
    };
    services.settingsCache.invalidate(i.guildId);
    await services.settingsCache.publish?.(i.guildId, Number(saved.rows[0].version))?.catch(() => console.warn(JSON.stringify({
      event: "ticket_settings_publish_failed"
    })));
  }
  const result = await withRecords(services.database.pool, i.guildId, 'ticketpanel', async db => {
    let row = (await db.query("SELECT * FROM community_records WHERE guild_id=$1 AND category='ticketpanel' AND data->>'quickSetup'='true' ORDER BY created_at LIMIT 1 FOR UPDATE", [i.guildId])).rows[0];
    if (!row) row = await createRecord(db, {
      guild: i.guildId,
      category: 'ticketpanel',
      owner: i.user.id,
      title: settings.tickets.panelName || 'Support',
      body: 'Need help? Click Create ticket below. A private channel will open for you and our support team.',
      data: {
        quickSetup: true,
        label: 'Create ticket'
      },
      limit: 250
    });
    const embed = baseEmbed(settings, row.title, row.body);
    if (settings.tickets.bannerUrl) embed.setImage(settings.tickets.bannerUrl);
    const payload = {
      embeds: [embed],
      components: [new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId(`prix:day7:ticket:${row.id}`).setLabel('Create ticket').setStyle(ButtonStyle.Primary))],
      allowedMentions: {
        parse: []
      }
    };
    let message = row.data.channelId === channel.id && row.data.messageId ? await channel.messages.fetch(row.data.messageId).catch(() => null) : null;
    if (message?.author?.id === i.guild.members.me.id) message = await message.edit(payload);else message = await channel.send(payload);
    await updateRecord(db, row, {
      state: 'active',
      data: {
        channelId: channel.id,
        messageId: message.id
      }
    });
    return {
      message,
      row
    };
  });
  return i.editReply({
    content: `Ticket panel ready in <#${channel.id}>. Members can click Create ticket. Support staff: ${settings.tickets.supportRoleIds.length ? 'configured roles' : 'server administrators; configure a support role for other staff'}.`,
    allowedMentions: {
      parse: []
    }
  });
}
