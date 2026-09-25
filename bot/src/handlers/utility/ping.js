/* utility ka ping handler. Interaction se input leta hai aur result/reply deta hai. */
import { SlashCommandBuilder } from "discord.js";
export const pingCommand = {
  data: new SlashCommandBuilder().setName("ping").setDescription("Check Prix response and gateway latency."),
  aliases: ["latency"],
  cooldownMs: 2_000,
  prefixEnabled: true,
  moduleKey: "utility",
  commandId: () => "utility.ping",
  async execute({
    interaction,
    services
  }) {
    const startedAt = performance.now();
    await interaction.reply({
      content: "Checking Prix…",
      ephemeral: true
    });
    const responseMs = Math.round(performance.now() - startedAt);
    await interaction.editReply(`Prix is online • Response ${responseMs}ms • Gateway ${Math.max(0, services.client.ws.ping)}ms`);
  },
  async executePrefix({
    message,
    services
  }) {
    await message.reply(`Prix is online • Gateway ${Math.max(0, services.client.ws.ping)}ms`);
  }
};
