/* Module command ka permission/reply check karke sahi handler ko bhejta hai. */
import { PermissionFlagsBits } from 'discord.js';
import { EXTENDED_CATEGORIES } from '../../../../shared/src/catalog/modules.js';
import { COMMANDS_BY_ID } from '../../../../shared/src/command-catalog.js';
import { buildGroupedCommand } from '../routing/group-builder.js';
import { userError } from '../../utils/discord.js';
import { withRecords } from '../../services/records.js';
import { recordCommands } from './content-records.js';
import { personalCommands } from './member-records.js';
import { embedCommands } from '../embeds/editor.js';
import { managementCommands } from '../management/server-tools.js';
import { analyticsCommands } from '../analytics/reports.js';
const permissions = {
  'Manage Server': PermissionFlagsBits.ManageGuild,
  'Manage Channels': PermissionFlagsBits.ManageChannels,
  'Manage Threads': PermissionFlagsBits.ManageThreads,
  'Create Invite': PermissionFlagsBits.CreateInstantInvite
};
export const extendedCommands = EXTENDED_CATEGORIES.filter(([category]) => category !== 'games').map(([category]) => ({
  data: buildGroupedCommand(category),
  moduleKey: category,
  cooldownMs: 5000,
  commandId: i => category + '.' + i.options.getSubcommand(),
  async execute(context) {
    const {
        interaction: i,
        services
      } = context,
      definition = COMMANDS_BY_ID[category + '.' + i.options.getSubcommand()],
      required = permissions[definition.permission];
    if (required && !i.memberPermissions?.has(required)) throw userError('You need ' + definition.permission + ' permission.');
    await i.deferReply({
      ephemeral: !["economy", "games"].includes(category)
    });
    const result = category === 'management' ? await managementCommands(context) : await withRecords(services.database.pool, i.guildId, category, db => ['productivity', 'knowledge', 'events'].includes(category) ? recordCommands(category, context, db) : ['profiles', 'games', 'economy'].includes(category) ? personalCommands(category, context, db) : category === 'embeds' ? embedCommands(context, db) : analyticsCommands(context, db));
    return i.reply(result);
  }
}));
