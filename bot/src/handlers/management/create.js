/* management ka create handler. Interaction se input leta hai aur result/reply deta hai. */
import { SlashCommandBuilder } from "discord.js";
import { rolesCommand } from "../roles/commands.js";

// Compatibility alias; entitlement, cooldown and dashboard settings use roles.create.
export const createCommand = {
  data: new SlashCommandBuilder().setName("create").setDescription("Create server resources.").setDMPermission(false).addSubcommand(s => s.setName("role").setDescription("Create a role with optional permissions.").addStringOption(o => o.setName("name").setDescription("New role name").setRequired(true).setMaxLength(100)).addStringOption(o => o.setName("color").setDescription("Six-digit HEX colour").setMaxLength(7)).addStringOption(o => o.setName("permissions").setDescription("Comma-separated permission names or member/moderator preset").setMaxLength(1000))),
  moduleKey: "roles",
  cooldownMs: rolesCommand.cooldownMs,
  commandId: () => "roles.create",
  execute(context) {
    const interaction = new Proxy(context.interaction, {
      get(target, key) {
        if (key === "options") return new Proxy(target.options, {
          get(options, prop) {
            if (prop === "getSubcommand") return () => "create";
            const value = Reflect.get(options, prop, options);
            return typeof value === "function" ? value.bind(options) : value;
          }
        });
        const value = Reflect.get(target, key, target);
        return typeof value === "function" ? value.bind(target) : value;
      }
    });
    return rolesCommand.execute({
      ...context,
      interaction
    });
  }
};
