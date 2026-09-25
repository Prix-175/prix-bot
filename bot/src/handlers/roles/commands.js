/* roles ka commands handler. Interaction se input leta hai aur result/reply deta hai. */
import { rolePermissions } from "../../utils/role-permissions.js";
import { PermissionFlagsBits } from "discord.js";
import { baseEmbed, discordTimestamp, ensureManageableRole, ensureMemberAction, truncate, userError } from "../../utils/discord.js";
import { buildGroupedCommand } from "../routing/group-builder.js";
function requireRoleManager(interaction, settings) {
  const delegated = settings.roles.managerRoleIds.some(id => interaction.member?.roles?.cache?.has(id));
  if (!interaction.memberPermissions?.has(PermissionFlagsBits.ManageRoles) && !delegated) throw userError("You need Manage Roles or a configured Prix role-manager role.");
}
function parseColor(value) {
  if (!value) return null;
  const cleaned = value.trim().replace(/^#/, "");
  if (!/^[0-9a-f]{6}$/i.test(cleaned)) throw userError("Use a six-digit HEX colour such as `#ff496f`.");
  return Number.parseInt(cleaned, 16);
}
export const rolesCommand = {
  data: buildGroupedCommand("roles"),
  moduleKey: "roles",
  cooldownMs: 2_500,
  commandId: interaction => `roles.${interaction.options.getSubcommand()}`,
  async execute({
    interaction,
    settings
  }) {
    const subcommand = interaction.options.getSubcommand();
    const guild = interaction.guild;
    const mutating = ["permissions", "add", "remove", "toggle", "create", "delete", "rename", "color", "hoist", "mentionable", "copy"];
    if (mutating.includes(subcommand)) requireRoleManager(interaction, settings);
    if (["add", "remove", "toggle"].includes(subcommand)) {
      const member = interaction.options.getMember("member");
      const role = interaction.options.getRole("role", true);
      if (!member?.roles?.cache) throw userError("Member could not be found.");
      ensureMemberAction(interaction, member, {
        allowSelf: true
      });
      ensureManageableRole(interaction, role);
      if (settings.roles.preventManagedRoleChanges && role.managed) throw userError("Integration-managed roles are protected.");
      const hasRole = member.roles.cache.has(role.id);
      let action = subcommand;
      // toggle command ka kaam yahan hota hai.
      if (subcommand === "toggle") action = hasRole ? "remove" : "add";
      if (action === "add" && !hasRole) await member.roles.add(role, `Prix role action by ${interaction.user.tag}`);
      if (action === "remove" && hasRole) await member.roles.remove(role, `Prix role action by ${interaction.user.tag}`);
      return interaction.reply({
        content: `${role} ${action === "add" ? "added to" : "removed from"} ${member}.`,
        allowedMentions: {
          users: [],
          roles: []
        },
        ephemeral: true
      });
    }
    if (["info", "members"].includes(subcommand)) {
      const role = interaction.options.getRole("role", true);
      // members command ka kaam yahan hota hai.
      if (subcommand === "members") {
        const sample = [...role.members.values()].slice(0, 30).map(member => `${member}`).join(", ");
        return interaction.reply({
          embeds: [baseEmbed(settings, `${role.name} • ${role.members.size.toLocaleString("en-IN")} member(s)`, sample || "No cached members have this role.").setColor(role.color || settings.accentColor)],
          ephemeral: true
        });
      }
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
          name: "Colour",
          value: role.hexColor,
          inline: true
        }, {
          name: "Hoisted",
          value: role.hoist ? "Yes" : "No",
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
        })],
        ephemeral: true
      });
    }
    // list command ka kaam yahan hota hai.
    if (subcommand === "list") {
      const roles = [...guild.roles.cache.values()].filter(role => role.id !== guild.id).sort((a, b) => b.position - a.position);
      return interaction.reply({
        embeds: [baseEmbed(settings, `Server roles • ${roles.length}`, roles.slice(0, 35).map(role => `${role} • pos ${role.position} • ${role.members.size} members`).join("\n") || "No roles.")],
        allowedMentions: {
          roles: []
        },
        ephemeral: true
      });
    }
    // permissions command ka kaam yahan hota hai.
    if (subcommand === "permissions") {
      const role = interaction.options.getRole("role", true);
      ensureManageableRole(interaction, role);
      const requested = interaction.options.getString("permissions", true).trim();
      const action = interaction.options.getString("action") || "set";
      if (!['add', 'remove', 'set'].includes(action)) throw userError("Action must be add, remove or set.");
      const bits = requested.toLowerCase() === 'none' ? 0n : rolePermissions(requested, interaction);
      const current = BigInt(role.permissions.bitfield.toString());
      const next = action === 'add' ? current | bits : action === 'remove' ? current & ~bits : bits;
      if (next & PermissionFlagsBits.Administrator && interaction.user.id !== guild.ownerId) throw userError("Only the server owner can grant Administrator.");
      await role.setPermissions(next, `Permissions ${action} by ${interaction.user.tag}`);
      return interaction.reply({
        content: `${role} permissions updated (${action}).`,
        allowedMentions: {
          roles: []
        },
        ephemeral: true
      });
    }
    // create command ka kaam yahan hota hai.
    if (subcommand === "create") {
      const name = truncate(interaction.options.getString("name", true).trim(), 100);
      const color = parseColor(interaction.options.getString("color"));
      if (!name) throw userError("Role name cannot be empty.");
      const granted = rolePermissions(interaction.options.getString("permissions") || settings.commandOverrides?.defaultPermissions, interaction);
      const role = await guild.roles.create({
        name,
        permissions: granted,
        colors: color === null ? undefined : {
          primaryColor: color
        },
        reason: `Created by ${interaction.user.tag}`
      });
      return interaction.reply({
        content: `Created ${role}.`,
        allowedMentions: {
          roles: []
        },
        ephemeral: true
      });
    }
    if (["delete", "rename", "color", "hoist", "mentionable", "copy"].includes(subcommand)) {
      const role = interaction.options.getRole("role", true);
      ensureManageableRole(interaction, role);
      // delete command ka kaam yahan hota hai.
      if (subcommand === "delete") {
        const name = role.name;
        await role.delete(`Deleted by ${interaction.user.tag}`);
        return interaction.reply({
          content: `Deleted role **${truncate(name, 100)}**.`,
          ephemeral: true
        });
      }
      // rename command ka kaam yahan hota hai.
      if (subcommand === "rename") {
        const name = truncate(interaction.options.getString("name", true).trim(), 100);
        if (!name) throw userError("Role name cannot be empty.");
        await role.setName(name, `Renamed by ${interaction.user.tag}`);
        return interaction.reply({
          content: `Role renamed to **${name}**.`,
          ephemeral: true
        });
      }
      // color command ka kaam yahan hota hai.
      if (subcommand === "color") {
        const color = parseColor(interaction.options.getString("hex", true));
        await role.setColors({
          primaryColor: color
        }, `Colour changed by ${interaction.user.tag}`);
        return interaction.reply({
          content: `${role} colour updated.`,
          allowedMentions: {
            roles: []
          },
          ephemeral: true
        });
      }
      // hoist command ka kaam yahan hota hai.
      if (subcommand === "hoist") {
        const enabled = interaction.options.getBoolean("enabled", true);
        await role.setHoist(enabled, `Hoist changed by ${interaction.user.tag}`);
        return interaction.reply({
          content: `${role} separate display is now **${enabled ? "on" : "off"}**.`,
          allowedMentions: {
            roles: []
          },
          ephemeral: true
        });
      }
      // mentionable command ka kaam yahan hota hai.
      if (subcommand === "mentionable") {
        const enabled = interaction.options.getBoolean("enabled", true);
        await role.setMentionable(enabled, `Mentionable changed by ${interaction.user.tag}`);
        return interaction.reply({
          content: `${role} mentionability is now **${enabled ? "on" : "off"}**.`,
          allowedMentions: {
            roles: []
          },
          ephemeral: true
        });
      }
      const name = truncate(interaction.options.getString("name")?.trim() || `${role.name} copy`, 100);
      const created = await guild.roles.create({
        name,
        permissions: 0n,
        colors: {
          primaryColor: role.colors.primaryColor,
          secondaryColor: role.colors.secondaryColor,
          tertiaryColor: role.colors.tertiaryColor
        },
        hoist: role.hoist,
        mentionable: role.mentionable,
        reason: `Safe visual copy by ${interaction.user.tag}`
      });
      return interaction.reply({
        content: `Created ${created} with visual settings only. **Permissions were intentionally not copied.**`,
        allowedMentions: {
          roles: []
        },
        ephemeral: true
      });
    }
    // compare command ka kaam yahan hota hai.
    if (subcommand === "compare") {
      const first = interaction.options.getRole("first", true);
      const second = interaction.options.getRole("second", true);
      const difference = first.comparePositionTo(second);
      const relation = difference === 0 ? "at the same hierarchy position as" : difference > 0 ? "above" : "below";
      return interaction.reply({
        content: `${first} is **${relation}** ${second} (${Math.abs(difference)} position difference).`,
        allowedMentions: {
          roles: []
        },
        ephemeral: true
      });
    }
    // highest command ka kaam yahan hota hai.
    if (subcommand === "highest") {
      const member = interaction.options.getMember("member") ?? interaction.member;
      if (!member?.roles) throw userError("Member could not be found.");
      return interaction.reply({
        content: `${member}'s highest role is ${member.roles.highest} at position **${member.roles.highest.position}**.`,
        allowedMentions: {
          users: [],
          roles: []
        },
        ephemeral: true
      });
    }
    throw userError("That role command is unavailable.");
  }
};
