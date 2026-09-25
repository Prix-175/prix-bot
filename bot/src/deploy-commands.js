/* Discord par slash commands ki list register karta hai. */
import { REST, Routes } from "discord.js";
import { loadConfig } from "./config/environment.js";
import { createRegistry } from "./registry.js";
const config = loadConfig();
const registry = createRegistry();
const rest = new REST({
  version: "10"
}).setToken(config.BOT_TOKEN);
const route = config.TEST_GUILD_ID ? Routes.applicationGuildCommands(config.CLIENT_ID, config.TEST_GUILD_ID) : Routes.applicationCommands(config.CLIENT_ID);
await rest.put(route, {
  body: registry.json()
});
console.log(`Deployed ${registry.list().length} slash commands ${config.TEST_GUILD_ID ? "to test guild" : "globally"}.`);
