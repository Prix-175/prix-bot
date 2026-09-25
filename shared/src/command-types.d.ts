// Shared command metadata shape. Help, Plan Maker and the bot use these same fields.
export interface CommandDefinition {
  id: string;
  category: string;
  command: string;
  subcommand: string;
  name: string;
  summary: string;
  usage: string;
  example: string;
  permission: string;
  defaultTier: string;
  tags: string[];
}
export interface CommandOption {
  type: 'string' | 'integer' | 'number' | 'boolean' | 'user' | 'role' | 'channel';
  name: string;
  description: string;
  required: boolean;
  choices?: (string | number)[];
  min?: number;
  max?: number;
  minLength?: number;
  maxLength?: number;
}
