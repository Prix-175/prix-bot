/* management ka beta notice handler. Interaction se input leta hai aur result/reply deta hai. */
import { ActionRowBuilder, ButtonBuilder, ButtonStyle, EmbedBuilder, SlashCommandBuilder, PermissionFlagsBits } from 'discord.js';
import { publicRuntime } from '../../../../shared/src/public-contact.js';
import { userError } from '../../utils/discord.js';
const mentions = {
  parse: [],
  repliedUser: false
};
const id = (action, userId) => `prix:beta:${action}:${userId}`;
export function betaSetupPayload({
  userId,
  prefix = '!',
  source = process.env
}) {
  const config = publicRuntime(source);
  const embed = new EmbedBuilder().setColor('#9B83F5').setTitle(config.beta.enabled ? 'Prix beta setup' : 'Prix setup').setDescription(config.beta.enabled ? 'This bot is in its beta version. Glitches or errors may occur. If you encounter a problem, please contact us.\n\nChoose a contact option or press Ignore to continue setup.' : 'Set your prefix and updates channel in the Prix dashboard.').addFields({
    name: 'Get started',
    value: `Open the dashboard to finish setup. Use ${prefix.replaceAll('`', '')}help or /help to explore commands.`
  }).setFooter({
    text: config.beta.enabled ? `Prix ${config.beta.version} • Beta` : 'Prix'
  });
  const row = new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId(id('ignore', userId)).setLabel(config.beta.enabled ? 'Ignore' : 'Continue').setStyle(ButtonStyle.Secondary), new ButtonBuilder().setCustomId(id('contact', userId)).setLabel('Contact us').setStyle(ButtonStyle.Primary));
  if (config.websiteUrl) row.addComponents(new ButtonBuilder().setStyle(ButtonStyle.Link).setLabel('Open dashboard').setURL(`${config.websiteUrl}/servers`));
  return {
    embeds: [embed],
    components: [row],
    allowedMentions: mentions,
    ephemeral: true
  };
}
export const setupCommand = {
  data: new SlashCommandBuilder().setName('setup').setDescription('Set up Prix and view beta/contact information.').setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
  prefixEnabled: true,
  cooldownMs: 5000,
  async execute({
    interaction,
    settings
  }) {
    if (!interaction.memberPermissions?.has(PermissionFlagsBits.ManageGuild)) throw userError('You need Manage Server to set up Prix.');
    await interaction.reply(betaSetupPayload({
      userId: interaction.user.id,
      prefix: settings.prefix
    }));
  }
};
export async function handleBetaButton(interaction, source = process.env) {
  const match = interaction.customId?.match(/^prix:beta:(ignore|contact|back):(\d{17,20})$/);
  if (!match) return false;
  if (interaction.user.id !== match[2]) {
    await interaction.reply({
      content: 'Open your own /setup menu to continue.',
      ephemeral: true,
      allowedMentions: mentions
    });
    return true;
  }
  const config = publicRuntime(source);
  if (match[1] === 'back') {
    const payload = betaSetupPayload({
      userId: interaction.user.id,
      source
    });
    delete payload.ephemeral;
    await interaction.update(payload);
    return true;
  }
  if (match[1] === 'ignore') {
    const row = new ActionRowBuilder();
    if (config.websiteUrl) row.addComponents(new ButtonBuilder().setStyle(ButtonStyle.Link).setLabel('Continue setup').setURL(`${config.websiteUrl}/servers`));
    await interaction.update({
      content: config.websiteUrl ? 'Beta notice dismissed. Continue in the dashboard to choose a server, prefix and updates channel.' : 'Beta notice dismissed. Ask the server administrator for the dashboard link, or use /help to explore Prix.',
      embeds: [],
      components: row.components.length ? [row] : [],
      allowedMentions: mentions
    });
    return true;
  }
  // Discord link buttons cannot launch mailto. Show email in the embed and link
  // to the website contact page for the email action; never silently drop email.
  const row = new ActionRowBuilder().addComponents(new ButtonBuilder().setCustomId(id('back', interaction.user.id)).setLabel('Back').setStyle(ButtonStyle.Secondary));
  for (const contact of config.contacts.filter(c => c.id !== 'email')) row.addComponents(new ButtonBuilder().setStyle(ButtonStyle.Link).setLabel(contact.label).setURL(contact.href));
  if (config.websiteUrl) row.addComponents(new ButtonBuilder().setStyle(ButtonStyle.Link).setLabel('Email / contact form').setURL(`${config.websiteUrl}/contact?kind=report`));
  const email = config.contacts.find(c => c.id === 'email');
  const description = [email ? `**Email:** ${email.detail}` : '', config.contacts.some(c => c.id === 'discord') ? 'Discord opens a support profile; DMs depend on its privacy settings.' : '', !config.contacts.length && !config.websiteUrl ? 'The operator has not published contact details yet. Please ask your server administrator.' : 'Choose an option below. Share the command, expected result and error ID. Never send passwords or tokens.'].filter(Boolean).join('\n\n');
  await interaction.update({
    content: '',
    embeds: [new EmbedBuilder().setColor('#71CDEF').setTitle('Contact Prix').setDescription(description)],
    components: [row],
    allowedMentions: mentions
  });
  return true;
}
