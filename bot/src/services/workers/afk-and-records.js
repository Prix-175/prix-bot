/* afk and records: timers aur Discord events par background kaam chalata hai. */
import { COMMANDS_BY_ID } from '../../../../shared/src/command-catalog.js';
import { effectiveOverrides, policyFor } from '../../../../shared/src/command-policy.js';
import { scheduleTick } from '../../handlers/shared/scheduled-records.js';
export function startDay7Runtime(services, {
  schedule = true
} = {}) {
  const cache = new Map();
  let inFlight = null,
    closed = false,
    lastPrune = 0;
  const pool = services.database.pool;
  const report = error => console.warn(JSON.stringify({
    event: 'day7_runtime_failed',
    message: error.message
  }));
  async function afkRows(guildId) {
    let value = cache.get(guildId);
    if (value && value.until > Date.now()) return value.rows;
    const result = await pool.query('SELECT * FROM prix_afk WHERE guild_id=$1 AND expires_at>NOW() ORDER BY since DESC LIMIT 5000', [guildId]);
    value = {
      until: Date.now() + 15000,
      rows: new Map(result.rows.map(row => [row.user_id, row]))
    };
    if (cache.size >= 200) cache.delete(cache.keys().next().value);
    cache.set(guildId, value);
    return value.rows;
  }
  async function run() {
    await scheduleTick(services);
    if (Date.now() - lastPrune > 3600000) {
      await pool.query('DELETE FROM prix_afk WHERE expires_at<NOW()');
      await pool.query("DELETE FROM community_records WHERE category='schedule' AND state IN ('delivered','failed','cancelled') AND updated_at<NOW()-INTERVAL '90 days'");
      lastPrune = Date.now();
    }
  }
  const tick = () => {
    if (closed) return Promise.resolve();
    if (inFlight) return inFlight;
    inFlight = run().catch(report).finally(() => {
      inFlight = null;
    });
    return inFlight;
  };
  const timer = schedule ? setInterval(() => void tick(), 15000) : null;
  timer?.unref();
  if (schedule) void tick();
  return {
    invalidate(guildId) {
      cache.delete(guildId);
    },
    runOnce: tick,
    async customRoute(input, guildId) {
      if (!/^[a-z][a-z0-9_-]{1,31}$/i.test(input)) return null;
      const rows = await pool.query("SELECT id FROM community_records WHERE guild_id=$1 AND category='custom' AND LOWER(title)=LOWER($2) LIMIT 1", [guildId, input]);
      return rows.rowCount ? {
        definition: COMMANDS_BY_ID['tags.custom-run'],
        args: [rows.rows[0].id]
      } : null;
    },
    async onMessage(message, settings, input) {
      if (!services.config.ENABLE_MESSAGE_FEATURES || !settings.modules.utility) return;
      const rows = await afkRows(message.guildId),
        own = rows.get(message.author.id);
      if (own?.auto_return && input === null) {
        await pool.query('DELETE FROM prix_afk WHERE guild_id=$1 AND user_id=$2 AND since=$3', [message.guildId, message.author.id, own.since]);
        cache.delete(message.guildId);
        if (services.cooldowns.consume(`${message.guildId}:${message.author.id}:afk-return`, 5000).allowed) await message.reply({
          content: 'Welcome back — your AFK status was cleared.',
          allowedMentions: {
            parse: [],
            repliedUser: false
          }
        });
      }
      const mentioned = [...message.mentions.users.keys()].slice(0, 10).map(id => rows.get(id)).filter(row => row && row.user_id !== message.author.id && new Date(row.expires_at).getTime() > Date.now());
      if (!mentioned.length) return;
      const id = 'utility.afk-status',
        catalog = await services.commercialCache.get(),
        override = effectiveOverrides(settings.commands?.[id], policyFor(catalog, settings.plan, id));
      if (override.enabled === false || !(await services.commercialCache.allows(settings.plan, id)) || override.allowedRoleIds?.length && !override.allowedRoleIds.some(id => message.member.roles.cache.has(id)) || override.allowedChannelIds?.length && !override.allowedChannelIds.includes(message.channelId)) return;
      if (!services.cooldowns.consume(`${message.guildId}:${message.author.id}:afk-notice`, 10000).allowed) return;
      await message.reply({
        content: mentioned.map(row => `<@${row.user_id}> is away: ${row.reason}`).join('\n').slice(0, 1900),
        allowedMentions: {
          parse: [],
          repliedUser: false
        }
      });
    },
    async close() {
      closed = true;
      clearInterval(timer);
      await inFlight;
      cache.clear();
    }
  };
}
