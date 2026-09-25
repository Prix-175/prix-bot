/* role permissions: kai commands me use hone wale chhote common helpers. */
import { PermissionFlagsBits, PermissionsBitField } from "discord.js";
import { userError } from "./discord.js";
export function rolePermissions(input, interaction) {
  if (!input || Array.isArray(input) && !input.length) return 0n;
  const presets = {
    member: ["ViewChannel", "SendMessages", "ReadMessageHistory"],
    moderator: ["ViewChannel", "SendMessages", "ReadMessageHistory", "ManageMessages", "ModerateMembers"]
  };
  const normalized = s => s.replace(/[ _-]/g, "").toLowerCase();
  const entries = Object.entries(PermissionFlagsBits);
  const names = Array.isArray(input) ? input : presets[String(input).toLowerCase()] ?? String(input).split(",").map(s => s.trim());
  let bits = 0n;
  for (const name of names) {
    const found = entries.find(([key]) => normalized(key) === normalized(name));
    if (!found) throw userError(`Unknown permission: ${name}. Use names such as ViewChannel, SendMessages, ManageMessages.`);
    bits |= found[1];
  }
  const me = interaction.guild.members.me;
  const actor = interaction.memberPermissions ?? interaction.member.permissions;
  if (!actor.has(PermissionFlagsBits.ManageRoles)) throw userError("Manage Roles is required to grant role permissions.");
  if (bits & PermissionFlagsBits.Administrator && interaction.user.id !== interaction.guild.ownerId) throw userError("Only the server owner can create an Administrator role.");
  if (!actor.has(new PermissionsBitField(bits)) || !me?.permissions.has(new PermissionsBitField(bits))) throw userError("You and Prix must both have every permission being granted.");
  return bits;
}
