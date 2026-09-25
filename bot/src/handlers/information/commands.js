/* information ka commands handler. Interaction se input leta hai aur result/reply deta hai. */
import { buildServerEmbed } from "./server.js";
import { ChannelType } from "discord.js";
import { baseEmbed, discordTimestamp, humanDuration, userError } from "../../utils/discord.js";
import { buildGroupedCommand } from "../routing/group-builder.js";
const snowflakeEpoch = 1_420_070_400_000n;
const importantPermissions = ["Administrator", "ManageGuild", "ManageRoles", "ManageChannels", "ModerateMembers", "KickMembers", "BanMembers", "ManageMessages", "MentionEveryone"];
export const informationCommand = {
  data: buildGroupedCommand("information"),
  moduleKey: "information",
  cooldownMs: 2_500,
  commandId: interaction => `information.${interaction.options.getSubcommand()}`,
  async execute({
    interaction,
    settings,
    services
  }) {
    const subcommand = interaction.options.getSubcommand();
    const guild = interaction.guild;
    if (!guild) throw userError("This command only works inside a server.");
    // server command ka kaam yahan hota hai.
    if (subcommand === "server") {
      return interaction.reply({ embeds: [await buildServerEmbed(guild, settings)] });
    }
    if (["user", "avatar", "permissions"].includes(subcommand)) {
      const member = interaction.options.getMember("member") ?? interaction.member;
      if (!member?.user) throw userError("Member could not be found.");
      // avatar command ka kaam yahan hota hai.
      if (subcommand === "avatar") return interaction.reply({
        embeds: [baseEmbed(settings, `${member.user.username}'s avatar`).setImage(member.displayAvatarURL({
          size: 1024
        }))]
      });
      // permissions command ka kaam yahan hota hai.
      if (subcommand === "permissions") {
        const values = importantPermissions.filter(permission => member.permissions.has(permission));
        return interaction.reply({
          embeds: [baseEmbed(settings, `${member.user.username} • Permissions`, values.length ? values.map(value => `✓ ${value.replace(/([A-Z])/g, " $1").trim()}`).join("\n") : "No highlighted staff permissions.")],
          ephemeral: true
        });
      }
      return interaction.reply({
        embeds: [baseEmbed(settings, member.user.tag, `ID: \`${member.id}\``).setThumbnail(member.displayAvatarURL({
          size: 256
        })).addFields({
          name: "Account created",
          value: discordTimestamp(member.user.createdAt, "R"),
          inline: true
        }, {
          name: "Joined server",
          value: member.joinedAt ? discordTimestamp(member.joinedAt, "R") : "Unknown",
          inline: true
        }, {
          name: "Highest role",
          value: member.roles.highest.toString(),
          inline: true
        }, {
          name: "Bot",
          value: member.user.bot ? "Yes" : "No",
          inline: true
        })]
      });
    }
    // role command ka kaam yahan hota hai.
    if (subcommand === "role") {
      const role = interaction.options.getRole("role", true);
      return interaction.reply({
        embeds: [baseEmbed(settings, role.name, `ID: \`${role.id}\``).setColor(role.color || settings.accentColor).addFields({
          name: "Members",
          value: role.members.size.toLocaleString("en-IN"),
          inline: true
        }, {
          name: "Position",
          value: String(role.position),
          inline: true
        }, {
          name: "Mentionable",
          value: role.mentionable ? "Yes" : "No",
          inline: true
        }, {
          name: "Managed",
          value: role.managed ? "Yes" : "No",
          inline: true
        }, {
          name: "Created",
          value: discordTimestamp(role.createdAt, "R"),
          inline: true
        })]
      });
    }
    // channel command ka kaam yahan hota hai.
    if (subcommand === "channel") {
      const channel = interaction.options.getChannel("channel", true);
      const description = "topic" in channel && channel.topic ? channel.topic : "No topic";
      return interaction.reply({
        embeds: [baseEmbed(settings, `#${channel.name ?? "channel"}`, description).addFields({
          name: "ID",
          value: `\`${channel.id}\``,
          inline: true
        }, {
          name: "Type",
          value: ChannelType[channel.type] ?? String(channel.type),
          inline: true
        }, {
          name: "Created",
          value: discordTimestamp(channel.createdAt, "R"),
          inline: true
        })]
      });
    }
    // membercount command ka kaam yahan hota hai.
    if (subcommand === "membercount") return interaction.reply({
      embeds: [baseEmbed(settings, "Member count", `Total members: **${guild.memberCount.toLocaleString("en-IN")}**\nCurrently cached: **${guild.members.cache.size.toLocaleString("en-IN")}**`)]
    });
    // bot command ka kaam yahan hota hai.
    if (subcommand === "bot") return interaction.reply({
      embeds: [baseEmbed(settings, "Prix v3", "Multipurpose Discord platform core").addFields({
        name: "Uptime",
        value: humanDuration(process.uptime() * 1000),
        inline: true
      }, {
        name: "Gateway",
        value: `${Math.max(0, services.client.ws.ping)}ms`,
        inline: true
      }, {
        name: "Servers",
        value: services.client.guilds.cache.size.toLocaleString("en-IN"),
        inline: true
      }, {
        name: "Node",
        value: process.version,
        inline: true
      }, {
        name: "Shard",
        value: String(guild.shardId),
        inline: true
      })]
    });
    // uptime command ka kaam yahan hota hai.
    if (subcommand === "uptime") return interaction.reply({
      content: `Prix has been online for **${humanDuration(process.uptime() * 1000)}**.`,
      ephemeral: true
    });
    // snowflake command ka kaam yahan hota hai.
    if (subcommand === "snowflake") {
      const id = interaction.options.getString("id", true);
      if (!/^\d{17,20}$/.test(id)) throw userError("Enter a valid 17-20 digit Discord ID.");
      const created = new Date(Number((BigInt(id) >> 22n) + snowflakeEpoch));
      return interaction.reply({
        embeds: [baseEmbed(settings, "Discord ID decoded", `ID: \`${id}\`\nCreated: ${discordTimestamp(created, "F")} • ${discordTimestamp(created, "R")}`)],
        ephemeral: true
      });
    }
    // emoji command ka kaam yahan hota hai.
    if (subcommand === "emoji") {
      const value = interaction.options.getString("emoji", true);
      const custom = value.match(/^<(?<animated>a?):(?<name>[\w~]+):(?<id>\d{17,20})>$/);
      if (custom?.groups) {
        const extension = custom.groups.animated ? "gif" : "png";
        return interaction.reply({
          embeds: [baseEmbed(settings, `:${custom.groups.name}:`, `ID: \`${custom.groups.id}\``).setImage(`https://cdn.discordapp.com/emojis/${custom.groups.id}.${extension}?size=256`)]
        });
      }
      const points = [...value].map(character => `U+${character.codePointAt(0).toString(16).toUpperCase().padStart(4, "0")}`).join(" ");
      return interaction.reply({
        embeds: [baseEmbed(settings, "Unicode emoji", `${value}\n\`${points}\``)],
        ephemeral: true
      });
    }
    // boosts command ka kaam yahan hota hai.
    if (subcommand === "boosts") return interaction.reply({
      embeds: [baseEmbed(settings, "Server boosts", `Level: **${guild.premiumTier}**\nBoosts: **${guild.premiumSubscriptionCount ?? 0}**\nBoosters cached: **${guild.roles.premiumSubscriberRole?.members.size ?? 0}**`)]
    });
    // features command ka kaam yahan hota hai.
    if (subcommand === "features") return interaction.reply({
      embeds: [baseEmbed(settings, "Server features", guild.features.length ? guild.features.map(item => `• ${item.replaceAll("_", " ")}`).join("\n").slice(0, 4_000) : "No special server features reported.")],
      ephemeral: true
    });
    // roles command ka kaam yahan hota hai.
    if (subcommand === "roles") {
      const roles = [...guild.roles.cache.values()].filter(role => role.id !== guild.id).sort((a, b) => b.position - a.position);
      return interaction.reply({
        embeds: [baseEmbed(settings, `Roles • ${roles.length}`, roles.slice(0, 30).map(role => `${role} • ${role.members.size.toLocaleString("en-IN")} members`).join("\n") || "No roles")],
        ephemeral: true
      });
    }
    // channels command ka kaam yahan hota hai.
    if (subcommand === "channels") {
      const counts = new Map();
      for (const item of guild.channels.cache.values()) counts.set(ChannelType[item.type] ?? String(item.type), (counts.get(ChannelType[item.type] ?? String(item.type)) ?? 0) + 1);
      return interaction.reply({
        embeds: [baseEmbed(settings, `Channels • ${guild.channels.cache.size}`, [...counts].sort((a, b) => b[1] - a[1]).map(([type, count]) => `**${type}:** ${count}`).join("\n"))],
        ephemeral: true
      });
    }
    throw userError("That information command is unavailable.");
  }
};
