/* Slash/prefix usage aur argument examples banata hai. */
import { COMMAND_OPTIONS } from './command-options.js';

// Help reads the same option definitions as slash registration and prefix parsing.
export function commandUsage(command, prefix = '/') {
  return `${prefix}${command.command} ${command.subcommand}` + (COMMAND_OPTIONS[command.id] ?? []).map(option => option.required ? ` ${option.name}:<${option.name}>` : ` [${option.name}:<${option.name}>]`).join('');
}
function sample(option, command) {
  if (option.choices?.length) return option.choices[0];
  if (option.type === 'boolean') return 'true';
  if (['integer', 'number'].includes(option.type)) return String(Math.min(option.max ?? Infinity, Math.max(option.min ?? 0, 5)));
  if (option.type === 'user') return '<@member-ID>';
  if (option.type === 'role') return '<@&role-ID>';
  if (option.type === 'channel') return '<#channel-ID>';
  const examples = {
    options: 'Yes,No',
    choices: 'one,two',
    expression: '25 * 4 + 10',
    question: 'Start an event?',
    title: 'Community event',
    text: 'Your text here',
    name: command.category === 'roles' ? 'VIP Members' : 'example',
    'new-name': 'new-example',
    reason: 'Server rule violation',
    permissions: 'ManageMessages',
    color: '#7955ef',
    hex: '#7955ef',
    city: 'Surat',
    from: 'en',
    to: 'hi',
    timezone: 'Asia/Kolkata',
    date: '2026-09-27 18:30',
    url: 'https://example.com',
    word: 'example',
    query: 'welcome',
    subject: 'Need help',
    email: 'you@example.com'
  };
  if(option.name==='id' && ['market','modtools'].includes(command.command))return '#1';
  if(option.name==='id' && ['notes','reminders','polls','suggestions','tags','embeds','productivity','knowledge','events','roles','tickets'].includes(command.category))return '#1';
  const value = option.name === 'id' || option.name.endsWith('-id') ? '<ID>' : examples[option.name] ?? `<${option.name}>`;
  return /\s/.test(value) ? JSON.stringify(value) : value;
}
export function prefixExample(command, prefix) {
  // Include reason/confirmation in moderation examples; server settings may require them.
  return `${prefix}${command.command} ${command.subcommand}` + (COMMAND_OPTIONS[command.id] ?? []).filter(option => option.required || command.category === 'moderation' && ['reason', 'confirm'].includes(option.name)).map(option => ` ${option.name}:${sample(option, command)}`).join('');
}
export function argumentHelp(command) {
  return (COMMAND_OPTIONS[command.id] ?? []).map(option => {
    const range = [option.min === undefined ? '' : `min ${option.min}`, option.max === undefined ? '' : `max ${option.max}`].filter(Boolean).join(', ');
    return `**${option.name}** — ${option.required ? 'required' : 'optional'} • ${option.type}. ${option.description}` + (option.choices ? ` Choices: ${option.choices.join(', ')}.` : '') + (range ? ` (${range})` : '');
  });
}
