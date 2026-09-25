/* registry: Prix project ka supporting code. */
// Discord ke root groups ko category command files se jodta hai.
// Slash schemas, cooldowns aur command IDs Day12 wale hi hain.
import { CommandRegistry } from "./handlers/routing/command-registry.js";
import { rootHandlers } from "./handlers/groups.js";
import { commandEntries } from "./commands/index.js";
import { userError } from "./utils/discord.js";
const routeKey = (root, subcommand) => `${root}:${subcommand ?? ""}`;
export const commandsByRoute = new Map();
for (const entry of commandEntries) {
  const key = routeKey(entry.root, entry.subcommand);
  if (commandsByRoute.has(key)) throw new Error(`Duplicate command file: ${key}`);
  commandsByRoute.set(key, entry);
}
export function createRegistry() {
  const registry = new CommandRegistry();
  for (const handler of rootHandlers) {
    const root = handler.data.name;
    const hasSubcommands = handler.data.toJSON().options?.some(option => option.type === 1 || option.type === 2);
    registry.register({
      ...handler,
      execute(context) {
        const subcommand = hasSubcommands ? context.interaction.options.getSubcommand() : null;
        const entry = commandsByRoute.get(routeKey(root, subcommand));
        if (!entry) throw userError("Command unavailable.");
        return entry.execute(context);
      },
      ...(handler.executePrefix ? {
        executePrefix(context) {
          return commandsByRoute.get(routeKey(root, null)).executePrefix(context);
        }
      } : {})
    });
  }
  return registry;
}
