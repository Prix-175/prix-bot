/* games and moderation: timers aur Discord events par background kaam chalata hai. */
import { releaseTempbans } from '../../handlers/moderation/tools.js';
import { inspectBurst } from '../../handlers/automod/spam-filter.js';
import { normalize } from '../../handlers/games/rounds.js';
import { prefixInteraction } from '../../handlers/routing/prefix-router.js';
import { executeCommand } from '../../handlers/routing/command-execution.js';
import { COMMANDS_BY_ID } from '../../../../shared/src/command-catalog.js';
import { randomUUID } from 'node:crypto';
export function startDay9Runtime(services) {
  let running = null,
    closing = false;
  const active = new Map();
  const tick = () => {
    if (running || closing) return;
    running = releaseTempbans(services).catch(e => console.warn(JSON.stringify({
      event: 'tempban_release_failed',
      code: e.code || 'ERROR'
    }))).finally(() => {
      running = null;
    });
  };
  const timer = setInterval(tick, 15000);
  timer.unref();
  tick();
  return {
    inspect: (message, settings) => inspectBurst(message, settings, services.database.pool),
    async onMessage(message, settings) {
      if (!settings.modules.games || message.author.bot || message.content.length > 200) return;
      let entry = active.get(message.channelId);
      if (!entry || entry.until < Date.now()) {
        const r = await services.database.pool.query("SELECT data FROM prix_member_state WHERE guild_id=$1 AND user_id=$2 AND kind='arcade'", [message.guildId, message.channelId]);
        entry = {
          round: r.rows[0]?.data?.round,
          until: Date.now() + 2000
        };
        if (active.size >= 5000) active.delete(active.keys().next().value);
        active.set(message.channelId, entry);
      }
      const r = entry.round;
      if (!r || r.done || r.expires < Date.now() || !['fast-word', 'fast-sentence', 'first-type'].includes(r.kind) || !r.players.includes(message.author.id) || normalize(message.content) !== normalize(r.answer)) return;
      const definition = COMMANDS_BY_ID['games.play-answer'],
        interaction = await prefixInteraction(message, definition, ['text:' + message.content]);
      try {
        await executeCommand({
          command: services.registry.get('play'),
          interaction,
          settings,
          services,
          requestId: randomUUID()
        });
      } catch (error) {
        if (error.code !== 'USER_ERROR') throw error;
      } finally {
        active.delete(message.channelId);
      }
    },
    async close() {
      closing = true;
      clearInterval(timer);
      if (running) await running;
      active.clear();
    }
  };
}
