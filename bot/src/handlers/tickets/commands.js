import { setupTicket } from "./setup.js";
import { ticketControls } from "./controls.js";
/* tickets ka commands handler. Interaction se input leta hai aur result/reply deta hai. */
import { withRecords } from "../../services/records.js";
import { AttachmentBuilder, ChannelType, PermissionFlagsBits } from "discord.js";
import { randomUUID } from "node:crypto";
import { baseEmbed, cleanChannelName, discordTimestamp, requireTicketStaff, truncate, userError } from "../../utils/discord.js";
import { buildGroupedCommand } from "../routing/group-builder.js";
async function currentTicket(pool, interaction) {
  const result = await pool.query("SELECT * FROM tickets WHERE guild_id=$1 AND channel_id=$2 LIMIT 1", [interaction.guildId, interaction.channelId]);
  if (!result.rowCount) throw userError("Use this inside a Prix ticket channel.");
  return result.rows[0];
}
function subjectOf(ticket) {
  const answers = Array.isArray(ticket.form_answers) ? ticket.form_answers : [];
  return answers.find(answer => answer?.name === "subject")?.value ?? "No subject";
}
function isStaff(interaction, settings) {
  return interaction.memberPermissions?.has(PermissionFlagsBits.ManageChannels) || settings.tickets.supportRoleIds.some(id => interaction.member?.roles?.cache?.has(id));
}
function requireParticipant(interaction, settings, ticket) {
  if (ticket.opener_id !== interaction.user.id && !isStaff(interaction, settings)) throw userError("Only the ticket opener or ticket staff can do that.");
}
function ticketLine(ticket) {
  return `**${ticket.status}** <#${ticket.channel_id}> • ${truncate(subjectOf(ticket), 80)} • ${discordTimestamp(new Date(ticket.opened_at), "R")}`;
}
export async function openTicket(interaction, settings, services, subjectInput) {
  const guild = interaction.guild;
  const result = await withRecords(services.database.pool, interaction.guildId, "ticket-open:" + interaction.user.id, async pool => {
    const count = await pool.query("SELECT COUNT(*)::int AS count FROM tickets WHERE guild_id=$1 AND opener_id=$2 AND status IN ('OPEN','CLAIMED')", [interaction.guildId, interaction.user.id]);
    if (count.rows[0].count >= settings.tickets.maxOpenPerUser) throw userError(`You already have the maximum of ${settings.tickets.maxOpenPerUser} open ticket(s).`);
    const subject = truncate(subjectInput.trim(), 180);
    if (!subject) throw userError("Ticket subject cannot be empty.");
    const suffix = interaction.user.id.slice(-4);
    const base = cleanChannelName(`ticket-${interaction.user.username}-${suffix}`);
    const overwrites = [{
      id: guild.roles.everyone.id,
      deny: [PermissionFlagsBits.ViewChannel]
    }, {
      id: interaction.user.id,
      allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.AttachFiles]
    }, {
      id: guild.members.me.id,
      allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory, PermissionFlagsBits.ManageChannels, PermissionFlagsBits.EmbedLinks, PermissionFlagsBits.AttachFiles]
    }, ...settings.tickets.supportRoleIds.filter(id => id !== guild.id && guild.roles.cache.has(id)).map(id => ({
      id,
      allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory]
    }))];
    const parent = settings.tickets.categoryId && guild.channels.cache.get(settings.tickets.categoryId)?.type === ChannelType.GuildCategory ? settings.tickets.categoryId : undefined;
    const channel = await guild.channels.create({
      name: base,
      type: ChannelType.GuildText,
      parent,
      topic: `Prix ticket • opener ${interaction.user.id}`,
      permissionOverwrites: overwrites,
      reason: `Ticket opened by ${interaction.user.tag}`
    });
    const id = randomUUID();
    try {
      await pool.query("INSERT INTO tickets (id,guild_id,opener_id,channel_id,status,form_answers) VALUES ($1,$2,$3,$4,'OPEN',$5::jsonb)", [id, interaction.guildId, interaction.user.id, channel.id, JSON.stringify([{
        name: "subject",
        value: subject
      }])]);
    } catch (error) {
      await channel.delete("Ticket database creation failed").catch(() => {});
      throw error;
    }
    return {
      channel,
      id,
      subject
    };
  });
  const {
    channel,
    id,
    subject
  } = result;
  const embed = baseEmbed(settings, settings.tickets.welcomeTitle, `${settings.tickets.welcomeMessage}\n\n**Subject:** ${subject}\n**Opened by:** <@${interaction.user.id}>`);
  if (settings.tickets.bannerUrl) embed.setImage(settings.tickets.bannerUrl);
  const welcome = await channel.send({
    embeds: [embed],
    components: [ticketControls(id)],
    allowedMentions: {
      parse: []
    }
  }).catch(() => console.warn(JSON.stringify({
    event: "ticket_welcome_failed",
    guildId: interaction.guildId,
    ticketId: id
  })));
  if (welcome?.id) await services.database.pool.query('UPDATE tickets SET control_message_id=$2 WHERE id=$1', [id, welcome.id]);
  return channel;
}
export const ticketsCommand = {
  data: buildGroupedCommand("tickets"),
  moduleKey: "tickets",
  cooldownMs: 3_000,
  commandId: interaction => `tickets.${interaction.options.getSubcommand()}`,
  async execute({
    interaction,
    settings,
    services
  }) {
    const subcommand = interaction.options.getSubcommand();
    if (subcommand === "setup") return setupTicket({
      interaction,
      settings,
      services
    });
    const pool = services.database.pool;
    const guild = interaction.guild;
    // open command ka kaam yahan hota hai.
    if (subcommand === "open") {
      await interaction.deferReply({
        ephemeral: true
      });
      const channel = await openTicket(interaction, settings, services, interaction.options.getString("subject", true));
      return interaction.editReply(`Ticket created: ${channel}`);
    }
    if (["claim", "unclaim", "add", "remove", "rename", "priority", "list", "stats", "reopen", "controls"].includes(subcommand)) requireTicketStaff(interaction, settings);
    // list command ka kaam yahan hota hai.
    if (subcommand === "list") {
      const result = await pool.query("SELECT * FROM tickets WHERE guild_id=$1 AND status IN ('OPEN','CLAIMED') ORDER BY opened_at DESC LIMIT 20", [interaction.guildId]);
      return interaction.reply({
        embeds: [baseEmbed(settings, "Open tickets", result.rows.map(ticketLine).join("\n") || "No open tickets.")],
        ephemeral: true
      });
    }
    // my command ka kaam yahan hota hai.
    if (subcommand === "my") {
      const result = await pool.query("SELECT * FROM tickets WHERE guild_id=$1 AND opener_id=$2 ORDER BY opened_at DESC LIMIT 15", [interaction.guildId, interaction.user.id]);
      return interaction.reply({
        embeds: [baseEmbed(settings, "Your recent tickets", result.rows.map(ticketLine).join("\n") || "You have no tickets.")],
        ephemeral: true
      });
    }
    // stats command ka kaam yahan hota hai.
    if (subcommand === "stats") {
      const result = await pool.query("SELECT status,COUNT(*)::int AS count FROM tickets WHERE guild_id=$1 GROUP BY status", [interaction.guildId]);
      const counts = Object.fromEntries(result.rows.map(row => [row.status, row.count]));
      return interaction.reply({
        embeds: [baseEmbed(settings, "Ticket statistics").addFields(...["OPEN", "CLAIMED", "CLOSED", "ARCHIVED"].map(status => ({
          name: status,
          value: String(counts[status] ?? 0),
          inline: true
        })))],
        ephemeral: true
      });
    }
    // staff command ka kaam yahan hota hai.
    if (subcommand === "staff") {
      const roles = settings.tickets.supportRoleIds.map(id => guild.roles.cache.get(id)).filter(Boolean);
      return interaction.reply({
        embeds: [baseEmbed(settings, "Ticket staff roles", roles.length ? roles.map(role => `${role}`).join("\n") : "No support roles are configured; members with Manage Channels are staff.")],
        allowedMentions: {
          roles: []
        },
        ephemeral: true
      });
    }
    const ticket = await currentTicket(pool, interaction);
    if (["close", "info", "subject", "transcript"].includes(subcommand)) requireParticipant(interaction, settings, ticket);
    if (settings.tickets.claimRequired && ["add", "remove", "rename", "priority"].includes(subcommand) && ticket.claimed_by !== interaction.user.id) throw userError("Claim this ticket before using staff actions.");
    if (subcommand === 'controls') {
      const sent = await interaction.channel.send({
        embeds: [baseEmbed(settings, 'Ticket controls', 'Staff can claim this ticket. The opener or staff can close it or download a transcript.')],
        components: [ticketControls(ticket.id)],
        allowedMentions: {
          parse: []
        }
      });
      await pool.query('UPDATE tickets SET control_message_id=$2 WHERE id=$1', [ticket.id, sent.id]);
      return interaction.reply({
        content: 'Ticket controls refreshed.',
        ephemeral: true
      });
    }
    if (subcommand === 'transcript') {
      if (!settings.tickets.transcriptEnabled) throw userError('Transcripts are disabled in this server.');
      if (!interaction.channel.permissionsFor(interaction.guild.members.me)?.has([PermissionFlagsBits.ViewChannel, PermissionFlagsBits.ReadMessageHistory])) throw userError('Prix needs View Channel and Read Message History.');
      await interaction.deferReply({
        ephemeral: true
      });
      let before,
        rows = [];
      for (let page = 0; page < 5; page++) {
        const messages = await interaction.channel.messages.fetch({
          limit: 100,
          ...(before ? {
            before
          } : {})
        });
        const batch = [...messages.values()];
        rows.push(...batch);
        if (batch.length < 100) break;
        before = batch[batch.length - 1].id;
      }
      const text = `Prix ticket transcript — ${interaction.guild.name} / ${interaction.channel.name}\nMost recent ${rows.length} messages (maximum 500). Attachments are links, not archived files.\n\n` + rows.reverse().map(m => `${new Date(m.createdTimestamp).toISOString()} | ${m.author?.tag ?? m.author?.id ?? 'Unknown'}\n${m.content ?? ''}\n${[...(m.attachments?.values() ?? [])].map(a => a.url).join('\n')}`).join('\n\n');
      return interaction.editReply({
        files: [new AttachmentBuilder(Buffer.from(text.slice(0, 2_000_000)), {
          name: 'prix-ticket-transcript.txt'
        })],
        allowedMentions: {
          parse: []
        }
      });
    }
    // close command ka kaam yahan hota hai.
    if (subcommand === "close") {
      if (["CLOSED", "ARCHIVED"].includes(ticket.status)) throw userError("This ticket is already closed.");
      const reason = truncate(interaction.options.getString("reason")?.trim() || "Closed by participant", 300);
      await interaction.channel.permissionOverwrites.edit(ticket.opener_id, {
        SendMessages: false
      }, {
        reason
      });
      await pool.query("UPDATE tickets SET status='CLOSED',closed_at=NOW() WHERE id=$1", [ticket.id]);
      await interaction.channel.setName(cleanChannelName(`closed-${interaction.channel.name.replace(/^(ticket|closed)-/, "")}`)).catch(() => {});
      return interaction.reply({
        embeds: [baseEmbed(settings, "Ticket closed", `**Reason:** ${reason}\nThis channel is preserved for review. Ticket staff can use \`/ticket reopen\`.`)]
      });
    }
    // claim command ka kaam yahan hota hai.
    if (subcommand === "claim") {
      if (["CLOSED", "ARCHIVED"].includes(ticket.status)) throw userError("Reopen this ticket before claiming it.");
      if (ticket.claimed_by && ticket.claimed_by !== interaction.user.id) throw userError(`This ticket is already claimed by <@${ticket.claimed_by}>.`);
      const claimed = await pool.query("UPDATE tickets SET status='CLAIMED',claimed_by=$2 WHERE id=$1 AND status IN ('OPEN','CLAIMED') AND (claimed_by IS NULL OR claimed_by=$2) RETURNING id", [ticket.id, interaction.user.id]);
      if (!claimed.rowCount) throw userError("Ticket changed or another staff member claimed it. Refresh /ticket info.");
      return interaction.reply({
        content: `Ticket claimed by ${interaction.user}.`,
        allowedMentions: {
          users: []
        }
      });
    }
    // unclaim command ka kaam yahan hota hai.
    if (subcommand === "unclaim") {
      if (["CLOSED", "ARCHIVED"].includes(ticket.status)) throw userError("Reopen this ticket before unclaiming it.");
      if (!ticket.claimed_by) throw userError("This ticket is not claimed.");
      const released = await pool.query("UPDATE tickets SET status='OPEN',claimed_by=NULL WHERE id=$1 AND status='CLAIMED' AND claimed_by=$2 RETURNING id", [ticket.id, ticket.claimed_by]);
      if (!released.rowCount) throw userError("Ticket changed. Refresh /ticket info.");
      return interaction.reply({
        content: "Ticket is now unclaimed."
      });
    }
    if (["add", "remove"].includes(subcommand)) {
      const member = interaction.options.getMember("member");
      if (!member) throw userError("Member could not be found.");
      const adding = subcommand === "add";
      if (!adding && (member.id === ticket.opener_id || member.id === guild.members.me.id || member.permissions.has(PermissionFlagsBits.Administrator) || settings.tickets.supportRoleIds.some(id => member.roles.cache.has(id)))) throw userError("The opener, Prix and ticket staff cannot be removed with this command.");
      await interaction.channel.permissionOverwrites.edit(member.id, {
        ViewChannel: adding,
        SendMessages: adding,
        ReadMessageHistory: adding
      }, {
        reason: `${subcommand} by ${interaction.user.tag}`
      });
      return interaction.reply({
        content: `${member} ${adding ? "added to" : "removed from"} this ticket.`,
        allowedMentions: {
          users: []
        },
        ephemeral: true
      });
    }
    // rename command ka kaam yahan hota hai.
    if (subcommand === "rename") {
      const name = cleanChannelName(interaction.options.getString("name", true));
      await interaction.channel.setName(name, `Renamed by ${interaction.user.tag}`);
      return interaction.reply({
        content: `Ticket renamed to **${name}**.`,
        ephemeral: true
      });
    }
    // priority command ka kaam yahan hota hai.
    if (subcommand === "priority") {
      const priority = interaction.options.getString("level", true).toUpperCase();
      await pool.query("UPDATE tickets SET priority=$2 WHERE id=$1", [ticket.id, priority]);
      return interaction.reply({
        content: `Ticket priority set to **${priority}**.`
      });
    }
    // info command ka kaam yahan hota hai.
    if (subcommand === "info") {
      return interaction.reply({
        embeds: [baseEmbed(settings, `Ticket • ${ticket.status}`, `Subject: **${subjectOf(ticket)}**\nOpened by: <@${ticket.opener_id}>\nClaimed by: ${ticket.claimed_by ? `<@${ticket.claimed_by}>` : "Nobody"}\nPriority: **${ticket.priority}**\nOpened: ${discordTimestamp(new Date(ticket.opened_at), "R")}`)],
        ephemeral: true
      });
    }
    // subject command ka kaam yahan hota hai.
    if (subcommand === "subject") {
      if (["CLOSED", "ARCHIVED"].includes(ticket.status)) throw userError("Reopen the ticket before changing its subject.");
      const subject = truncate(interaction.options.getString("text", true).trim(), 180);
      if (!subject) throw userError("Subject cannot be empty.");
      await pool.query("UPDATE tickets SET form_answers=$2::jsonb WHERE id=$1", [ticket.id, JSON.stringify([{
        name: "subject",
        value: subject
      }])]);
      return interaction.reply({
        content: `Subject updated to **${subject}**.`
      });
    }
    // reopen command ka kaam yahan hota hai.
    if (subcommand === "reopen") {
      if (ticket.status !== "CLOSED") throw userError("Only a closed ticket can be reopened.");
      await interaction.channel.permissionOverwrites.edit(ticket.opener_id, {
        ViewChannel: true,
        SendMessages: true,
        ReadMessageHistory: true
      });
      await pool.query("UPDATE tickets SET status='OPEN',claimed_by=NULL,closed_at=NULL WHERE id=$1", [ticket.id]);
      await interaction.channel.setName(cleanChannelName(`ticket-${interaction.channel.name.replace(/^closed-/, "")}`)).catch(() => {});
      return interaction.reply({
        content: "Ticket reopened."
      });
    }
    throw userError("That ticket command is unavailable.");
  }
};
