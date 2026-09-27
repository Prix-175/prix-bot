import {startServerSecurity} from "./services/server-security.js";
import {handleTicketControl} from "./handlers/tickets/controls.js";
import {BoundedQueue} from "../../shared/src/runtime/bounded-queue.js";
import {startHeartbeat} from "../../shared/src/runtime/heartbeat.js";
/* Bot ka main start point. Discord login aur message/button events yahan judte hain. */
import { createChatPacks } from "./services/chat-packs.js";
import { handleBetaButton } from "./handlers/management/beta-notice.js";
import { handleGameButton } from "./handlers/games/buttons.js";
import { startDay9Runtime } from "./services/workers/games-and-moderation.js";
import { startDay7Runtime } from "./services/workers/afk-and-records.js";
import { handleDay7Panel } from "./handlers/shared/panels.js";
import { effectiveOverrides, policyFor } from "../../shared/src/command-policy.js";
import { handleTemplateAction } from "./handlers/embeds/buttons.js";
import { startCommunityWorkers } from "./services/workers/community.js";
import { Client, Events, GatewayIntentBits, MessageFlags } from "discord.js";
import { randomUUID } from "node:crypto";
import { CooldownManager } from "../../shared/src/cooldowns.js";
import { inspectMessage } from "./handlers/automod/message-filter.js";
import { CommercialCatalogCache } from "./services/catalog-cache.js";
import { handleHelpMenu } from "./handlers/information/help.js";
import { loadConfig } from "./config/environment.js";
import { createDatabase } from "./services/database.js";
import { startHealthServer } from "./services/health.js";
import { safeReply } from "./handlers/routing/interaction-context.js";
import { resolvePrefix, prefixInteraction, prefixInput } from "./handlers/routing/prefix-router.js";
import { executeCommand, commandErrorMessage } from "./handlers/routing/command-execution.js";
import { MetricsBuffer } from "./services/metrics.js";
import { createRegistry } from "./registry.js";
import { GuildSettingsCache } from "./services/settings-cache.js";
const config = loadConfig();
const intents = [GatewayIntentBits.Guilds, GatewayIntentBits.GuildModeration];
if (config.ENABLE_MESSAGE_FEATURES || config.ENABLE_PREFIX_COMMANDS) intents.push(GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent);
if (config.ENABLE_MEMBER_EVENTS) intents.push(GatewayIntentBits.GuildMembers);
const client = new Client({
  intents,
  allowedMentions: {
    parse: [],
    repliedUser: false
  }
});
const database = createDatabase(config.DATABASE_URL);
const settingsCache = new GuildSettingsCache({
  pool: database.pool,
  ttlMs: config.SETTINGS_CACHE_TTL_MS
});
const commercialCache = new CommercialCatalogCache({
  pool: database.pool,
  ttlMs: config.SETTINGS_CACHE_TTL_MS
});
const registry = createRegistry();
const commandQueue = new BoundedQueue({concurrency:config.COMMAND_CONCURRENCY,maxPending:config.COMMAND_QUEUE_LIMIT,maxWaitMs:config.COMMAND_QUEUE_WAIT_MS});
const heartbeat = startHeartbeat(database.pool,"bot",()=>({discord:client.isReady(),latencyMs:Math.max(0,client.ws.ping),queue:commandQueue.snapshot()}));
const cooldowns = new CooldownManager();
const metrics = new MetricsBuffer(database.pool);
const services = {
  config,
  client,
  database,
  settingsCache,
  commercialCache,
  registry,
  cooldowns,
  metrics
};
services.chatPacks = createChatPacks(services);
let healthServer;
let communityWorkers;
let stopping = false;
client.once(Events.ClientReady, async readyClient => {
  await Promise.all([settingsCache.start(config.REDIS_URL), commercialCache.start(config.REDIS_URL)]);
  metrics.start();
  communityWorkers = startCommunityWorkers(services);
  services.day7 = startDay7Runtime(services);
  services.day9 = startDay9Runtime(services);
  services.security = startServerSecurity(services);
  healthServer = startHealthServer({
    port: config.HEALTH_PORT,
    client,
    pool: database.pool
  });
  console.log(JSON.stringify({
    level: "info",
    event: "bot_ready",
    user: readyClient.user.tag,
    guilds: readyClient.guilds.cache.size,
    topLevelCommands: registry.list().length
  }));
});
client.on(Events.InteractionCreate, async interaction => {
  if (!interaction.guildId) return;
  if (interaction.isAutocomplete()) {
    const command = registry.get(interaction.commandName);
    try {
      if (command?.autocomplete) await command.autocomplete(interaction);else await interaction.respond([]);
    } catch (error) {
      console.warn(JSON.stringify({
        level: "warn",
        event: "autocomplete_failed",
        command: interaction.commandName,
        message: error.message
      }));
      await interaction.respond([]).catch(() => {});
    }
    return;
  }
  if (interaction.isStringSelectMenu()) {
    try {
      const settings = await settingsCache.get(interaction.guildId);
      await handleHelpMenu(interaction, settings, services);
    } catch {
      await safeReply(interaction, {
        content: "That menu expired or could not be refreshed.",
        ephemeral: true
      }).catch(() => {});
    }
    return;
  }
  if (interaction.isButton() || interaction.isModalSubmit()) {
    try {
      if (interaction.isButton() && await services.chatPacks.handleButton(interaction)) return;
      if (await handleBetaButton(interaction)) return;else if (interaction.customId.startsWith("prix:help:")) await handleHelpMenu(interaction, await settingsCache.get(interaction.guildId), services);else if (await handleTicketControl(interaction,services)) return;else if (!(await handleGameButton(interaction, services)) && !(await handleDay7Panel(interaction, services))) await handleTemplateAction(interaction, services);
    } catch (error) {
      await safeReply(interaction, {
        content: commandErrorMessage(error, randomUUID()),
        ephemeral: true
      }).catch(() => {});
    }
    return;
  }
  if (!interaction.isChatInputCommand()) return;
  const requestId = randomUUID();
  const command = registry.get(interaction.commandName);
  if (!command) return safeReply(interaction, {
    content: `Unknown command. Error ID: ${requestId}`,
    ephemeral: true
  });
  const startedAt = performance.now();
  let ok = false;
  let metricName = interaction.commandName;
  try {
    // Acknowledge before database/API work to avoid Discord's 3-second deadline.
    await interaction.deferReply(["fun", "economy", "games"].includes(command.moduleKey) && !(interaction.commandName === "play" && interaction.options.getSubcommand() === "choose") ? {} : {
      flags: MessageFlags.Ephemeral
    });
    const settings = await settingsCache.get(interaction.guildId);
    const commandId = command.commandId?.(interaction);
    metricName = commandId ?? interaction.commandName;
    await commandQueue.run(interaction.guildId, () => executeCommand({
      command,
      interaction,
      settings,
      services,
      requestId
    }));
    ok = true;
  } catch (error) {
    if (error?.code === "USER_ERROR") await safeReply(interaction, {
      content: error.message,
      ephemeral: true
    }).catch(() => {});else {
      console.error(JSON.stringify({
        level: "error",
        event: "interaction_failed",
        requestId,
        command: metricName,
        guildId: interaction.guildId,
        message: error.message
      }));
      await safeReply(interaction, {
        content: commandErrorMessage(error, requestId),
        ephemeral: true
      }).catch(() => {});
    }
  } finally {
    metrics.record({
      guildId: interaction.guildId,
      commandName: metricName,
      ok,
      latencyMs: performance.now() - startedAt
    });
  }
});
client.on(Events.MessageCreate, async message => {
  if (message.author.bot || !message.guildId) return;
  let isCommand = /^!(help|commands)(?:\s|$)/i.test(message.content);
  try {
    const settings = await settingsCache.get(message.guildId);
    if (config.ENABLE_MESSAGE_FEATURES && settings.modules.automod && (await inspectMessage(message, settings))) return;
    if (config.ENABLE_MESSAGE_FEATURES && (await services.day9?.inspect(message, settings))) return;
    const input = prefixInput(message.content, settings.prefix);
    if (input === null && config.ENABLE_MESSAGE_FEATURES) await services.day9?.onMessage(message, settings);
    await services.day7?.onMessage(message, settings, input).catch(error => console.warn(JSON.stringify({
      event: "afk_message_failed",
      message: error.message
    })));
    await communityWorkers?.award(message, settings);
    if (!config.ENABLE_PREFIX_COMMANDS || input === null) return;
    isCommand = true;
    const catalog = await commercialCache.get();
    settings.commands = Object.fromEntries(Object.entries(settings.commands ?? {}).map(([id, value]) => [id, effectiveOverrides(value, policyFor(catalog, settings.plan, id))]));
    let route;
    try {
      route = resolvePrefix(input, settings);
    } catch (error) {
      route = await services.day7?.customRoute(input, message.guildId);
      if (!route) throw error;
    }
    if (!route) return;
    const command = registry.get(route.definition?.command ?? route.commandName);
    const startedAt = performance.now();
    let ok = false;
    try {
      if (route.commandName === "help") {
        const limit = cooldowns.consume(`${message.guildId}:${message.author.id}:help`, 2000);
        if (!limit.allowed) return message.reply("Please wait a moment before opening help again.");
        await command.executePrefix({
          message,
          args: route.args,
          settings,
          services
        });
      } else {
        const definition = route.definition ?? {
          id: route.commandName === "setup" ? "setup" : "information.server",
          command: route.commandName ?? "server",
          subcommand: route.commandName ?? "server",
          usage: "/" + (route.commandName ?? "server")
        };
        const interaction = await prefixInteraction(message, definition, route.args);
        await commandQueue.run(interaction.guildId, () => executeCommand({
          command,
          interaction,
          settings,
          services,
          requestId: randomUUID()
        }));
      }
      ok = true;
    } finally {
      metrics.record({
        guildId: message.guildId,
        commandName: route.definition?.id ?? command.data.name,
        ok,
        latencyMs: performance.now() - startedAt
      });
    }
  } catch (error) {
    const requestId = randomUUID();
    console.error(JSON.stringify({
      level: "error",
      event: "message_handler_failed",
      requestId,
      guildId: message.guildId,
      message: error.message
    }));
    if (isCommand) await message.reply({
      content: commandErrorMessage(error, requestId),
      allowedMentions: {
        parse: [],
        repliedUser: false
      }
    }).catch(() => {});
  }
});
async function shutdown(signal, exitCode = 0) {
  if (stopping) return;
  stopping = true;
  console.log(JSON.stringify({
    level: "info",
    event: "shutdown_started",
    signal
  }));
  commandQueue.close();
  const forcedExit = setTimeout(() => process.exit(1), 10_000).unref();
  await heartbeat.close();
  await Promise.allSettled([services.chatPacks.close(), communityWorkers?.close(), services.day7?.close(), services.day9?.close(), services.security?.close()]);
  await Promise.allSettled([client.destroy(), settingsCache.close(), commercialCache.close(), metrics.close(), healthServer?.close(), database.close()]);
  clearTimeout(forcedExit);
  process.exit(exitCode);
}
process.once("SIGINT", () => void shutdown("SIGINT"));
process.once("SIGTERM", () => void shutdown("SIGTERM"));
process.on("unhandledRejection", error => console.error(JSON.stringify({
  level: "error",
  event: "unhandled_rejection",
  message: error instanceof Error ? error.message : String(error)
})));
process.on("uncaughtException", error => {
  console.error(JSON.stringify({
    level: "fatal",
    event: "uncaught_exception",
    message: error.message
  }));
  void shutdown("uncaughtException", 1);
});
await client.login(config.BOT_TOKEN);
