/* embeds ka buttons handler. Interaction se input leta hai aur result/reply deta hai. */
import { ModalBuilder, TextInputBuilder, TextInputStyle, ActionRowBuilder } from "discord.js";
import { randomUUID } from "node:crypto";
import { executeCommand } from "../routing/command-execution.js";
export async function handleTemplateAction(interaction, services) {
  if (!interaction.customId?.startsWith("prix:template:")) return false;
  const action = interaction.customId.split(":")[2];
  if (action === "ticket" && interaction.isButton()) {
    const subject = new TextInputBuilder().setCustomId("subject").setLabel("How can we help?").setStyle(TextInputStyle.Short).setMaxLength(100).setRequired(true);
    await interaction.showModal(new ModalBuilder().setCustomId("prix:template:ticket-submit").setTitle("Open support ticket").addComponents(new ActionRowBuilder().addComponents(subject)));
    return true;
  }
  if (action !== "help" && action !== "ticket-submit") return false;
  await interaction.deferReply({
    ephemeral: true
  });
  const settings = await services.settingsCache.get(interaction.guildId);
  const options = {
    getSubcommand: () => "open",
    getString: name => action === "ticket-submit" && name === "subject" ? interaction.fields.getTextInputValue("subject") : null,
    getMember: () => null,
    getUser: () => null,
    getChannel: () => null,
    getRole: () => null,
    getInteger: () => null,
    getBoolean: () => null
  };
  const facade = new Proxy(interaction, {
    get(target, key) {
      if (key === "options") return options;
      const value = Reflect.get(target, key, target);
      return typeof value === "function" ? value.bind(target) : value;
    }
  });
  await executeCommand({
    command: services.registry.get(action === "help" ? "help" : "ticket"),
    interaction: facade,
    settings,
    services,
    requestId: randomUUID()
  });
  return true;
}
