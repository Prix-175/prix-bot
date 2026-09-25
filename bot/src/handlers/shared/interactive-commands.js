/* Tools, reactions, games, market aur moderation tools ko sahi handler tak bhejta hai. */
import { PermissionFlagsBits } from 'discord.js';
import { DAY9_GROUPS, DAY9_CATALOG } from '../../../../shared/src/catalog/interactive.js';
import { buildGroupedCommand } from '../routing/group-builder.js';
import { userError } from '../../utils/discord.js';
import { withRecords } from '../../services/records.js';
import { utility } from '../utility/tools.js';
import { reaction } from '../fun/reactions.js';
import { economy } from '../economy/marketplace.js';
import { game } from '../games/rounds.js';
import { moderation, applyLockdown } from '../moderation/tools.js';
import { shield } from '../automod/spam-filter.js';
const bits = {
  'Manage Server': PermissionFlagsBits.ManageGuild,
  'Manage Channels': PermissionFlagsBits.ManageChannels,
  'Ban Members': PermissionFlagsBits.BanMembers
};
export const day9Commands = Object.entries(DAY9_GROUPS).map(([group, category]) => ({
  data: buildGroupedCommand(category, group),
  moduleKey: category,
  cooldownMs: group === 'play' ? 1000 : 3000,
  commandId: i => `${category}.${group}-${i.options.getSubcommand()}`,
  async execute(context) {
    const {
        interaction: i,
        services
      } = context,
      def = DAY9_CATALOG.find(c => c.command === group && c.subcommand === i.options.getSubcommand());
    if (!def) throw userError('Command unavailable.');
    if (bits[def.permission] && !i.memberPermissions?.has(bits[def.permission])) throw userError(`You need ${def.permission}.`);
    if (def.permission === 'Server Owner' && i.user.id !== i.guild.ownerId) throw userError('Server owner only.');
    await i.deferReply({
      ephemeral: !['fun', 'economy', 'games'].includes(category) || group === 'play' && i.options.getSubcommand() === 'choose'
    });
    let result = group === 'tools' ? await utility(context) : group === 'react' ? await reaction(context) : group === 'modtools' ? await moderation(context) : await withRecords(services.database.pool, i.guildId, category === 'economy' ? 'economy' : group, db => group === 'play' ? game(context, db) : group === 'shield' ? shield(context, db) : economy(group, context, db));
    if (result?.sent) return;
    if (result?.lockdown) result = await applyLockdown(context, result.lockdown);
    if (i.expectedRoundId && !result.publish) {
      const data = {
        ...result,
        allowedMentions: {
          parse: []
        }
      };
      delete data.ephemeral;
      await i.channel.send(data);
      return i.reply({
        content: 'Game updated in this channel.'
      });
    }
    if (result.publish) {
      delete result.publish;
      const publicPayload = {
        ...result,
        allowedMentions: {
          parse: []
        }
      };
      delete publicPayload.ephemeral;
      await i.channel.send(publicPayload);
      return i.reply({
        content: 'Round complete. Results are posted in this channel.'
      });
    }
    return i.reply(result);
  }
}));
