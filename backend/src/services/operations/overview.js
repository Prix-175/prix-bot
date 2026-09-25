/* Manager-scoped summary; the dashboard proxy rechecks access to this guild. */
export async function guildOverview({database,repository,publisher,guildId}) {
 const [settings,metrics,heartbeats,activity]=await Promise.all([
  repository.getOrCreate(guildId),
  database.pool.query(`SELECT command_name,SUM(success_count)::int AS success,SUM(error_count)::int AS errors,SUM(total_latency_ms)::bigint AS latency FROM command_metrics_hourly WHERE guild_id=$1 AND bucket_start>NOW()-INTERVAL '24 hours' GROUP BY command_name ORDER BY SUM(success_count+error_count) DESC LIMIT 700`,[guildId]),
  database.pool.query("SELECT service,checked_at,details FROM service_heartbeats WHERE service='bot'"),
  database.pool.query('SELECT id::text,action,created_at FROM audit_events WHERE guild_id=$1 ORDER BY created_at DESC LIMIT 8',[guildId])
 ]);
 const byCategory={},byCommand={};let commands=0,errors=0,totalLatency=0;
 for(const r of metrics.rows){const count=r.success+r.errors;commands+=count;errors+=r.errors;totalLatency+=Number(r.latency);byCommand[r.command_name]=count;const category=r.command_name.split('.')[0];byCategory[category]=(byCategory[category]||0)+count;}
 const bot=heartbeats.rows[0],fresh=!!bot&&Date.now()-new Date(bot.checked_at).valueOf()<45000;
 // Do not expose global queue/memory/other guild counts to server managers.
 return {checkedAt:new Date().toISOString(),health:{api:true,database:true,redis:!!publisher.connected,bot:{state:fresh?(bot.details.discord?'online':'reconnecting'):'unknown',checkedAt:bot?.checked_at??null,latencyMs:fresh?bot.details.latencyMs:null}},usage:{commands24h:commands,errors24h:errors,averageLatencyMs:commands?Math.round(totalLatency/commands):null,byCategory,byCommand},plan:{code:settings.plan,expiresAt:settings.planExpiresAt??null},activity:activity.rows};
}
export async function operationsSnapshot(database) {
 const [heartbeat,mail,size]=await Promise.all([
  database.pool.query('SELECT service,checked_at,details FROM service_heartbeats ORDER BY service'),
  database.pool.query("SELECT COUNT(*) FILTER(WHERE state IN ('pending','sending'))::int AS pending,COUNT(*) FILTER(WHERE state='failed')::int AS failed,MIN(created_at) FILTER(WHERE state IN ('pending','sending')) AS oldest FROM email_outbox"),
  database.pool.query('SELECT pg_database_size(current_database())::text AS bytes')
 ]);
 return {checkedAt:new Date().toISOString(),services:heartbeat.rows.map(r=>({...r,fresh:Date.now()-new Date(r.checked_at).valueOf()<45000})),email:mail.rows[0],databaseBytes:size.rows[0]?.bytes??null,pool:{total:database.pool.totalCount??null,idle:database.pool.idleCount??null,waiting:database.pool.waitingCount??null}};
}
