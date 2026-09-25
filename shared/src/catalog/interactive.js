/* Play, market, expedition, reactions, tools aur shield ki command details. */
const s = (name, description, required = true, choices) => ({
  type: 'string',
  name,
  description,
  required,
  ...(choices ? {
    choices
  } : {})
});
const n = (name, description, min = 1, max = 10000, required = true) => ({
  type: 'integer',
  name,
  description,
  min,
  max,
  required
});
const u = {
  type: 'user',
  name: 'member',
  description: 'Server member',
  required: true
};
const id = s('id', 'Entry ID');
const item = s('item', 'Item ID');
const amount = n('amount', 'Virtual points', 1, 1000000);
const quantity = n('quantity', 'Quantity', 1, 100, false);
const text = s('text', 'Your text');
const page = n('page', 'Page', 1, 1000, false);
const confirm = s('confirm', 'Confirmation token from preview');
export const DAY9_GROUPS = {
  tools: 'utility',
  react: 'fun',
  play: 'games',
  market: 'economy',
  expedition: 'economy',
  modtools: 'moderation',
  shield: 'automod'
};
export const DAY9_ROWS = {
  tools: [['date', 'Show today’s date in the server timezone.', []], ['day', 'Show today’s weekday.', []], ['calendar', 'Show a month calendar.', [n('year', 'Year', 1970, 2100), n('month', 'Month', 1, 12)]], ['countdown', 'Count down to an ISO date with timezone.', [s('date', 'ISO date including timezone')]], ['timezone', 'Show the current time in an IANA timezone.', [s('zone', 'For example Asia/Kolkata')]], ['timezones', 'List supported timezone names.', [s('search', 'Filter timezones', false), page]], ['google', 'Create a Google search link; does not scrape results.', [s('query', 'Search terms')]], ['mail', 'Open your email app with a draft; does not send email.', [s('to', 'Recipient email'), s('subject', 'Subject'), s('body', 'Message', false)]], ['nickname', 'Change your own server nickname.', [s('name', 'New nickname, up to 32 characters')]], ['nickname-reset', 'Reset your own server nickname.', []]],
  react: [...['hug', 'kiss', 'lick', 'cry', 'smile', 'happy', 'hit', 'slap', 'pat', 'wave', 'highfive', 'dance', 'blush', 'smug', 'poke', 'cuddle', 'wink', 'cheer'].map(a => [a, 'Send a SFW anime ' + a + ' reaction.', [{
    ...u,
    required: false
  }]]), ['roast', 'An opt-in, lighthearted tech roast.', [{
    ...u,
    required: false
  }]], ['meme', 'Create an original chat meme.', []], ['jokes', 'Get an original family-friendly joke.', []], ['dark-joke', 'Dry tech humour without graphic or hateful content.', []], ['optout', 'Block targeted reactions towards you.', []], ['optin', 'Allow targeted reactions towards you.', []]],
  play: [...['trivia', 'word', 'number', 'xo', 'rps', 'flag', 'fast-word', 'fast-sentence', 'hangman', 'first-type', 'first-tap'].map(a => [a, 'Start ' + a + '; solo or a joinable multiplayer round.', [s('mode', 'Game mode', false, ['single', 'multi'])]]), ['join', 'Join this channel’s multiplayer round.', []], ['answer', 'Submit an answer to this channel’s round.', [text]], ['letter', 'Guess a letter in the word game.', [s('letter', 'One letter')]], ['move', 'Place X or O in a square.', [n('square', 'Square 1 to 9', 1, 9)]], ['choose', 'Submit a rock-paper-scissors move privately.', [s('choice', 'Your move', true, ['rock', 'paper', 'scissors'])]], ['tap', 'Tap for the first-tap game.', []], ['status', 'Show the active round without revealing answers.', []], ['stop', 'End a round you created.', []], ['hint', 'Reveal a hint; hinted rounds do not score.', []], ['stats', 'Show your arcade score.', []], ['leaderboard', 'Show this server’s arcade leaderboard.', []], ['rules', 'Explain game controls, fairness and limits.', []]],
  market: [['browse', 'Browse the fixed-price collectible shop.', [page]], ['search', 'Search item names and descriptions.', [s('query', 'Search terms')]], ['item', 'Inspect one collectible or material.', [item]], ['buy', 'Buy a fixed-price item with earned virtual points.', [item, quantity]], ['sell', 'Sell owned items at the stated fixed buyback price.', [item, quantity]], ['offer', 'Escrow owned items in a marketplace listing.', [item, n('price', 'Unit price in points', 1, 100000), quantity]], ['listings', 'Browse open player listings.', [page]], ['buy-listing', 'Buy an escrowed listing atomically.', [id]], ['cancel-listing', 'Cancel your listing and return escrowed items.', [id]], ['my-listings', 'View your listings and their states.', [page]], ['history', 'View your market transaction history in this channel.', []], ['gift', 'Give an owned item to another human member.', [item, u, quantity]], ['transfer', 'Transfer earned virtual points to a human member.', [u, amount]], ['inventory', 'View your item quantities in this channel.', []], ['balance', 'Show your earned virtual-point balance.', []], ['recipes', 'List fixed crafting recipes.', []], ['craft', 'Craft an item using the displayed materials.', [item]], ['salvage', 'Break a crafted item into part of its ingredients.', [item]], ['favorite', 'Toggle an item in your wishlist.', [item]], ['favorites', 'View your wishlist and ownership.', []]],
  expedition: [...['hunt', 'forage', 'fish', 'mine'].map(a => [a, 'Collect free ' + a + ' rewards, with persistent cooldowns.', []]), ['map', 'List expedition destinations and their resources.', []], ['travel', 'Choose an expedition destination.', [s('location', 'Destination', true, ['forest', 'coast', 'cavern'])]], ['location', 'Show your current expedition destination.', []], ['cooldowns', 'Show persistent gathering cooldowns.', []], ['catches', 'Show collected creature counts.', []], ['bestiary', 'List discoverable creatures and progress.', []], ['quest', 'Show your daily gathering quest.', []], ['claim', 'Claim your completed daily quest once.', []]],
  modtools: [['tempban', 'Ban temporarily with durable scheduled release.', [u, n('minutes', 'Duration in minutes', 1, 43200), s('reason', 'Moderation reason')], 'Ban Members'], ['tempbans', 'List active temporary bans.', [page], 'Ban Members'], ['cancel-tempban', 'Cancel auto-release; the existing ban stays in place.', [id], 'Ban Members'], ['channel-nuke-preview', 'Preview permanent message loss from recreating a text channel.', [], 'Manage Channels'], ['channel-nuke', 'Recreate this text channel after a short-lived preview token.', [confirm], 'Manage Channels'], ['server-lockdown', 'Owner-only emergency lock of public text channels; no deletion.', [s('action', 'Lock or restore snapshot', true, ['preview', 'lock', 'restore']), s('confirm', 'Preview token', false)], 'Server Owner']],
  shield: [['spam-enable', 'Enable per-member message burst detection.', [], 'Manage Server'], ['spam-disable', 'Disable message burst detection.', [], 'Manage Server'], ['spam-limit', 'Set messages allowed per rolling window.', [n('messages', 'Messages allowed', 3, 30)], 'Manage Server'], ['spam-window', 'Set burst-detection window.', [n('seconds', 'Window seconds', 2, 30)], 'Manage Server'], ['spam-status', 'Inspect spam and repeated-message settings.', [], 'Manage Server'], ['duplicates-enable', 'Remove repeated messages inside the spam window.', [], 'Manage Server'], ['duplicates-disable', 'Disable repeated-message detection.', [], 'Manage Server'], ['test', 'Check text against words and links without deleting anything.', [text], 'Manage Server']]
};
export const DAY9_CATALOG = Object.entries(DAY9_ROWS).flatMap(([group, rows]) => rows.map(([subcommand, summary, options, permission = 'Everyone']) => ({
  id: `${DAY9_GROUPS[group]}.${group}-${subcommand}`,
  category: DAY9_GROUPS[group],
  command: group,
  subcommand,
  name: subcommand,
  summary,
  usage: `/${group} ${subcommand}${options.map(o => ` ${o.name}:${o.required ? '<' : '['}${o.name}${o.required ? '>' : ']'}`).join('')}`,
  example: `/${group} ${subcommand}`,
  permission,
  defaultTier: 'FREE',
  tags: [group]
})));
export const DAY9_OPTIONS = Object.fromEntries(Object.entries(DAY9_ROWS).flatMap(([g, rows]) => rows.map(([a,, opts]) => [`${DAY9_GROUPS[g]}.${g}-${a}`, opts])));
