/* AFK, rolemenu, ticketpanel, custom, backup aur schedule ki command details. */
const s = (name, description, required = true) => ({
  type: 'string',
  name,
  description,
  required
});
const b = (name, description) => ({
  type: 'boolean',
  name,
  description,
  required: true
});
const n = (name, description, min = 1, max = 10080, required = true) => ({
  type: 'integer',
  name,
  description,
  min,
  max,
  required
});
const ch = {
  type: 'channel',
  name: 'channel',
  description: 'Target text channel',
  required: true
};
const role = {
  type: 'role',
  name: 'role',
  description: 'Self-service role',
  required: true
};
const id = s('id', 'Entry number, for example #1');
const name = s('name', 'Entry name');
const text = s('text', 'Message text');
const confirm = b('confirm', 'Confirm this change');
export const DAY7_GROUPS = {
  afk: 'utility',
  custom: 'tags',
  backup: 'management',
  rolemenu: 'roles',
  announcement: 'embeds',
  ticketpanel: 'tickets'
};
/** @type {Record<string, Array<[string, string, Array<{type:string,name:string,description:string,required:boolean,min?:number,max?:number}>, string?]>>} */
export const DAY7_ROWS = {
  afk: [['set', 'Mark yourself away; expires after seven days.', [s('reason', 'Away message', false)]], ['clear', 'Clear your away status.', []], ['status', 'Check an away status.', [{
    type: 'user',
    name: 'member',
    description: 'Member to check',
    required: false
  }]], ['list', 'List current away members.', [n('page', 'Page number', 1, 1000, false)]], ['reason', 'Update your away message.', [text]], ['autoreturn', 'Choose whether your next message clears AFK.', [b('enabled', 'Automatically return on your next message')]], ['remove', 'Remove a member’s away status.', [{
    type: 'user',
    name: 'member',
    description: 'Member to clear',
    required: true
  }], 'Manage Server'], ['clear-expired', 'Remove expired AFK records from this server.', [], 'Manage Server']],
  custom: [['create', 'Create a safe custom prefix response.', [name, text], 'Manage Server'], ['edit', 'Edit a custom response.', [id, text], 'Manage Server'], ['delete', 'Delete a custom response.', [id, confirm], 'Manage Server'], ['list', 'List custom responses for this server.', [n('page', 'Page number', 1, 100, false)]], ['show', 'Show a custom response and its trigger.', [id]], ['enable', 'Enable a custom response.', [id], 'Manage Server'], ['disable', 'Disable a custom response.', [id], 'Manage Server'], ['rename', 'Change the custom prefix trigger.', [id, name], 'Manage Server'], ['channel', 'Restrict a response to one channel.', [id, ch], 'Manage Server'], ['clear-channel', 'Allow a response in any eligible channel.', [id], 'Manage Server'], ['preview', 'Preview response variables without publishing.', [id], 'Manage Server'], ['run', 'Run a saved response by ID.', [id]]],
  backup: [['create', 'Snapshot prefix, appearance and module switches.', [name], 'Manage Server'], ['list', 'List saved configuration snapshots.', [n('page', 'Page number', 1, 1000, false)], 'Manage Server'], ['show', 'Inspect the settings in a snapshot.', [id], 'Manage Server'], ['diff', 'Compare a snapshot with current configuration.', [id], 'Manage Server'], ['restore', 'Restore snapshot fields; subscriptions stay unchanged.', [id, confirm], 'Manage Server'], ['rename', 'Rename a configuration snapshot.', [id, name], 'Manage Server'], ['delete', 'Delete a configuration snapshot.', [id, confirm], 'Manage Server'], ['export', 'Download a configuration snapshot as JSON.', [id], 'Manage Server']],
  rolemenu: [['create', 'Create a self-role panel.', [name, text], 'Manage Roles'], ['list', 'List configured self-role panels.', [n('page', 'Page number', 1, 1000, false)], 'Manage Roles'], ['show', 'Inspect a self-role panel.', [id], 'Manage Roles'], ['add', 'Allow a safe role in a panel.', [id, role], 'Manage Roles'], ['remove', 'Remove a role from a panel.', [id, role], 'Manage Roles'], ['rename', 'Rename a role panel.', [id, name], 'Manage Roles'], ['description', 'Edit role panel text.', [id, text], 'Manage Roles'], ['enable', 'Enable role panel interactions.', [id], 'Manage Roles'], ['disable', 'Disable role panel interactions.', [id], 'Manage Roles'], ['publish', 'Publish or refresh a panel in a text channel.', [id, ch], 'Manage Roles'], ['delete', 'Delete a role panel and invalidate its buttons.', [id, confirm], 'Manage Roles'], ['join', 'Give yourself an allowed panel role.', [id, role]], ['leave', 'Remove one of your panel roles.', [id, role]]],
  announcement: [['send', 'Post a saved embed to a server channel now.', [id,ch], 'Manage Server'], ['preview', 'Preview a saved embed in this channel.', [id], 'Manage Server'], ['template', 'Use a saved embed for a pending announcement.', [id,s('template','Saved embed number, for example #1')], 'Manage Server'], ['create', 'Schedule a one-time channel announcement.', [name, text, ch, n('minutes', 'Minutes from now', 1, 43200), s('template', 'Saved embed number, for example #1', false)], 'Manage Server'], ['list', 'List pending announcements.', [n('page', 'Page number', 1, 100, false)], 'Manage Server'], ['show', 'Inspect an announcement and delivery status.', [id], 'Manage Server'], ['edit', 'Edit text before delivery.', [id, text], 'Manage Server'], ['pause', 'Pause a pending announcement.', [id], 'Manage Server'], ['resume', 'Resume a paused announcement.', [id], 'Manage Server'], ['cancel', 'Cancel a pending announcement.', [id], 'Manage Server'], ['reschedule', 'Choose a new delivery time for an unsent announcement.', [id, n('minutes', 'Minutes from now', 1, 43200)], 'Manage Server'], ['delete', 'Delete a stopped or completed announcement.', [id, confirm], 'Manage Server'], ['history', 'Show completed, cancelled or failed announcements.', [n('page', 'Page number', 1, 100, false)], 'Manage Server']],
  ticketpanel: [['create', 'Create a ticket-opening panel.', [name, text], 'Manage Server'], ['list', 'List saved ticket panels.', [n('page', 'Page number', 1, 1000, false)], 'Manage Server'], ['show', 'Inspect a ticket panel.', [id], 'Manage Server'], ['title', 'Change the title on a ticket panel.', [id, name], 'Manage Server'], ['description', 'Edit the ticket panel description.', [id, text], 'Manage Server'], ['button', 'Change the open-ticket button label.', [id, s('label', 'Button label, up to 80 characters')], 'Manage Server'], ['enable', 'Enable ticket openings from a panel.', [id], 'Manage Server'], ['disable', 'Disable a ticket panel.', [id], 'Manage Server'], ['publish', 'Publish or refresh a ticket panel.', [id, ch], 'Manage Server'], ['delete', 'Delete a panel without deleting existing tickets.', [id, confirm], 'Manage Server'], ['open', 'Open a ticket using a saved panel.', [id, s('subject', 'What do you need help with?')]]]
};
export const DAY7_CATALOG = Object.entries(DAY7_ROWS).flatMap(([group, rows]) => rows.map(([subcommand, summary, options, permission = 'Everyone']) => ({
  id: `${DAY7_GROUPS[group]}.${group}-${subcommand}`,
  category: DAY7_GROUPS[group],
  command: group,
  subcommand,
  name: subcommand,
  summary,
  usage: `/${group} ${subcommand}${options.map(o => ` ${o.name}:${o.required ? '<' : '['}${o.description}${o.required ? '>' : ']'}`).join('')}`,
  example: `/${group} ${subcommand}`,
  permission,
  defaultTier: 'FREE',
  tags: [group]
})));
export const DAY7_OPTIONS = Object.fromEntries(Object.entries(DAY7_ROWS).flatMap(([group, rows]) => rows.map(([subcommand,, options]) => [`${DAY7_GROUPS[group]}.${group}-${subcommand}`, options])));
