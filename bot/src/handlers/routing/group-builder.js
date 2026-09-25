/* Shared command list aur options se Discord slash group banata hai. */
import { SlashCommandBuilder } from "discord.js";
import { COMMAND_CATALOG, COMMAND_CATEGORIES } from "../../../../shared/src/command-catalog.js";
import { COMMAND_OPTIONS as OPTIONS } from "../../../../shared/src/command-options.js";
function configure(optionBuilder, definition) {
  optionBuilder.setName(definition.name).setDescription(definition.description).setRequired(definition.required);
  if (definition.type === "string") {
    optionBuilder.setMaxLength(definition.maxLength ?? 1500);
    if (definition.minLength !== undefined) optionBuilder.setMinLength(definition.minLength);
  }
  if (definition.min !== undefined) optionBuilder.setMinValue(definition.min);
  if (definition.max !== undefined) optionBuilder.setMaxValue(definition.max);
  if (definition.choices) optionBuilder.addChoices(...definition.choices.map(value => ({
    name: value,
    value
  })));
  return optionBuilder;
}
function attach(subcommand, definition) {
  const callback = builder => configure(builder, definition);
  if (definition.type === "string") return subcommand.addStringOption(callback);
  if (definition.type === "integer") return subcommand.addIntegerOption(callback);
  if (definition.type === "number") return subcommand.addNumberOption(callback);
  if (definition.type === "user") return subcommand.addUserOption(callback);
  if (definition.type === "role") return subcommand.addRoleOption(callback);
  if (definition.type === "channel") return subcommand.addChannelOption(callback);
  if (definition.type === "boolean") return subcommand.addBooleanOption(callback);
  throw new Error(`Unknown option type: ${definition.type}`);
}
export function buildGroupedCommand(categoryId, groupName) {
  const category = COMMAND_CATEGORIES.find(item => item.id === categoryId);
  const defaultGroup = categoryId === "information" ? "info" : categoryId === "tickets" ? "ticket" : categoryId;
  const commands = COMMAND_CATALOG.filter(item => item.category === categoryId && item.command === (groupName ?? defaultGroup));
  if (!category || !commands.length) throw new Error(`Unknown command category: ${categoryId}`);
  const commandName = commands[0].command;
  const builder = new SlashCommandBuilder().setName(commandName).setDescription(category.description).setDMPermission(false);
  for (const command of commands) {
    builder.addSubcommand(subcommand => {
      subcommand.setName(command.subcommand).setDescription(command.summary.slice(0, 100));
      for (const definition of OPTIONS[command.id] ?? []) attach(subcommand, definition);
      return subcommand;
    });
  }
  return builder;
}
export function selectedCommandId(interaction, categoryId) {
  return `${categoryId}.${interaction.options.getSubcommand()}`;
}
