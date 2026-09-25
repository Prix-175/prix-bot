/* information ka help handler. Interaction se input leta hai aur result/reply deta hai. */
import { commandReadiness } from "../../../../shared/src/command-readiness.js";
import { ActionRowBuilder, AttachmentBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder, PermissionFlagsBits, SlashCommandBuilder, StringSelectMenuBuilder } from 'discord.js';
import { COMMAND_CATALOG, COMMAND_CATEGORIES, COMMANDS_BY_ID, searchCommands } from '../../../../shared/src/command-catalog.js';
import { commandUsage, prefixExample, argumentHelp } from '../../../../shared/src/command-help.js';
import { effectiveOverrides, policyFor } from '../../../../shared/src/command-policy.js';
import { tierAllowsCommand } from '../../../../shared/src/commercial-catalog.js';
import { resolvePrefix } from '../routing/prefix-router.js';
export const HELP_MENU_ID = 'prix:help:category';
export const HELP_COMMAND_ID = 'prix:help:command';
const SEARCH_TITLE = 'Help search • ';
const PAGE_SIZE = 6;
const mentions = {
  parse: [],
  repliedUser: false
};
const code = value => '`' + String(value).replaceAll('`', 'ˋ') + '`';
const footer = (embed, settings) => settings.embedFooter ? embed.setFooter({
  text: settings.embedFooter
}) : embed;
const state = (settings, catalog, command) => commandReadiness(command.id).state === 'in-development' ? 'In development — unavailable in this beta' : settings.modules[command.category] === false ? 'Category OFF' : settings.commands?.[command.id]?.enabled === false ? 'Command OFF' : tierAllowsCommand(catalog, settings.plan, command.id) ? 'Enabled (permissions still apply)' : 'Command unavailable';
function menu(selected) {
  return new ActionRowBuilder().addComponents(new StringSelectMenuBuilder().setCustomId(HELP_MENU_ID).setPlaceholder('Browse a command category').addOptions(COMMAND_CATEGORIES.map(category => ({
    label: category.name,
    value: category.id,
    emoji: category.emoji,
    description: category.description.slice(0, 100),
    default: category.id === selected
  }))));
}
function commandMenu(commands) {
  return new ActionRowBuilder().addComponents(new StringSelectMenuBuilder().setCustomId(HELP_COMMAND_ID).setPlaceholder('How to use — choose a command').addOptions(commands.map(command => ({
    label: `/${command.command} ${command.subcommand}`,
    value: command.id,
    description: command.summary.slice(0, 100)
  }))));
}
function navigation(id, page, pages, back = false) {
  const button = (label, target, disabled) => new ButtonBuilder().setCustomId(`${id}:${target}`).setLabel(label).setStyle(ButtonStyle.Secondary).setDisabled(disabled);
  const row = new ActionRowBuilder().addComponents(button('Previous', page - 1, page === 0), button(`${page + 1} / ${pages}`, page, true), button('Next', page + 1, page === pages - 1));
  if (back) row.addComponents(new ButtonBuilder().setCustomId('prix:help:page:home:0').setLabel('All categories').setStyle(ButtonStyle.Primary));
  return row;
}
function pageNumber(value, count, size) {
  const pages = Math.max(1, Math.ceil(count / size));
  return {
    pages,
    page: Math.min(pages - 1, Math.max(0, Number.isInteger(value) ? value : 0))
  };
}
function commandField(command, settings, catalog) {
  return {
    name: `/${command.command} ${command.subcommand}`,
    value: `${command.summary}\n**How to use:** ${code(commandUsage(command))}\n**Prefix example:** ${code(prefixExample(command, settings.prefix))}\n${state(settings, catalog, command)}`
  };
}
const payload = (embed, components) => ({
  embeds: [embed],
  components,
  ephemeral: true,
  allowedMentions: mentions
});
export async function home(settings, services, categoryId, requestedPage = 0) {
  const catalog = await services.commercialCache.get();
  const category = COMMAND_CATEGORIES.find(item => item.id === categoryId);
  const entries = category ? COMMAND_CATALOG.filter(item => item.category === category.id) : COMMAND_CATEGORIES;
  const size = category ? PAGE_SIZE : 12;
  const {
    page,
    pages
  } = pageNumber(requestedPage, entries.length, size);
  const shown = entries.slice(page * size, (page + 1) * size);
  const embed = footer(new EmbedBuilder().setColor(settings.accentColor).setTitle(category ? `${category.emoji} ${category.name} • ${entries.length} commands` : 'Prix v3 • Command Center').setDescription(category ? `${category.description}\nSelect a command below for every argument and example. ${code('[... ]')} means optional. Replace placeholders before sending.` : `**${COMMAND_CATALOG.length} commands** across **${COMMAND_CATEGORIES.length} categories**.\nSaved prefix: ${code(settings.prefix)} • Help shortcut: ${code('!help')}\nNew here? Use ${code('/setup')} for setup, beta details and contact options.\nChoose a category, then a command for **How to use**. Search with ${code('!help <name>')} or ${code('/help query:<name>')}.`).addFields(shown.map(item => category ? commandField(item, settings, catalog) : {
    name: `${item.emoji} ${item.name}`,
    value: `${COMMAND_CATALOG.filter(command => command.category === item.id).length} commands • ${item.description}`
  })).setTimestamp(), settings);
  return payload(embed, [menu(category?.id), ...(category && shown.length ? [commandMenu(shown)] : []), navigation(`prix:help:page:${category?.id ?? 'home'}`, page, pages, !!category)]);
}
function normalizeQuery(input, settings) {
  let query = String(input ?? '').trim().slice(0, 100);
  for (const prefix of [settings.prefix, '/', '!']) if (prefix && query.startsWith(prefix)) {
    query = query.slice(prefix.length);
    break;
  }
  return query.trim();
}
function resolveHelp(query, settings) {
  const id = COMMANDS_BY_ID[query.toLowerCase()];
  if (id) return id;
  // Use the actual prefix routes, including saved aliases and shortcuts like rps.
  try {
    const route = resolvePrefix(query, settings);
    if (route?.definition) return route.definition;
  } catch {/* Broad search below. */}
  const named = COMMAND_CATALOG.filter(command => command.name === query.toLowerCase());
  return named.length === 1 ? named[0] : null;
}
function addTextFields(embed, title, lines) {
  let part = '';
  for (const line of lines) {
    if (part && part.length + line.length + 1 > 1000) {
      embed.addFields({
        name: title,
        value: part
      });
      part = '';
      title = 'Arguments (continued)';
    }
    part += (part ? '\n' : '') + line;
  }
  if (part) embed.addFields({
    name: title,
    value: part
  });
}
export async function commandDetails(settings, services, command) {
  const catalog = await services.commercialCache.get();
  const category = COMMAND_CATEGORIES.find(item => item.id === command.category);
  const overrides = effectiveOverrides(settings.commands?.[command.id] ?? {}, policyFor(catalog, settings.plan, command.id));
  const embed = footer(new EmbedBuilder().setColor(settings.accentColor).setTitle(`${category?.emoji ?? '⌘'} /${command.command} ${command.subcommand}`).setDescription(command.summary).addFields({
    name: 'How to use',
    value: code(commandUsage(command))
  }, {
    name: 'Prefix syntax',
    value: code(commandUsage(command, settings.prefix))
  }, {
    name: 'Prefix example',
    value: code(prefixExample(command, settings.prefix)) + '\nReplace placeholders/IDs; select real mentions. Quote multiword text. [Brackets] mark optional options; do not type the brackets.'
  }).setTimestamp(), settings);
  addTextFields(embed, 'Arguments', argumentHelp(command).length ? argumentHelp(command) : ['No arguments needed.']);
  const readiness = commandReadiness(command.id);
  if (readiness.state !== 'beta') embed.addFields({
    name: 'Beta status',
    value: readiness.note
  });
  if (command.category === 'moderation') embed.addFields({
    name: 'Server moderation settings',
    value: 'Optional slash fields can still be required by this server. Include a reason and confirm:true if Prix requests them; role hierarchy checks always apply.'
  });
  embed.addFields({
    name: 'Required permission',
    value: command.permission
  }, {
    name: 'This server',
    value: state(settings, catalog, command)
  }, {
    name: 'Custom aliases',
    value: overrides.aliases?.length ? overrides.aliases.map(alias => code(settings.prefix + alias)).join(', ') : 'None'
  });
  const categoryEntries = COMMAND_CATALOG.filter(item => item.category === command.category);
  const page = Math.floor(categoryEntries.findIndex(item => item.id === command.id) / PAGE_SIZE);
  const back = new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId(`prix:help:page:${command.category}:${page}`).setLabel('Back to category').setStyle(ButtonStyle.Secondary));
  return payload(embed, [menu(command.category), back]);
}
export async function searchPayload(settings, services, input, requestedPage = 0, resultsOnly = false) {
  const query = normalizeQuery(input, settings);
  if (!resultsOnly) {
    const alias = {
      poll: 'polls',
      role: 'roles',
      mod: 'moderation',
      info: 'information',
      ticket: 'tickets'
    }[query.toLowerCase()];
    const category = COMMAND_CATEGORIES.find(item => item.id === (alias ?? query.toLowerCase()) || item.name.toLowerCase() === query.toLowerCase());
    if (category) return home(settings, services, category.id);
    const exact = resolveHelp(query, settings);
    if (exact) return commandDetails(settings, services, exact);
  }
  const results = searchCommands(query, COMMAND_CATALOG.length);
  const {
    page,
    pages
  } = pageNumber(requestedPage, results.length, PAGE_SIZE);
  const shown = results.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);
  const catalog = await services.commercialCache.get();
  const embed = footer(new EmbedBuilder().setColor(settings.accentColor).setTitle(SEARCH_TITLE + query).setDescription(results.length ? `${results.length} results • page ${page + 1} of ${pages}. Select a command for full instructions. [Brackets] mark optional options; replace placeholders.` : 'No command matched. Try a category, command name, or use such as avatar, ticket, or blocked word.').setTimestamp(), settings);
  if (shown.length) embed.addFields(shown.map(command => commandField(command, settings, catalog)));
  return payload(embed, [menu(), ...(shown.length ? [commandMenu(shown)] : []), navigation('prix:help:search', page, pages, true)]);
}
function canEmbed(channel, me) {
  return !me || !channel?.permissionsFor || channel.permissionsFor(me)?.has(PermissionFlagsBits.EmbedLinks);
}
function textFallback(data, channel, me) {
  const text = data.embeds.map(embed => {
    const value = embed.toJSON();
    return [value.title, value.description, ...(value.fields ?? []).map(field => field.name + '\n' + field.value)].filter(Boolean).join('\n\n');
  }).join('\n\n');
  if (text.length <= 1900) return {
    content: text,
    embeds: [],
    components: data.components,
    allowedMentions: mentions
  };
  if (!me || !channel?.permissionsFor || channel.permissionsFor(me)?.has(PermissionFlagsBits.AttachFiles)) return {
    content: `${data.embeds[0].data.title}\nFull usage is in the attached text file. Use the menus to browse or choose one command.`,
    embeds: [],
    components: data.components,
    files: [new AttachmentBuilder(Buffer.from(text), {
      name: 'prix-help.txt'
    })],
    allowedMentions: mentions
  };
  return {
    content: `${data.embeds[0].data.title}\nPrix needs Embed Links or Attach Files to display the complete list here. Try ${code('!help <command name>')} for one command.`,
    embeds: [],
    components: data.components,
    allowedMentions: mentions
  };
}
export const helpCommand = {
  data: new SlashCommandBuilder().setName('help').setDescription('Search and browse every Prix command.').addStringOption(option => option.setName('query').setDescription('Command name, category, or what you want to do').setMaxLength(100).setAutocomplete(true)),
  aliases: ['commands'],
  cooldownMs: 2000,
  prefixEnabled: true,
  async execute({
    interaction,
    settings,
    services
  }) {
    const query = interaction.options.getString('query')?.trim();
    await interaction.reply(query ? await searchPayload(settings, services, query) : await home(settings, services));
  },
  async autocomplete(interaction) {
    const query = interaction.options.getFocused();
    const results = query ? searchCommands(query, 25) : COMMAND_CATALOG.slice(0, 25);
    await interaction.respond(results.map(command => ({
      name: `/${command.command} ${command.subcommand} — ${command.summary}`.slice(0, 100),
      value: command.id
    })));
  },
  async executePrefix({
    message,
    args,
    settings,
    services
  }) {
    let result = args.length ? await searchPayload(settings, services, args.join(' ')) : await home(settings, services);
    if (!canEmbed(message.channel, message.guild?.members.me)) result = textFallback(result, message.channel, message.guild?.members.me);
    delete result.ephemeral;
    await message.reply(result);
  }
};
export async function handleHelpMenu(interaction, settings, services) {
  const categoryPage = interaction.customId.match(/^prix:help:page:([a-z]+):(-?\d+)$/);
  const searchPage = interaction.customId.match(/^prix:help:search:(-?\d+)$/);
  if (![HELP_MENU_ID, HELP_COMMAND_ID].includes(interaction.customId) && !categoryPage && !searchPage) return false;
  await interaction.deferUpdate();
  let result;
  if (interaction.customId === HELP_MENU_ID) result = await home(settings, services, interaction.values[0]);else if (interaction.customId === HELP_COMMAND_ID) {
    const command = COMMANDS_BY_ID[interaction.values[0]];
    result = command ? await commandDetails(settings, services, command) : await home(settings, services);
  } else if (categoryPage) result = await home(settings, services, categoryPage[1], Number(categoryPage[2]));else {
    // The bot-owned title carries the query, so paging survives bot restarts.
    const title = interaction.message?.embeds?.[0]?.title ?? interaction.message?.content?.split('\n')[0];
    const query = title?.startsWith(SEARCH_TITLE) ? title.slice(SEARCH_TITLE.length) : '';
    result = query ? await searchPayload(settings, services, query, Number(searchPage[1]), true) : await home(settings, services);
  }
  if (!canEmbed(interaction.channel, interaction.guild?.members.me)) result = textFallback(result, interaction.channel, interaction.guild?.members.me);else result.content = '';
  delete result.ephemeral;
  await interaction.editReply({
    ...result,
    attachments: []
  });
  return true;
}
