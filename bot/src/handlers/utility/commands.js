/* utility ka commands handler. Interaction se input leta hai aur result/reply deta hai. */
import { baseEmbed, discordTimestamp, userError } from "../../utils/discord.js";
import { buildGroupedCommand } from "../routing/group-builder.js";
import { evaluateArithmetic } from "../../utils/math-expression.js";
const unitsInMetres = {
  mm: 0.001,
  cm: 0.01,
  m: 1,
  km: 1_000,
  in: 0.0254,
  ft: 0.3048,
  mi: 1_609.344
};
const randomInteger = (minimum, maximum) => Math.floor(Math.random() * (maximum - minimum + 1)) + minimum;
function parseDate(value) {
  const plain = value.match(/^(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2})(?::\d{2})?$/);
  const date = new Date(plain ? `${plain[1]}T${plain[2]}:00+05:30` : value);
  if (!Number.isFinite(date.getTime())) throw userError("Date could not be read. Try `2026-09-27 18:30` (India time) or a full ISO timestamp.");
  return date;
}
function parseHex(value) {
  const cleaned = value.trim().replace(/^#/, "");
  if (!/^[0-9a-f]{6}$/i.test(cleaned)) throw userError("Enter a six-digit HEX colour, for example `#ff496f`.");
  return {
    hex: `#${cleaned.toUpperCase()}`,
    number: Number.parseInt(cleaned, 16),
    rgb: [0, 2, 4].map(offset => Number.parseInt(cleaned.slice(offset, offset + 2), 16))
  };
}
export const utilityCommand = {
  data: buildGroupedCommand("utility"),
  moduleKey: "utility",
  cooldownMs: 2_000,
  commandId: interaction => `utility.${interaction.options.getSubcommand()}`,
  async execute({
    interaction,
    settings,
    services
  }) {
    const subcommand = interaction.options.getSubcommand();
    // ping command ka kaam yahan hota hai.
    if (subcommand === "ping") {
      const started = performance.now();
      await interaction.reply({
        content: "Checking Prix…",
        ephemeral: true
      });
      return interaction.editReply(`Prix is online • Response ${Math.round(performance.now() - started)}ms • Gateway ${Math.max(0, services.client.ws.ping)}ms`);
    }
    // choose command ka kaam yahan hota hai.
    if (subcommand === "choose") {
      const choices = interaction.options.getString("choices", true).split(",").map(item => item.trim()).filter(Boolean);
      if (choices.length < 2 || choices.length > 50) throw userError("Give 2-50 comma-separated choices.");
      return interaction.reply({
        content: `I choose: **${choices[randomInteger(0, choices.length - 1)]}**`,
        ephemeral: true
      });
    }
    // roll command ka kaam yahan hota hai.
    if (subcommand === "roll") {
      const sides = interaction.options.getInteger("sides") ?? 6;
      const dice = interaction.options.getInteger("dice") ?? 1;
      const results = Array.from({
        length: dice
      }, () => randomInteger(1, sides));
      return interaction.reply({
        content: `🎲 ${results.join(" + ")} = **${results.reduce((sum, item) => sum + item, 0)}**\n_No wagers or rewards—just a random utility roll._`
      });
    }
    // random command ka kaam yahan hota hai.
    if (subcommand === "random") {
      const minimum = interaction.options.getInteger("minimum", true);
      const maximum = interaction.options.getInteger("maximum", true);
      if (minimum > maximum || maximum - minimum > 10_000_000) throw userError("Minimum must be below maximum and the range must be at most 10,000,000.");
      return interaction.reply({
        content: `Random result: **${randomInteger(minimum, maximum).toLocaleString("en-IN")}**`,
        ephemeral: true
      });
    }
    // timestamp command ka kaam yahan hota hai.
    if (subcommand === "timestamp") {
      const date = parseDate(interaction.options.getString("date", true));
      return interaction.reply({
        embeds: [baseEmbed(settings, "Discord timestamp", `${discordTimestamp(date, "F")} • ${discordTimestamp(date, "R")}\n\`${discordTimestamp(date, "F")}\``)],
        ephemeral: true
      });
    }
    // calculate command ka kaam yahan hota hai.
    if (subcommand === "calculate") {
      try {
        const expression = interaction.options.getString("expression", true);
        const result = evaluateArithmetic(expression);
        return interaction.reply({
          content: `\`${expression}\` = **${Number(result.toPrecision(14)).toLocaleString("en-IN", {
            maximumFractionDigits: 10
          })}**`,
          ephemeral: true
        });
      } catch (error) {
        throw userError(error.message);
      }
    }
    // color command ka kaam yahan hota hai.
    if (subcommand === "color") {
      const colour = parseHex(interaction.options.getString("hex", true));
      return interaction.reply({
        embeds: [baseEmbed(settings, colour.hex, `RGB: **${colour.rgb.join(", ")}**\nDecimal: **${colour.number}**`).setColor(colour.number)],
        ephemeral: true
      });
    }
    if (["reverse", "uppercase", "lowercase"].includes(subcommand)) {
      const input = interaction.options.getString("text", true);
      const output = subcommand === "reverse" ? [...input].reverse().join("") : subcommand === "uppercase" ? input.toLocaleUpperCase() : input.toLocaleLowerCase();
      return interaction.reply({
        content: output.slice(0, 2_000),
        ephemeral: true
      });
    }
    // length command ka kaam yahan hota hai.
    if (subcommand === "length") {
      const input = interaction.options.getString("text", true);
      return interaction.reply({
        content: `Characters: **${[...input].length.toLocaleString("en-IN")}** • UTF-8 bytes: **${Buffer.byteLength(input).toLocaleString("en-IN")}**`,
        ephemeral: true
      });
    }
    // wordcount command ka kaam yahan hota hai.
    if (subcommand === "wordcount") {
      const input = interaction.options.getString("text", true);
      const words = input.trim() ? input.trim().split(/\s+/).length : 0;
      return interaction.reply({
        content: `Words: **${words.toLocaleString("en-IN")}** • Lines: **${input.split(/\r?\n/).length.toLocaleString("en-IN")}** • Characters: **${[...input].length.toLocaleString("en-IN")}**`,
        ephemeral: true
      });
    }
    // percent command ka kaam yahan hota hai.
    if (subcommand === "percent") {
      const percentage = interaction.options.getNumber("percentage", true);
      const value = interaction.options.getNumber("number", true);
      const result = value * percentage / 100;
      if (![percentage, value, result].every(Number.isFinite)) throw userError("Those numbers cannot be calculated.");
      return interaction.reply({
        content: `**${percentage}%** of **${value}** = **${Number(result.toPrecision(14))}**`,
        ephemeral: true
      });
    }
    // convert command ka kaam yahan hota hai.
    if (subcommand === "convert") {
      const value = interaction.options.getNumber("value", true);
      const from = interaction.options.getString("from", true);
      const to = interaction.options.getString("to", true);
      const result = value * unitsInMetres[from] / unitsInMetres[to];
      return interaction.reply({
        content: `**${value.toLocaleString("en-IN")} ${from}** = **${Number(result.toPrecision(12)).toLocaleString("en-IN", {
          maximumFractionDigits: 8
        })} ${to}**`,
        ephemeral: true
      });
    }
    // format-number command ka kaam yahan hota hai.
    if (subcommand === "format-number") {
      const value = interaction.options.getNumber("number", true);
      return interaction.reply({
        content: new Intl.NumberFormat("en-IN", {
          maximumFractionDigits: 10
        }).format(value),
        ephemeral: true
      });
    }
    throw userError("That utility is not available yet.");
  }
};
