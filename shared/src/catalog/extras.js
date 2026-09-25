/* Extra utility, social aur arcade command details; purani removal list bhi yahin hai. */
const s = (name, description, required = true, choices) => ({
  type: 'string',
  name,
  description,
  required,
  ...(choices ? {
    choices
  } : {})
});
const n = (name, description, min, max, required = true) => ({
  type: 'integer',
  name,
  description,
  required,
  min,
  max
});
const member = {
  type: 'user',
  name: 'member',
  description: 'Member (optional, reactions respect opt-out)',
  required: false
};
export const DAY10_GROUPS = {
  social: 'fun',
  arcade: 'games',
  extra: 'utility'
};
export const DAY10_ROWS = {
  social: [['kill', 'A non-graphic anime defeat reaction.', [member]], ['shoot', 'A non-graphic cartoon laser-tag reaction.', [member]], ['8ball', 'A random playful answer; not advice.', [s('question', 'Your question')]], ['ratewaifu', 'Random fan score for a fictional character, not a person.', [s('character', 'Fictional character name')]], ['howsimp', 'Random fan-energy joke, not a personal assessment.', [member]], ['howgay', 'Self-only random rainbow meter; never infers sexuality.', []], ['pickup', 'An original, clean fictional chat icebreaker.', []], ['random-banner', 'Pick a Prix-designed abstract banner.', []], ['random-pfp', 'Pick a Prix-designed abstract avatar.', []], ['facts', 'Read a general-knowledge fact.', []]],
  arcade: [...['connect4', 'quiz', 'word-chain', 'unscramble', 'wordle', 'match-challenge'].map(a => [a, 'Start ' + a + '; controls are under /play.', [s('mode', 'Single or multiplayer', false, ['single', 'multi'])]]), ['coinflip', 'Flip a coin, without bets or points.', []], ['truth-dare', 'A safe truth question or optional harmless dare.', [s('kind', 'Choose a prompt', false, ['truth', 'dare'])]]],
  extra: [['translate', 'Translate text with MyMemory; text goes to that provider.', [s('from', 'Source language code, e.g. en'), s('to', 'Target language code, e.g. hi'), s('text', 'Up to 500 UTF-8 bytes; do not send secrets')]], ['weather', 'Show current weather for a city.', [s('city', 'City name, e.g. Surat')]], ['suggest', 'Submit a server suggestion.', [s('text', 'Your suggestion')]], ['emojilist', 'List this server’s custom emojis.', [n('page', 'Page', 1, 1000, false)]], ['shorten', 'Create a short link using the configured TinyURL provider.', [s('url', 'Public HTTPS URL')]], ['calc', 'Calculate arithmetic safely, without evaluating code.', [s('expression', 'Arithmetic expression')]], ['timer', 'Set a persistent reminder timer in this channel.', [n('minutes', 'Minutes', 1, 10080), s('text', 'Timer label', false)]]]
};
export const DAY10_CATALOG = Object.entries(DAY10_ROWS).flatMap(([g, rows]) => rows.map(([a, summary, options]) => ({
  id: `${DAY10_GROUPS[g]}.${g}-${a}`,
  category: DAY10_GROUPS[g],
  command: g,
  subcommand: a,
  name: a,
  summary,
  usage: `/${g} ${a}${options.map(o => ` ${o.name}:${o.required ? '<' : '['}${o.name}${o.required ? '>' : ']'}`).join('')}`,
  example: `/${g} ${a}`,
  permission: 'Everyone',
  defaultTier: 'FREE',
  tags: [g]
})));
export const DAY10_OPTIONS = Object.fromEntries(Object.entries(DAY10_ROWS).flatMap(([g, rows]) => rows.map(([a,, opts]) => [`${DAY10_GROUPS[g]}.${g}-${a}`, opts])));
export const REMOVED_COMMAND_IDS = new Set(['utility.afk-clear', 'utility.afk-status', 'utility.afk-list', 'utility.afk-autoreturn', 'utility.afk-remove', 'utility.length', 'utility.wordcount', 'utility.uppercase', 'utility.lowercase', 'utility.convert', 'utility.format-number', 'tickets.ticketpanel-list']);
export const keepDay10Command = c => !REMOVED_COMMAND_IDS.has(c.id) && !(c.category === 'games' && c.command === 'games');
