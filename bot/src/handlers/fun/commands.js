/* fun ka commands handler. Interaction se input leta hai aur result/reply deta hai. */
import { createHash } from "node:crypto";
import { baseEmbed, userError, truncate } from "../../utils/discord.js";
import { buildGroupedCommand } from "../routing/group-builder.js";
import { evaluateArithmetic } from "../../utils/math-expression.js";
const pick = items => items[Math.floor(Math.random() * items.length)];
function shuffle(items) {
  const output = [...items];
  for (let index = output.length - 1; index > 0; index -= 1) {
    const next = Math.floor(Math.random() * (index + 1));
    [output[index], output[next]] = [output[next], output[index]];
  }
  return output;
}
function list(value, minimum = 2, maximum = 50) {
  const items = value.split(",").map(item => item.trim()).filter(Boolean);
  if (items.length < minimum || items.length > maximum) throw userError(`Give ${minimum}-${maximum} comma-separated items.`);
  return items;
}
const eightBall = ["Yes—looks promising.", "Probably.", "Signs point to yes.", "Ask again after more testing.", "Too early to tell.", "Probably not.", "I would not count on it.", "No—but a better plan may work."];
const trivia = [["Which planet is known as the Red Planet?", "Mars"], ["What is the largest ocean on Earth?", "Pacific Ocean"], ["How many bits are in one byte?", "8"], ["What does HTTP stand for?", "Hypertext Transfer Protocol"], ["Which gas do plants mainly absorb from the atmosphere?", "Carbon dioxide"], ["What is the capital of Japan?", "Tokyo"], ["Which data structure follows FIFO order?", "Queue"], ["What is the square root of 144?", "12"]];
const scrambleWords = ["discord", "server", "module", "command", "dashboard", "latency", "database", "ticket", "utility", "moderation"];
const facts = ["A Discord snowflake stores its creation time inside the ID.", "An octopus has three hearts.", "The first computer mouse prototype was made from wood.", "A day on Venus is longer than its year.", "PostgreSQL was first released under that name in 1996.", "Honeybees communicate locations using a waggle dance."];
const jokes = ["Why did the developer go broke? They used up all their cache.", "There are 10 kinds of people: those who understand binary and those who do not.", "Why was the computer cold? It left its Windows open.", "A SQL query walks into two tables and asks: may I join you?"];
const choices = ["Would you rather explore the deep ocean or outer space?", "Would you rather master every language or every musical instrument?", "Would you rather have a pause button or a rewind button for ordinary days?", "Would you rather build a game or direct a movie?", "Would you rather always know the weather or always find a charging point?"];
export const funCommand = {
  data: buildGroupedCommand("fun"),
  moduleKey: "fun",
  cooldownMs: 2_000,
  commandId: interaction => `fun.${interaction.options.getSubcommand()}`,
  async execute({
    interaction,
    settings
  }) {
    const subcommand = interaction.options.getSubcommand();
    // coin command ka kaam yahan hota hai.
    if (subcommand === "coin") return interaction.reply({
      content: `🪙 **${pick(["Heads", "Tails"])}**\n_No wagers or rewards—just a random flip._`
    });
    // dice command ka kaam yahan hota hai.
    if (subcommand === "dice") {
      const sides = interaction.options.getInteger("sides") ?? 6;
      return interaction.reply({
        content: `🎲 **${Math.floor(Math.random() * sides) + 1}** (d${sides})\n_No wagers or rewards._`
      });
    }
    // rps command ka kaam yahan hota hai.
    if (subcommand === "rps") {
      const player = interaction.options.getString("choice", true);
      const bot = pick(["rock", "paper", "scissors"]);
      const wins = {
        rock: "scissors",
        paper: "rock",
        scissors: "paper"
      };
      const result = player === bot ? "Draw." : wins[player] === bot ? "You win this round!" : "Prix wins this round!";
      return interaction.reply({
        content: `You: **${player}** • Prix: **${bot}**\n${result}`
      });
    }
    // shuffle command ka kaam yahan hota hai.
    if (subcommand === "shuffle") return interaction.reply({
      content: `🔀 ${shuffle(list(interaction.options.getString("items", true))).map((item, index) => `**${index + 1}.** ${item}`).join("\n")}`
    });
    // magic8 command ka kaam yahan hota hai.
    if (subcommand === "magic8") return interaction.reply({
      embeds: [baseEmbed(settings, "Magic 8", `**Q:** ${interaction.options.getString("question", true)}\n**A:** ${pick(eightBall)}`)]
    });
    // math command ka kaam yahan hota hai.
    if (subcommand === "math") {
      const difficulty = interaction.options.getString("difficulty") ?? "easy";
      const cap = {
        easy: 12,
        medium: 50,
        hard: 200
      }[difficulty];
      const operators = difficulty === "easy" ? ["+", "-"] : ["+", "-", "*"];
      const a = Math.floor(Math.random() * cap) + 1;
      const b = Math.floor(Math.random() * cap) + 1;
      const operator = pick(operators);
      const expression = `${a} ${operator} ${b}`;
      return interaction.reply({
        embeds: [baseEmbed(settings, `${difficulty[0].toUpperCase()}${difficulty.slice(1)} math challenge`, `Solve: **${expression}**\nAnswer: ||${evaluateArithmetic(expression)}||`)]
      });
    }
    // trivia command ka kaam yahan hota hai.
    if (subcommand === "trivia") {
      const [question, answer] = pick(trivia);
      return interaction.reply({
        embeds: [baseEmbed(settings, "Quick trivia", `${question}\n\nAnswer: ||${answer}||`)]
      });
    }
    // scramble command ka kaam yahan hota hai.
    if (subcommand === "scramble") {
      const word = pick(scrambleWords);
      return interaction.reply({
        embeds: [baseEmbed(settings, "Unscramble", `**${shuffle([...word]).join("").toUpperCase()}**\nAnswer: ||${word}||`)]
      });
    }
    // number command ka kaam yahan hota hai.
    if (subcommand === "number") {
      const guess = interaction.options.getInteger("guess", true);
      const answer = Math.floor(Math.random() * 10) + 1;
      return interaction.reply({
        content: guess === answer ? `🎯 Correct—the number was **${answer}**!` : `The number was **${answer}**; your guess was **${guess}**.`
      });
    }
    // rate command ka kaam yahan hota hai.
    if (subcommand === "rate") {
      const thing = interaction.options.getString("thing", true).trim();
      if (/<@!?\d+>|\b(person|people|member|user|girl|boy|woman|man|body|face|looks?|appearance|pretty|beautiful|handsome|cute|ugly|hot)\b/i.test(thing)) throw userError("`rate` is only for objects and ideas—not people, bodies, or appearance.");
      const digest = createHash("sha256").update(thing.toLocaleLowerCase("en-IN")).digest();
      const score = digest[0] % 11;
      return interaction.reply({
        content: `For **${thing.slice(0, 100)}**: **${score}/10** — a playful deterministic score, not a serious review.`
      });
    }
    // fact command ka kaam yahan hota hai.
    if (subcommand === "fact") return interaction.reply({
      embeds: [baseEmbed(settings, "Quick fact", pick(facts))]
    });
    // joke command ka kaam yahan hota hai.
    if (subcommand === "joke") return interaction.reply({
      embeds: [baseEmbed(settings, "Tech joke", pick(jokes))]
    });
    // would-you-rather command ka kaam yahan hota hai.
    if (subcommand === "would-you-rather") return interaction.reply({
      embeds: [baseEmbed(settings, "Would you rather…", pick(choices))]
    });
    // odd-even command ka kaam yahan hota hai.
    if (subcommand === "odd-even") {
      const choice = interaction.options.getString("choice", true);
      const number = interaction.options.getInteger("number", true);
      const prix = Math.floor(Math.random() * 10) + 1;
      const total = number + prix;
      const result = total % 2 ? "odd" : "even";
      return interaction.reply({
        content: `You chose **${number}**, Prix chose **${prix}** → total **${total} (${result})**. Your no-stakes prediction **${choice === result ? "matched" : "did not match"}**.`
      });
    }
    // teams command ka kaam yahan hota hai.
    if (subcommand === "teams") {
      const members = shuffle(list(interaction.options.getString("members", true), 2, 100));
      const count = interaction.options.getInteger("teams", true);
      if (count > members.length) throw userError("Team count cannot exceed the number of names.");
      const teams = Array.from({
        length: count
      }, () => []);
      members.forEach((member, index) => teams[index % count].push(member));
      return interaction.reply({
        embeds: [baseEmbed(settings, "Random teams").addFields(...teams.map((team, index) => ({
          name: `Team ${index + 1}`,
          value: truncate(team.join("\n"), 1024),
          inline: true
        })))]
      });
    }
    throw userError("That fun command is unavailable.");
  }
};
