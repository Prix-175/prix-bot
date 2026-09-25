import {withRecords} from "../../services/records.js";
import {embedCommands} from "../embeds/editor.js";
/* AFK, custom, backup, rolemenu, schedule aur ticketpanel ke commands route karta hai. */
import { PermissionFlagsBits } from 'discord.js';
import { DAY7_GROUPS, DAY7_CATALOG } from '../../../../shared/src/catalog/panels-and-records.js';
import { buildGroupedCommand } from '../routing/group-builder.js';
import { userError } from '../../utils/discord.js';
import { afkCommand } from '../utility/afk.js';
import { recordCommand } from './scheduled-records.js';
import { panelCommand } from './panels.js';
export const day7Commands = Object.entries(DAY7_GROUPS).map(([group, category]) => ({
  data: buildGroupedCommand(category, group),
  moduleKey: category,
  cooldownMs: 3000,
  commandId: i => `${category}.${group}-${i.options.getSubcommand()}`,
  async execute(context) {
    const i = context.interaction,
      definition = DAY7_CATALOG.find(c => c.command === group && c.subcommand === i.options.getSubcommand());
    if (!definition) throw userError('Command unavailable.');
    const bit = {
      'Manage Server': PermissionFlagsBits.ManageGuild,
      'Manage Roles': PermissionFlagsBits.ManageRoles
    }[definition.permission];
    if (bit && !i.memberPermissions?.has(bit)) throw userError(`You need ${definition.permission} permission.`);
    await i.deferReply({
      ephemeral: group === "backup"
    });
    if(group==='announcement' && ['send','preview'].includes(i.options.getSubcommand())) {
      const interaction=new Proxy(i,{get(target,key){if(key==='options')return new Proxy(target.options,{get(options,prop){if(prop==='getSubcommand')return ()=>i.options.getSubcommand()==='preview'?'show':'send';const value=Reflect.get(options,prop,options);return typeof value==='function'?value.bind(options):value;}});return Reflect.get(target,key,target);}});
      return i.reply(await withRecords(context.services.database.pool,i.guildId,'embeds',db=>embedCommands({...context,interaction},db)));
    }
    const result = group === 'afk' ? await afkCommand(context) : ['rolemenu', 'ticketpanel'].includes(group) ? await panelCommand(group, context) : await recordCommand(group === "announcement" ? "schedule" : group, context);
    return i.reply(result);
  }
}));
