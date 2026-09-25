/* utility ka afk handler. Interaction se input leta hai aur result/reply deta hai. */
import { output } from '../../utils/record-helpers.js';
import { userError } from '../../utils/discord.js';
export async function afkCommand({
  interaction: i,
  settings,
  services
}) {
  const pool = services.database.pool,
    action = i.options.getSubcommand(),
    who = i.options.getUser('member')?.id ?? i.user.id;
  const text = n => i.options.getString(n),
    say = (title, value) => output(settings, title, value);
  // set command ka kaam yahan hota hai.
  if (action === 'set') {
    await pool.query("INSERT INTO prix_afk(guild_id,user_id,reason) VALUES($1,$2,$3) ON CONFLICT(guild_id,user_id) DO UPDATE SET reason=$3,since=NOW(),expires_at=NOW()+INTERVAL '7 days'", [i.guildId, i.user.id, (text('reason') || 'Away').slice(0, 300)]);
    services.day7?.invalidate(i.guildId);
    return say('AFK enabled', 'Mentions show your away message for up to seven days. By default your next ordinary message clears it.');
  }
  if (['clear', 'remove', 'clear-expired'].includes(action)) {
    const result = action === 'clear-expired' ? await pool.query('DELETE FROM prix_afk WHERE guild_id=$1 AND expires_at<=NOW()', [i.guildId]) : await pool.query('DELETE FROM prix_afk WHERE guild_id=$1 AND user_id=$2', [i.guildId, action === 'remove' ? who : i.user.id]);
    services.day7?.invalidate(i.guildId);
    return say('AFK updated', `${result.rowCount} record(s) removed.`);
  }
  if (action === 'reason' || action === 'autoreturn') {
    const result = action === 'reason' ? await pool.query('UPDATE prix_afk SET reason=$3 WHERE guild_id=$1 AND user_id=$2 AND expires_at>NOW() RETURNING user_id', [i.guildId, i.user.id, text('text').slice(0, 300)]) : await pool.query('UPDATE prix_afk SET auto_return=$3 WHERE guild_id=$1 AND user_id=$2 AND expires_at>NOW() RETURNING user_id', [i.guildId, i.user.id, i.options.getBoolean('enabled')]);
    if (!result.rowCount) throw userError('Set your AFK status first.');
    services.day7?.invalidate(i.guildId);
    return say('AFK updated', 'Your preference was saved.');
  }
  const rows = await pool.query('SELECT * FROM prix_afk WHERE guild_id=$1 AND expires_at>NOW() AND ($2::text IS NULL OR user_id=$2) ORDER BY since DESC LIMIT 10 OFFSET $3', [i.guildId, action === 'list' ? null : who, action === 'list' ? ((i.options.getInteger('page') ?? 1) - 1) * 10 : 0]);
  return say(action === 'list' ? 'Away members • page ' + (i.options.getInteger('page') ?? 1) : 'AFK status', rows.rows.map(r => `<@${r.user_id}> — ${r.reason}\nSince <t:${Math.floor(new Date(r.since).getTime() / 1000)}:R>`).join('\n\n') || 'No active away status.');
}
