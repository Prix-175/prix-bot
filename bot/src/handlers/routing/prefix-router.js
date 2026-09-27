/* Prefix text ko command aur arguments me todta hai, phir Discord jaisa context banata hai. */
import { commandUsage } from "../../../../shared/src/command-help.js";
import { COMMAND_CATALOG, COMMANDS_BY_ID } from "../../../../shared/src/command-catalog.js";
import { COMMAND_OPTIONS } from "../../../../shared/src/command-options.js";
import { userError } from "../../utils/discord.js";
const groups = {
  ...Object.fromEntries(COMMAND_CATALOG.map(c => [c.category, c.category])),
  poll: "polls",
  role: "roles",
  roles: "roles",
  mod: "moderation",
  moderation: "moderation",
  info: "information",
  information: "information",
  ticket: "tickets",
  tickets: "tickets",
  utility: "utility",
  automod: "automod",
  fun: "fun"
};
export function tokenize(input) {
  const tokens = [];
  let value = "",
    quote = null,
    active = false;
  for (let i = 0; i < input.length; i++) {
    const ch = input[i];
    if (quote) {
      if (ch === "\\" && [quote, "\\"].includes(input[i + 1])) value += input[++i];else if (ch === quote) quote = null;else value += ch;
    } else if ((ch === '"' || ch === "'") && (!active || /[:=]$/.test(value))) {
      quote = ch;
      active = true;
    } else if (/\s/.test(ch)) {
      if (active) tokens.push(value);
      value = "";
      active = false;
    } else {
      value += ch;
      active = true;
    }
  }
  if (quote) throw userError('Close the quotation mark. Example: roles create name:"VIP Members"');
  if (active) tokens.push(value);
  return tokens;
}
export function resolvePrefix(input, settings = {}) {
  const tokens = tokenize(input);
  if (!tokens.length) return null;
  const head = tokens[0].toLowerCase(),
    second = tokens[1]?.toLowerCase();
  const shortcuts = {
    chatpack: "moderation.chatpack",
    chatpacker: "moderation.chatpack",
    trivia: 'games.play-trivia',
    xo: 'games.play-xo',
    rps: 'games.play-rps',
    hangman: 'games.play-hangman',
    hunt: 'economy.expedition-hunt',
    sell: 'economy.market-sell',
    mail: 'utility.tools-mail',
    date: 'utility.tools-date',
    day: 'utility.tools-day',
    google: 'utility.tools-google',
    tempban: 'moderation.modtools-tempban',
    reminder: 'reminders.add'
  };
  if (shortcuts[head]) return {
    definition: COMMANDS_BY_ID[shortcuts[head]],
    args: tokens.slice(1)
  };
  if (head === 'channel' && second === 'info') return {
    definition: COMMANDS_BY_ID['information.channel'],
    args: tokens.slice(2)
  };
  if (head === "setup") return {
    commandName: "setup",
    args: tokens.slice(1)
  };
  if (["help", "commands"].includes(head)) return {
    commandName: "help",
    args: tokens.slice(1)
  };
  if (["ping", "latency"].includes(head)) return {
    definition: COMMANDS_BY_ID["utility.ping"],
    args: tokens.slice(1)
  };
  if (["server", "config"].includes(head)) return {
    commandName: "server",
    args: tokens.slice(1)
  };
  if (["create", "delete"].includes(head) && ["role", "roles"].includes(second)) return {
    definition: COMMANDS_BY_ID[`roles.${head}`],
    args: tokens.slice(2)
  };
  const direct = COMMAND_CATALOG.find(c => c.command === head && c.subcommand === second);
  if (direct) return {
    definition: direct,
    args: tokens.slice(2)
  };
  if (groups[head]) {
    const definition = COMMANDS_BY_ID[`${groups[head]}.${second}`];
    if (!definition) throw userError(`Choose a subcommand. Use ${settings.prefix ?? "!"}help ${head} to browse this category with examples.`);
    return {
      definition,
      args: tokens.slice(2)
    };
  }
  if (COMMAND_CATALOG.some(c => c.command === head)) throw userError(`Choose a subcommand. Try ${settings.prefix ?? "!"}help ${head}.`);
  const custom = Object.entries(settings.commands ?? {}).find(([, config]) => config.aliases?.includes(head));
  if (custom && COMMANDS_BY_ID[custom[0]]) return {
    definition: COMMANDS_BY_ID[custom[0]],
    args: tokens.slice(1)
  };
  const matches = COMMAND_CATALOG.filter(c => c.name === head);
  if (matches.length === 1) return {
    definition: matches[0],
    args: tokens.slice(1)
  };
  if (matches.length > 1) throw userError(`Use the category too: ${matches.map(c => `\`${settings.prefix ?? "!"}${c.command} ${c.name}\``).join(" or ")}.`);
  throw userError(`Unknown command \`${head.slice(0, 40)}\`. Try \`${settings.prefix ?? "!"}help\`.`);
}
export function parseArguments(definition, tokens) {
  const schema = COMMAND_OPTIONS[definition.id] ?? [];
  const named = new Map(),
    positional = [];
  for (let token of tokens) {
    const alias = token.match(/^(perm|colour)[:=]/i);
    if (alias) {
      const canonical = alias[1].toLowerCase() === "perm" ? "permissions" : "color";
      if (schema.some(o => o.name === canonical)) token = canonical + token.slice(alias[1].length);
    }
    const match = token.match(/^(?:--)?([a-z][a-z0-9-]*)(?:=|:)(.*)$/i);
    if (match && schema.some(o => o.name === match[1].toLowerCase())) {
      const key = match[1].toLowerCase();
      if (named.has(key)) throw userError(`Option '${key}' was supplied twice.`);
      named.set(key, match[2]);
    } else if (token.startsWith("--")) throw userError(`Unknown option ${token}. Use name:value or quoted positional arguments.`);else positional.push(token);
  }
  const values = {};
  for (let i = 0; i < schema.length; i++) {
    const option = schema[i];
    let value = named.get(option.name);
    if (value === undefined && positional.length) {
      // The final free-text option can consume remaining words. Quote earlier multiword values.
      value = option.type === "string" && schema.slice(i + 1).every(o => named.has(o.name)) ? positional.splice(0).join(" ") : positional.shift();
    }
    if (value === undefined || value === "") {
      if (option.required) throw userError(`Missing **${option.name}**. Usage: \`${commandUsage(definition)}\`. Use !help ${definition.command} ${definition.subcommand} for the prefix example.`);
      continue;
    }
    if (option.type === "integer" || option.type === "number") {
      value = Number(value);
      if (!Number.isFinite(value) || option.type === "integer" && !Number.isSafeInteger(value) || option.min !== undefined && value < option.min || option.max !== undefined && value > option.max) throw userError(`Invalid number for **${option.name}**${option.min !== undefined ? ` (minimum ${option.min})` : ""}${option.max !== undefined ? ` (maximum ${option.max})` : ""}.`);
    } else if (option.type === "boolean") {
      if (!["true", "false", "on", "off", "yes", "no"].includes(value.toLowerCase())) throw userError(`${option.name} must be true or false.`);
      value = ["true", "on", "yes"].includes(value.toLowerCase());
    } else if (option.type === "string") {
      const maxLength = option.maxLength ?? 1500;
      if (value.length > maxLength) throw userError(`${option.name} must be at most ${maxLength} characters in total.`);
      if (option.minLength !== undefined && value.length < option.minLength) throw userError(`${option.name} must have at least ${option.minLength} character(s).`);
    }
    if (option.choices) {
      value = String(value).toLowerCase();
      if (!option.choices.includes(value)) throw userError(`${option.name}: choose ${option.choices.join(", ")}.`);
    }
    values[option.name] = value;
  }
  if (positional.length) throw userError(`Too many arguments. Usage: \`${definition.usage}\`. Put multiword names in double quotes.`);
  return values;
}
export async function prefixInteraction(message, definition, tokens) {
  const values = parseArguments(definition, tokens),
    members = {};
  for (const option of COMMAND_OPTIONS[definition.id] ?? []) {
    if (values[option.name] === undefined || !["user", "role", "channel"].includes(option.type)) continue;
    const input = String(values[option.name]);
    const id = input.match(/^(?:<@!?|<@&|<#)?(\d{17,20})>?$/)?.[1];
    let resolved;
    if (option.type === "user") {
      if (!id) throw userError(`Mention the member or paste their Discord ID for ${option.name}.`);
      const member = await message.guild.members.fetch(id).catch(() => null);
      if (member) {
        members[option.name] = member;
        resolved = member.user;
      }
    } else {
      const collection = option.type === "role" ? message.guild.roles : message.guild.channels;
      if (id) resolved = collection.cache.get(id) ?? (await collection.fetch(id).catch(() => null));else {
        const matches = [...collection.cache.values()].filter(v => v.name?.toLowerCase() === input.replace(/^[@#]/, "").toLowerCase());
        if (matches.length > 1) throw userError(`Several ${option.type}s have that name. Use a mention or ID.`);
        resolved = matches[0];
      }
    }
    if (!resolved) throw userError(`${option.type} not found for ${option.name}. Use a mention or Discord ID.`);
    values[option.name] = resolved;
  }
  const sensitive = ["notes", "productivity", "logging", "analytics"].includes(definition.category)
    || definition.command === "backup" || ["moderation.warnings", "moderation.cases", "moderation.case", "automod.words", "profiles.export"].includes(definition.id);
  if(sensitive) throw userError(`Use /${definition.command} ${definition.subcommand} for a private reply here in Discord. This command does not send DMs.`);
  let sent;
  const clean = payload => {
    const data = typeof payload === "string" ? {
      content: payload
    } : {
      ...payload
    };
    delete data.ephemeral;
    delete data.flags;
    return {
      ...data,
      allowedMentions: {
        parse: [],
        repliedUser: false
      }
    };
  };
  const facade = {
    guildId: message.guildId,
    guild: message.guild,
    channelId: message.channelId,
    channel: message.channel,
    client: message.client,
    user: message.author,
    member: message.member,
    memberPermissions: message.member?.permissions,
    commandName: definition.command,
    createdTimestamp: message.createdTimestamp,
    deferred: false,
    replied: false,
    options: {
      getSubcommand: () => definition.subcommand,
      getMember: name => members[name] ?? null
    },
    async deferReply() {
      facade.deferred = true;
    },
    async reply(payload) {
      if (sent) return facade.editReply(payload);
      try {
        sent = await message.reply(clean(payload));
      } catch (error) {
        throw error;
      }
      facade.replied = true;
      return sent;
    },
    async editReply(payload) {
      return sent ? sent.edit(clean(payload)) : facade.reply(payload);
    }
  };
  for (const name of ["getString", "getInteger", "getNumber", "getBoolean", "getUser", "getRole", "getChannel"]) facade.options[name] = (key, required = false) => {
    if (required && values[key] === undefined) throw userError(`Missing ${key}. Usage: ${definition.usage}`);
    return values[key] ?? null;
  };
  return facade;
}

// Only help has a universal shortcut; other commands keep the saved server prefix.
export function prefixInput(content, prefix) {
  if (/^!(help|commands)(?:\s|$)/i.test(content)) return content.slice(1).trim();
  return content.startsWith(prefix) ? content.slice(prefix.length).trim() : null;
}
