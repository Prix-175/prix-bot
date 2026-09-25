/* Server ki basic details ka embed. Prefix aur slash dono yahi output use karte hain. */
import { EmbedBuilder, SlashCommandBuilder } from "discord.js";
import { userError } from "../../utils/discord.js";

export const serverCommand = {
  data: new SlashCommandBuilder().setName("server").setDescription("Show server name, logo, banner, channels, roles and members."),
  aliases: ["config"],
  cooldownMs: 5_000,
  prefixEnabled: true,
  moduleKey: "information",
  commandId: () => "information.server",
  async execute({ interaction, settings }) {
    await interaction.reply({ embeds: [await buildServerEmbed(interaction.guild, settings)], ephemeral: true });
  },
  async executePrefix({ message, settings }) {
    await message.reply({ embeds: [await buildServerEmbed(message.guild, settings)] });
  }
};

export async function buildServerEmbed(guild, settings) {
  if (!guild) throw userError("This command only works inside a server.");
  // Discord gateway cache me banner missing ho sakta hai. REST refresh fail ho to cached details use karo.
  const details = typeof guild.fetch === "function" ? await guild.fetch().catch(() => guild) : guild;
  const icon = details.iconURL({ size: 256 });
  const banner = details.bannerURL({ size: 1024 });
  const embed = new EmbedBuilder().setColor(settings.accentColor).setTitle(details.name).addFields(
    { name: "Channels", value: String(guild.channels.cache.size), inline: true },
    { name: "Total roles", value: String(guild.roles.cache.size), inline: true },
    { name: "Total members", value: String(details.memberCount ?? guild.memberCount), inline: true }
  );
  // Roles count me Discord ka @everyone role bhi included hai.
  if (icon) embed.setThumbnail(icon);
  if (banner) embed.setImage(banner);
  return embed;
}
