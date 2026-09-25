// Day22 adds simple ticket entry points and owner-controlled server protection.
const o = (type, name, description, required = true, extra = {}) => ({
  type,
  name,
  description,
  required,
  ...extra
});
const b = o('boolean', 'enabled', 'Enable this protection');
const n = (name, description, min, max) => o('integer', name, description, false, {
  min,
  max
});
const ch = o('channel', 'channel', 'Server text channel');
const member = o('user', 'member', 'Trusted server member');
export const DAY22_ROWS = {
  'tickets.setup': ['ticket', 'setup', 'Post or refresh the Create ticket panel.', 'Manage Server', [{
    ...ch,
    required: false
  }, o('role', 'support-role', 'Role that can assist tickets', false), o('channel', 'category', 'Category for new ticket channels', false)]],
  'tickets.transcript': ['ticket', 'transcript', 'Download up to 500 recent ticket messages.', 'Everyone', []],
  'tickets.controls': ['ticket', 'controls', 'Post ticket controls in the current ticket.', 'Ticket staff', []],
  'automod.emojis': ['automod', 'emojis', 'Set maximum emoji per message; zero disables this filter.', 'Manage Server', [o('integer', 'maximum', 'Maximum custom or Unicode emoji', true, {
    min: 0,
    max: 100
  })]],
  'automod.security-status': ['security', 'status', 'Show protection configuration and required permissions.', 'Manage Server', []],
  'automod.security-anti-raid': ['security', 'anti-raid', 'Detect join bursts; optionally timeout new accounts.', 'Server Owner', [b, n('joins', 'Join threshold', 3, 50), n('seconds', 'Detection window', 5, 120), o('string', 'action', 'Response', false, {
    choices: ['alert', 'timeout']
  }), n('account-hours', 'Account age below which timeout applies', 1, 168)]],
  'automod.security-anti-nuke': ['security', 'anti-nuke', 'Detect destructive audit actions by an executor.', 'Server Owner', [b, n('actions', 'Action threshold', 2, 20), n('seconds', 'Detection window', 5, 120), o('string', 'action', 'Response', false, {
    choices: ['alert', 'strip-roles']
  })]],
  'automod.security-trusted-add': ['security', 'trusted-add', 'Exclude a trusted member from automatic containment.', 'Server Owner', [member]],
  'automod.security-trusted-remove': ['security', 'trusted-remove', 'Remove an automatic-containment exemption.', 'Server Owner', [member]],
  'automod.security-log-channel': ['security', 'log-channel', 'Choose the private security alert channel.', 'Server Owner', [ch]]
};
export const DAY22_CATALOG = Object.entries(DAY22_ROWS).map(([id, [command, subcommand, summary, permission, options]]) => ({
  id,
  category: id.split('.')[0],
  command,
  subcommand,
  name: subcommand,
  summary,
  permission,
  defaultTier: 'FREE',
  tags: [],
  usage: `/${command} ${subcommand}${options.map(o => ` ${o.name}:${o.required ? '<' : '['}${o.name}${o.required ? '>' : ']'}`).join('')}`,
  example: `/${command} ${subcommand}`
}));
export const DAY22_OPTIONS = Object.fromEntries(Object.entries(DAY22_ROWS).map(([id, row]) => [id, row[4]]));
