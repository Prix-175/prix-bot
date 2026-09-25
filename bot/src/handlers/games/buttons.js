/* games ka buttons handler. Interaction se input leta hai aur result/reply deta hai. */
import { executeCommand } from '../routing/command-execution.js';
import { randomUUID } from 'node:crypto';
export function gameButtons(r) {
  if (r.done || r.expires < Date.now()) return [];
  const button = (action, label, style = 2, disabled = false) => ({
    type: 2,
    custom_id: `prix9:game:${r.id}:${action}`,
    label,
    style,
    disabled
  });
  const rows = [];
  if (r.kind === 'xo') for (let start = 0; start < 9; start += 3) rows.push({
    type: 1,
    components: r.board.slice(start, start + 3).map((v, j) => button('move-' + (start + j + 1), v || String(start + j + 1), v === 'X' ? 1 : 2, !!v))
  });
  const actions = [button('status', 'Refresh')];
  if (r.mode === 'multi' && r.players.length < (['xo', 'rps'].includes(r.kind) ? 2 : 10)) actions.push(button('join', 'Join round', 1));
  if (r.kind === 'first-tap') actions.push(button('tap', 'TAP', 3));
  rows.push({
    type: 1,
    components: actions
  });
  return rows;
}
export async function handleGameButton(i, services) {
  if (!i.customId?.startsWith('prix9:game:')) return false;
  const match = i.customId.match(/^prix9:game:([a-f0-9-]{36}):(status|join|tap|move-[1-9])$/);
  if (!match) {
    await i.reply({
      content: 'Invalid game control.',
      ephemeral: true
    });
    return true;
  }
  const action = match[2].startsWith('move-') ? 'move' : match[2],
    square = action === 'move' ? Number(match[2].slice(5)) : null;
  // New private acknowledgement keeps failed/duplicate clicks out of the channel.
  // Game updates are posted publicly after command access checks.
  await i.deferReply({
    ephemeral: true
  });
  const settings = await services.settingsCache.get(i.guildId),
    options = {
      getSubcommand: () => action,
      getInteger: n => n === 'square' ? square : null,
      getString: () => null,
      getUser: () => null,
      getMember: () => null,
      getChannel: () => null
    };
  const facade = new Proxy(i, {
    get(target, key) {
      if (key === 'options') return options;
      if (key === 'expectedRoundId') return match[1];
      if (key === 'commandName') return 'play';
      const value = Reflect.get(target, key, target);
      return typeof value === 'function' ? value.bind(target) : value;
    }
  });
  await executeCommand({
    command: services.registry.get('play'),
    interaction: facade,
    settings,
    services,
    requestId: randomUUID()
  });
  return true;
}
