/* analytics ka reports handler. Interaction se input leta hai aur result/reply deta hai. */
import { say, text, upload } from '../../utils/content-helpers.js';
import { userError } from '../../utils/discord.js';
export const ANALYTICS_QUERIES = {
  overview: "SELECT SUM(success_count)::text AS successes,SUM(error_count)::text AS errors FROM command_metrics_hourly WHERE guild_id=$1",
  commands: "SELECT command_name,SUM(success_count+error_count)::text AS uses FROM command_metrics_hourly WHERE guild_id=$1 GROUP BY command_name ORDER BY SUM(success_count+error_count) DESC LIMIT 20",
  errors: "SELECT command_name,SUM(error_count)::text AS failures FROM command_metrics_hourly WHERE guild_id=$1 GROUP BY command_name HAVING SUM(error_count)>0 ORDER BY SUM(error_count) DESC LIMIT 20",
  latency: "SELECT command_name,ROUND(SUM(total_latency_ms)::numeric/NULLIF(SUM(success_count+error_count),0),1)::text AS average_ms FROM command_metrics_hourly WHERE guild_id=$1 GROUP BY command_name LIMIT 20",
  hourly: "SELECT bucket_start,SUM(success_count+error_count)::text AS uses FROM command_metrics_hourly WHERE guild_id=$1 GROUP BY bucket_start ORDER BY bucket_start DESC LIMIT 24",
  daily: "SELECT bucket_start::date AS day,SUM(success_count+error_count)::text AS uses FROM command_metrics_hourly WHERE guild_id=$1 GROUP BY day ORDER BY day DESC LIMIT 30",
  'success-rate': "SELECT ROUND(100.0*SUM(success_count)/NULLIF(SUM(success_count+error_count),0),2)::text AS success_percent FROM command_metrics_hourly WHERE guild_id=$1",
  command: "SELECT command_name,SUM(success_count)::text AS successes,SUM(error_count)::text AS failures FROM command_metrics_hourly WHERE guild_id=$1 AND command_name=$2 GROUP BY command_name",
  warnings: "SELECT COUNT(*)::text AS stored_warnings,COUNT(DISTINCT member_id)::text AS members FROM moderation_warnings WHERE guild_id=$1",
  moderation: "SELECT action,COUNT(*)::text AS total FROM audit_events WHERE guild_id=$1 GROUP BY action ORDER BY COUNT(*) DESC LIMIT 20",
  moderators: "SELECT actor_id,COUNT(*)::text AS audit_actions FROM audit_events WHERE guild_id=$1 GROUP BY actor_id ORDER BY COUNT(*) DESC LIMIT 20",
  tickets: "SELECT status,COUNT(*)::text AS total FROM tickets WHERE guild_id=$1 GROUP BY status",
  'ticket-priority': "SELECT priority,COUNT(*)::text AS total FROM tickets WHERE guild_id=$1 GROUP BY priority",
  'ticket-staff': "SELECT claimed_by,COUNT(*)::text AS total FROM tickets WHERE guild_id=$1 AND claimed_by IS NOT NULL GROUP BY claimed_by LIMIT 20",
  community: "SELECT category,COUNT(*)::text AS total FROM community_records WHERE guild_id=$1 GROUP BY category",
  polls: "SELECT COUNT(DISTINCT r.id)::text AS polls,COUNT(v.user_id)::text AS votes FROM community_records r LEFT JOIN community_votes v ON v.record_id=r.id WHERE r.guild_id=$1 AND r.category='polls'",
  suggestions: "SELECT state,COUNT(*)::text AS total FROM community_records WHERE guild_id=$1 AND category='suggestions' GROUP BY state",
  levels: "SELECT COUNT(*)::text AS ranked_members,SUM(xp)::text AS total_xp FROM member_xp WHERE guild_id=$1",
  events: "SELECT action,COUNT(*)::text AS total FROM community_events WHERE guild_id=$1 GROUP BY action",
  growth: "SELECT action,COUNT(*)::text AS total FROM community_events WHERE guild_id=$1 AND action IN ('member_join','member_leave') GROUP BY action",
  settings: "SELECT version,updated_at FROM guild_settings WHERE guild_id=$1",
  'usage-today': "SELECT command_id,SUM(uses)::text AS metered_uses FROM command_daily_usage WHERE guild_id=$1 AND day=CURRENT_DATE GROUP BY command_id LIMIT 20",
  export: "SELECT * FROM command_metrics_hourly WHERE guild_id=$1 ORDER BY bucket_start DESC LIMIT 10000",
  retention: "SELECT MIN(bucket_start) AS oldest,MAX(bucket_start) AS newest,COUNT(*)::text AS buckets FROM command_metrics_hourly WHERE guild_id=$1"
};
export async function analyticsCommands({
  interaction: i,
  settings,
  services
}, db) {
  const a = i.options.getSubcommand();
  // health command ka kaam yahan hota hai.
  if (a === 'health') {
    const start = performance.now();
    await db.query('SELECT 1');
    return say(settings, 'Bot health', `Database: ${Math.round(performance.now() - start)} ms\nGateway: ${services.client.ws.ping} ms\nUptime: ${Math.round(process.uptime())}s`);
  }
  if (!ANALYTICS_QUERIES[a]) throw userError('Unknown report.');
  const result = await db.query(ANALYTICS_QUERIES[a], a === 'command' ? [i.guildId, text(i, 'command')] : [i.guildId]);
  // export command ka kaam yahan hota hai.
  if (a === 'export') return upload(result.rows, 'prix-metrics');
  return say(settings, 'Analytics • ' + a, result.rows.map(r => Object.entries(r).map(([k, v]) => `${k}: ${v ?? '—'}`).join(' • ')).join('\n') + '\n\nBased on stored records only; missing historical data is not reconstructed.');
}
