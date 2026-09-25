/* automod ka spam filter handler. Interaction se input leta hai aur result/reply deta hai. */
import { PermissionFlagsBits } from 'discord.js';
import { state, saveState, say } from '../../utils/content-helpers.js';
const configs = new Map(),
  bursts = new Map();
export function burstVerdict(bucket, content, {
  enabled = false,
  duplicates = false,
  limit = 6,
  seconds = 5
}, now = Date.now()) {
  const rows = bucket.filter(v => v.at > now - seconds * 1000),
    normalized = content.normalize('NFKC').trim().toLowerCase();
  const reason = enabled && rows.length >= limit ? 'message burst' : duplicates && normalized && rows.filter(v => v.text === normalized).length >= 2 ? 'repeated message' : null;
  rows.push({
    at: now,
    text: normalized.slice(0, 1500)
  });
  return {
    rows: rows.slice(-31),
    reason
  };
}
export async function shield({
  interaction: i,
  settings
}, db) {
  const d = await state(db, i.guildId, i.guildId, 'shield'),
    a = i.options.getSubcommand();
  d.limit ??= 6;
  d.seconds ??= 5;
  // spam-enable command ka kaam yahan hota hai.
  if (a === 'spam-enable') d.enabled = true;else // spam-disable command ka kaam yahan hota hai.
    if (a === 'spam-disable') d.enabled = false;else // duplicates-enable command ka kaam yahan hota hai.
      if (a === 'duplicates-enable') d.duplicates = true;else // duplicates-disable command ka kaam yahan hota hai.
        if (a === 'duplicates-disable') d.duplicates = false;else // spam-limit command ka kaam yahan hota hai.
          if (a === 'spam-limit') d.limit = i.options.getInteger('messages');else // spam-window command ka kaam yahan hota hai.
            if (a === 'spam-window') d.seconds = i.options.getInteger('seconds');else // test command ka kaam yahan hota hai.
              if (a === 'test') {
                const text = i.options.getString('text').toLowerCase(),
                  rule = settings.automod;
                const matches = rule.blockedWords.filter(w => w && text.includes(w.toLowerCase()));
                return say(settings, 'AutoMod dry run', `Blocked phrase match: ${matches.length ? 'yes' : 'no'}\nLink: ${/https?:\/\/|\bwww\./i.test(text) ? 'yes' : 'no'}\nConfigured link blocking: ${rule.blockLinks ? 'on' : 'off'}\nNothing deleted.`);
              }
  await saveState(db, i.guildId, i.guildId, 'shield', d);
  configs.delete(i.guildId);
  return say(settings, 'Spam protection', `Message bursts: ${d.enabled ? 'on' : 'off'}\nRepeated messages: ${d.duplicates ? 'on' : 'off'}\nLimit: ${d.limit} messages / ${d.seconds}s.\nThe AutoMod module must be enabled. Staff and configured exemptions are respected.`);
}
export async function inspectBurst(message, settings, pool) {
  if (!settings.modules.automod || message.author.bot || !message.member || message.member.permissions.has(PermissionFlagsBits.ManageMessages)) return false;
  const rule = settings.automod;
  if (rule.exemptChannelIds.includes(message.channelId) || rule.exemptRoleIds.some(id => message.member.roles.cache.has(id))) return false;
  let entry = configs.get(message.guildId);
  if (!entry || entry.until < Date.now()) {
    const d = (await pool.query("SELECT data FROM prix_member_state WHERE guild_id=$1 AND user_id=$1 AND kind='shield'", [message.guildId])).rows[0]?.data || {};
    entry = {
      data: d,
      until: Date.now() + 10000
    };
    if (configs.size >= 5000) configs.delete(configs.keys().next().value);
    configs.set(message.guildId, entry);
  }
  if (!entry.data.enabled && !entry.data.duplicates) return false;
  const key = message.guildId + ':' + message.author.id,
    result = burstVerdict(bursts.get(key) || [], message.content, entry.data);
  if (bursts.size >= 20000) bursts.delete(bursts.keys().next().value);
  bursts.delete(key);
  bursts.set(key, result.rows);
  if (!result.reason) return false;
  await message.delete().catch(() => {});
  return true;
}
