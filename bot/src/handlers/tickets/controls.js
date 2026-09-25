// Stable component IDs work after a restart. Every action reuses command access checks.
import { ActionRowBuilder, ButtonBuilder, ButtonStyle } from 'discord.js';
import { userError } from '../../utils/discord.js';
import { executeCommand } from '../routing/command-execution.js';
export function ticketControls(id) {
  return new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId(`prix:ticket:${id}:claim`).setLabel('Claim').setStyle(ButtonStyle.Primary), new ButtonBuilder().setCustomId(`prix:ticket:${id}:close`).setLabel('Close').setStyle(ButtonStyle.Danger), new ButtonBuilder().setCustomId(`prix:ticket:${id}:transcript`).setLabel('Transcript').setStyle(ButtonStyle.Secondary), new ButtonBuilder().setCustomId(`prix:ticket:${id}:reopen`).setLabel('Reopen').setStyle(ButtonStyle.Secondary));
}
export async function handleTicketControl(i, services) {
  const m = i.customId.match(/^prix:ticket:([0-9a-f-]{36}):(claim|close|transcript|reopen)$/);
  if (!m) return false;
  // Acknowledge before database/API work so busy Discord calls do not expire the button.
  await i.deferReply({
    ephemeral: true
  });
  const row = (await services.database.pool.query('SELECT * FROM tickets WHERE id=$1 AND guild_id=$2 AND channel_id=$3', [m[1], i.guildId, i.channelId])).rows[0];
  if (!row || row.control_message_id !== i.message.id) throw userError('These ticket controls are no longer active.');
  const settings = await services.settingsCache.get(i.guildId);
  const facade = new Proxy(i, {
    get(target, key) {
      if (key === 'options') return {
        getSubcommand: () => m[2],
        getString: () => null,
        getInteger: () => null,
        getUser: () => null,
        getMember: () => null
      };
      const value = Reflect.get(target, key, target);
      return typeof value === 'function' ? value.bind(target) : value;
    }
  });
  await executeCommand({
    command: services.registry.get('ticket'),
    interaction: facade,
    settings,
    services,
    requestId: i.id
  });
  return true;
}
