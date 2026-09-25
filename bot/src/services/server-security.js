// Persistent counters use verified gateway events. No guessed audit-log executor.
import { AuditLogEvent, Events, PermissionFlagsBits as P } from 'discord.js';
import { withRecords } from './records.js';
import { BoundedQueue } from '../../../shared/src/runtime/bounded-queue.js';
export const securityDefaults = () => ({
  raid: {
    enabled: false,
    joins: 10,
    seconds: 10,
    action: 'alert',
    accountHours: 24
  },
  nuke: {
    enabled: false,
    actions: 3,
    seconds: 10,
    action: 'alert'
  },
  trusted: [],
  channelId: ''
});
export async function securityConfig(pool, guildId) {
  const row = (await pool.query("SELECT data FROM prix_member_state WHERE guild_id=$1 AND user_id=$1 AND kind='server-security'", [guildId])).rows[0]?.data ?? {};
  const d = securityDefaults();
  return {
    ...d,
    ...row,
    raid: {
      ...d.raid,
      ...row.raid
    },
    nuke: {
      ...d.nuke,
      ...row.nuke
    }
  };
}
const destructive = new Set([AuditLogEvent.ChannelDelete, AuditLogEvent.RoleDelete, AuditLogEvent.MemberBanAdd, AuditLogEvent.MemberKick, AuditLogEvent.WebhookCreate]);
const dangerous = [P.Administrator, P.ManageGuild, P.ManageRoles, P.ManageChannels, P.ManageWebhooks, P.BanMembers, P.KickMembers, P.ModerateMembers];
async function recordEvent(pool, guildId, eventId, kind, actor, seconds, threshold, key) {
  return withRecords(pool, guildId, 'security-events', async db => {
    const inserted = await db.query('INSERT INTO prix_security_events(guild_id,event_id,kind,actor_id) VALUES($1,$2,$3,$4) ON CONFLICT DO NOTHING RETURNING event_id', [guildId, eventId, kind, actor]);
    if (!inserted.rowCount) return false;
    const count = (await db.query("SELECT COUNT(*)::int AS total FROM prix_security_events WHERE guild_id=$1 AND kind=$2 AND created_at>NOW()-($3 * INTERVAL '1 second') AND ($4::text IS NULL OR actor_id=$4)", [guildId, kind, seconds, kind === 'nuke' ? actor : null])).rows[0].total;
    if (count < threshold) return false;
    const claim = await db.query("INSERT INTO prix_security_cooldowns(guild_id,action_key,until_at) VALUES($1,$2,NOW()+($3 * INTERVAL '1 second')) ON CONFLICT(guild_id,action_key) DO UPDATE SET until_at=EXCLUDED.until_at WHERE prix_security_cooldowns.until_at<=NOW() RETURNING action_key", [guildId, key, seconds]);
    return !!claim.rowCount;
  });
}
export function startServerSecurity(services, {
  listen = true
} = {}) {
  const {
    client,
    database: {
      pool
    },
    settingsCache
  } = services;
  const tasks = new Set();
  const queue = new BoundedQueue({
    concurrency: 2,
    maxPending: 100,
    maxWaitMs: 15000
  });
  async function alert(guild, c, title, detail) {
    await pool.query('INSERT INTO community_events(guild_id,action,target_id,metadata) VALUES($1,$2,$3,$4)', [guild.id, 'security_alert', null, JSON.stringify({
      title,
      detail: detail.slice(0, 1800)
    })]);
    if (c.channelId) {
      const ch = await guild.channels.fetch(c.channelId).catch(() => null);
      if (ch?.guildId === guild.id && ch.isTextBased() && ch.permissionsFor(guild.members.me)?.has([P.ViewChannel, P.SendMessages])) await ch.send({
        content: `**Prix security · ${title}**\n${detail}`.slice(0, 1950),
        allowedMentions: {
          parse: []
        }
      }).catch(() => {});
    }
  }
  async function onAudit(entry, guild) {
    if (!entry?.id || !entry.executorId || !destructive.has(entry.action) || !Number.isFinite(entry.createdTimestamp) || Date.now() - entry.createdTimestamp > 30000 || entry.createdTimestamp > Date.now() + 5000) return;
    const settings = await settingsCache.get(guild.id);
    if (!settings.modules.automod) return;
    const c = await securityConfig(pool, guild.id);
    if (settings.commands?.['automod.security-anti-nuke']?.enabled === false || !c.nuke.enabled || entry.executorId === guild.ownerId || entry.executorId === client.user.id || c.trusted.includes(entry.executorId)) return;
    if (!(await recordEvent(pool, guild.id, entry.id, 'nuke', entry.executorId, c.nuke.seconds, c.nuke.actions, 'nuke:' + entry.executorId))) return;
    let result = 'Alert only; review the audit log.';
    if (c.nuke.action === 'strip-roles') {
      const member = await guild.members.fetch(entry.executorId).catch(() => null);
      if (!member || member.id === guild.ownerId || !member.manageable || !guild.members.me.permissions.has(P.ManageRoles)) result = 'Could not contain: member unavailable, insufficient permissions or role hierarchy.';else {
        const roles = [...member.roles.cache.values()].filter(r => r.id !== guild.id && !r.managed && r.editable && dangerous.some(bit => r.permissions.has(bit, false)));
        if (roles.length) {
          try {
            await member.roles.remove(roles.map(r => r.id), 'Prix anti-nuke: verified audit-action threshold');
            result = `Removed ${roles.length} dangerous role(s). Review remaining and managed roles; lost channels/messages cannot be recovered.`;
          } catch {
            result = 'Role removal failed. Immediate manual review required.';
          }
        } else result = 'No removable dangerous roles. Review managed roles and hierarchy manually.';
      }
    }
    await alert(guild, c, 'Destructive action burst', `Executor <@${entry.executorId}> reached ${c.nuke.actions} monitored actions in ${c.nuke.seconds}s. ${result}`);
  }
  async function onJoin(member) {
    const guild = member.guild,
      settings = await settingsCache.get(guild.id);
    if (!settings.modules.automod) return;
    const c = await securityConfig(pool, guild.id);
    if (settings.commands?.['automod.security-anti-raid']?.enabled === false || !c.raid.enabled || member.id === guild.ownerId || member.id === client.user.id || c.trusted.includes(member.id)) return;
    const joined = member.joinedTimestamp;
    if (!Number.isFinite(joined) || Math.abs(Date.now() - joined) > 30000) return;
    if (!(await recordEvent(pool, guild.id, `join:${member.id}:${joined}`, 'join', member.id, c.raid.seconds, c.raid.joins, 'raid'))) return;
    let applied = 0,
      skipped = 0;
    if (c.raid.action === 'timeout') {
      const recent = await pool.query("SELECT DISTINCT actor_id FROM prix_security_events WHERE guild_id=$1 AND kind='join' AND created_at>NOW()-($2 * INTERVAL '1 second') LIMIT 50", [guild.id, c.raid.seconds]);
      for (const row of recent.rows) {
        const m = await guild.members.fetch(row.actor_id).catch(() => null);
        if (!m || m.user.bot || m.id === guild.ownerId || c.trusted.includes(m.id) || !m.moderatable || !guild.members.me.permissions.has(P.ModerateMembers) || !Number.isFinite(m.user.createdTimestamp) || Date.now() - m.user.createdTimestamp >= c.raid.accountHours * 3600000) {
          skipped++;
          continue;
        }
        try {
          await m.timeout(10 * 60 * 1000, 'Prix anti-raid: join burst involving a new account');
          applied++;
        } catch {
          skipped++;
        }
      }
    }
    await alert(guild, c, 'Join burst', `${c.raid.joins} joins within ${c.raid.seconds}s. ${c.raid.action === 'timeout' ? `${applied} new accounts timed out for 10 minutes; ${skipped} skipped. Existing/older accounts were not timed out.` : 'Alert only; no member was punished.'}`);
  }
  const failure = () => console.warn(JSON.stringify({
    event: 'security_event_failed',
    message: 'Review security permissions, database and queue capacity.'
  }));
  function dispatch(key, work) {
    const task = queue.run(key, work).catch(failure);
    tasks.add(task);
    void task.finally(() => tasks.delete(task));
  }
  const audit = (entry, guild) => dispatch(guild.id, () => onAudit(entry, guild));
  const join = member => dispatch(member.guild.id, () => onJoin(member));
  if (listen) {
    client.on(Events.GuildAuditLogEntryCreate, audit);
    client.on(Events.GuildMemberAdd, join);
  }
  const prune = setInterval(() => {
    void pool.query("DELETE FROM prix_security_events WHERE created_at<NOW()-INTERVAL '1 hour'").catch(failure);
    void pool.query("DELETE FROM prix_security_cooldowns WHERE until_at<NOW()-INTERVAL '1 hour'").catch(failure);
  }, 600000);
  prune.unref();
  return {
    onAudit,
    onJoin,
    async close() {
      client.off(Events.GuildAuditLogEntryCreate, audit);
      client.off(Events.GuildMemberAdd, join);
      clearInterval(prune);
      await queue.close();
      await Promise.allSettled([...tasks]);
    }
  };
}
