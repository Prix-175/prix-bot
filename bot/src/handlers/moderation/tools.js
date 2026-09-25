import {recordRef,referenceLookup} from "../../services/records.js";
/* moderation ka tools handler. Interaction se input leta hai aur result/reply deta hai. */
import { randomUUID, randomBytes } from 'node:crypto';
import { PermissionFlagsBits, ChannelType } from 'discord.js';
import { state, saveState, say } from '../../utils/content-helpers.js';
import { withRecords } from '../../services/records.js';
import { userError, ensureMemberAction, auditAction } from '../../utils/discord.js';
const token = () => randomBytes(12).toString('hex');
export async function moderation(context) {
  const {
      interaction: i,
      settings,
      services,
      requestId
    } = context,
    a = i.options.getSubcommand(),
    pool = services.database.pool;
  const audit = (action, target) => auditAction(pool, {
    guildId: i.guildId,
    actorId: i.user.id,
    action,
    targetType: 'MODERATION',
    targetId: target,
    requestId
  });
  // tempban command ka kaam yahan hota hai.
  if (a === 'tempban') {
    const user = i.options.getUser('member'),
      member = await i.guild.members.fetch(user.id);
    ensureMemberAction(i, member);
    if (!member.bannable) throw userError('Prix needs Ban Members and a higher role.');
    if (settings.moderation.protectedRoleIds.some(id => member.roles.cache.has(id))) throw userError('This member has a protected role.');
    if (!i.options.getString('reason')?.trim()) throw userError('A moderation reason is required.');
    const id = randomUUID(),
      marker = 'Prix temporary ban ' + id,
      minutes = i.options.getInteger('minutes');
    let saved;
    try {
      saved=await pool.query('INSERT INTO prix9_tempbans(id,guild_id,user_id,actor_id,marker,expires_at) VALUES($1,$2,$3,$4,$5,$6) RETURNING *', [id, i.guildId, user.id, i.user.id, marker, new Date(Date.now() + minutes * 60000)]);
    } catch (e) {
      if (e.code === '23505') throw userError('An active temporary ban already exists for this member.');
      throw e;
    }
    // Persist intent first: a restart between Discord and the DB update can be recovered.
    try {
      await member.ban({
        deleteMessageSeconds: 0,
        reason: marker + ' | ' + i.options.getString('reason').slice(0, 300)
      });
      await pool.query("UPDATE prix9_tempbans SET state='active' WHERE id=$1", [id]);
    } catch (e) {
      await pool.query("UPDATE prix9_tempbans SET error=$2 WHERE id=$1", [id, String(e.code || 'BAN_UNCERTAIN')]);
      throw e;
    }
    await audit('TEMPBAN', user.id);
    return say(settings, 'Temporary ban saved', `${recordRef(saved.rows[0])}\nRelease <t:${Math.floor((Date.now() + minutes * 60000) / 1000)}:R>. Ban reason marker must stay unchanged for automatic release.`);
  }
  // tempbans command ka kaam yahan hota hai.
  if (a === 'tempbans') {
    const page = i.options.getInteger('page') || 1;
    const r = await pool.query("SELECT * FROM prix9_tempbans WHERE guild_id=$1 ORDER BY created_at DESC LIMIT 15 OFFSET $2", [i.guildId, (page - 1) * 15]);
    return say(settings, 'Temporary bans', r.rows.map(r => `${recordRef(r)}\n<@${r.user_id}> • ${r.state} • ${r.expires_at.toISOString()}${r.error ? ' • ' + r.error : ''}`).join('\n'));
  }
  // cancel-tempban command ka kaam yahan hota hai.
  if (a === 'cancel-tempban') {
    const ref=referenceLookup(i.options.getString('id'));
    const r = await pool.query(`UPDATE prix9_tempbans SET state='cancelled' WHERE ${ref.column}=$1 AND guild_id=$2 AND state IN ('pending','active') RETURNING user_id`, [ref.value, i.guildId]);
    if (!r.rowCount) throw userError('Cancellable temporary ban not found.');
    await audit('TEMPBAN_RELEASE_CANCELLED', r.rows[0].user_id);
    return say(settings, 'Auto-release cancelled', 'The Discord ban remains. Unban separately if required.');
  }
  if (i.user.id !== i.guild.ownerId) throw userError('Only this Discord server’s owner can confirm channel reset or server lockdown.');
  if (!i.guild.members.me.permissions.has(PermissionFlagsBits.ManageChannels)) throw userError('Prix needs Manage Channels.');
  if (a.startsWith('channel-nuke')) {
    const channel = i.channel;
    if (channel.type !== ChannelType.GuildText) throw userError('Only a normal server text channel can be reset.');
    if ([i.guild.rulesChannelId, i.guild.publicUpdatesChannelId, settings.tickets?.categoryId].includes(channel.id)) throw userError('Protected server channels cannot be reset.');
    // channel-nuke-preview command ka kaam yahan hota hai.
    if (a === 'channel-nuke-preview') return withRecords(pool, i.guildId, 'modtools', async db => {
      const d = await state(db, i.guildId, i.user.id, 'nuke-preview');
      d.token = token();
      d.channel = channel.id;
      d.expires = Date.now() + 60000;
      await saveState(db, i.guildId, i.user.id, 'nuke-preview', d);
      return say(settings, 'Permanent message deletion preview', `Channel: <#${channel.id}>\nA new channel ID will replace this one. Messages, threads, pins, invites and integrations are NOT recoverable. Update channel references in the dashboard afterwards.\nConfirm within 60s: /modtools channel-nuke confirm:${d.token}`);
    });
    await withRecords(pool, i.guildId, 'modtools', async db => {
      const d = await state(db, i.guildId, i.user.id, 'nuke-preview');
      if (d.channel !== channel.id || d.expires < Date.now() || !d.token || d.token !== i.options.getString('confirm')) throw userError('Run preview again; token invalid or expired.');
      await saveState(db, i.guildId, i.user.id, 'nuke-preview', {});
    });
    await audit('CHANNEL_RESET_STARTED', channel.id);
    const fresh = await channel.clone({
      reason: 'Server owner confirmed channel reset'
    });
    await fresh.setPosition(channel.rawPosition);
    await i.reply(say(settings, 'Reset started', `Replacement: <#${fresh.id}>. Deleting this channel now.`));
    try {
      await channel.delete('Server owner confirmed channel reset');
    } catch (e) {
      await fresh.send({
        content: 'Old channel deletion failed. Both channels remain; review manually.',
        allowedMentions: {
          parse: []
        }
      }).catch(() => {});
      throw e;
    }
    await audit('CHANNEL_RESET_COMPLETED', fresh.id);
    await fresh.send({
      content: 'Channel recreated by the server owner. Update dashboard references to this new channel ID.',
      allowedMentions: {
        parse: []
      }
    });
    return {
      sent: true
    };
  }
  // server-lockdown command ka kaam yahan hota hai.
  if (a === 'server-lockdown') return withRecords(pool, i.guildId, 'lockdown', async db => {
    if (!i.guild.members.me.permissions.has(PermissionFlagsBits.ManageRoles)) throw userError('Prix needs Manage Roles to edit channel permission overwrites.');
    const d = await state(db, i.guildId, i.guildId, 'lockdown'),
      action = i.options.getString('action');
    // preview command ka kaam yahan hota hai.
    if (action === 'preview') {
      d.token = token();
      d.expires = Date.now() + 60000;
      await saveState(db, i.guildId, i.guildId, 'lockdown', d);
      return say(settings, 'Server lockdown preview', `Temporarily deny Send Messages for @everyone in normal text channels (maximum 50). Explicit role/member allows can still permit messages. Nothing is deleted.\n/modtools server-lockdown action:lock confirm:${d.token}`);
    }
    // lock command ka kaam yahan hota hai.
    if (action === 'lock') {
      if (!d.token || d.token !== i.options.getString('confirm') || d.expires < Date.now()) throw userError('Get a new preview token.');
      if (d.channels && Object.keys(d.channels).length) throw userError('Restore the previous lockdown first.');
      const channels = await i.guild.channels.fetch();
      const text = [...channels.values()].filter(c => c?.type === ChannelType.GuildText);
      if (text.length > 50) throw userError('Lockdown limit is 50 channels; use channel-specific moderation for larger servers.');
      d.channels = {};
      for (const c of text) {
        const overwrite = c.permissionOverwrites.cache.get(i.guildId);
        d.channels[c.id] = overwrite?.allow.has(PermissionFlagsBits.SendMessages) ? true : overwrite?.deny.has(PermissionFlagsBits.SendMessages) ? false : null;
      }
      delete d.token;
      await saveState(db, i.guildId, i.guildId, 'lockdown', d);
      // Commit snapshot before Discord writes, so interrupted runs can be restored.
      return {
        lockdown: {
          action: 'lock',
          channels: d.channels
        }
      };
    }
    if (!d.channels || !Object.keys(d.channels).length) throw userError('No lockdown snapshot to restore.');
    return {
      lockdown: {
        action: 'restore',
        channels: d.channels
      }
    };
  });
  throw userError('Unknown moderation action.');
}
export async function applyLockdown(context, plan) {
  const {
      interaction: i,
      settings,
      services
    } = context,
    failed = [];
  for (const [id, value] of Object.entries(plan.channels)) {
    try {
      const channel = await i.guild.channels.fetch(id);
      if (!channel) continue;
      await channel.permissionOverwrites.edit(i.guildId, {
        SendMessages: plan.action === 'lock' ? false : value
      }, {
        reason: 'Owner-requested Prix ' + plan.action
      });
    } catch {
      failed.push(id);
    }
  }
  if (plan.action === 'restore' && !failed.length) await withRecords(services.database.pool, i.guildId, 'lockdown', db => saveState(db, i.guildId, i.guildId, 'lockdown', {}));
  return say(settings, 'Lockdown ' + plan.action, failed.length ? 'Some channels failed; snapshot retained. Check permissions and retry restore. IDs: ' + failed.join(', ') : 'Completed. ' + (plan.action === 'lock' ? 'Use action:restore to restore recorded Send Messages overrides.' : 'Original overrides restored.'));
}
export async function releaseTempbans(services) {
  const pool = services.database.pool,
    db = await pool.connect();
  try {
    await db.query('BEGIN');
    const rows = await db.query("SELECT * FROM prix9_tempbans WHERE (state='pending' AND created_at<now()-interval '30 seconds') OR (state IN ('active','releasing') AND expires_at<=now()) ORDER BY expires_at LIMIT 10 FOR UPDATE SKIP LOCKED");
    for (const row of rows.rows) {
      try {
        const guild = await services.client.guilds.fetch(row.guild_id),
          ban = await guild.bans.fetch(row.user_id).catch(e => {
            if (Number(e.code) === 10026) return null;
            throw e;
          });
        if (!ban || !ban.reason?.startsWith(row.marker + ' | ')) {
          await db.query("UPDATE prix9_tempbans SET state='superseded',error=NULL WHERE id=$1", [row.id]);
          continue;
        }
        if (+new Date(row.expires_at) > Date.now()) {
          await db.query("UPDATE prix9_tempbans SET state='active',error=NULL WHERE id=$1", [row.id]);
          continue;
        }
        await guild.members.unban(row.user_id, 'Prix temporary ban expired');
        await db.query("UPDATE prix9_tempbans SET state='released',error=NULL WHERE id=$1", [row.id]);
      } catch (e) {
        await db.query("UPDATE prix9_tempbans SET state='active',error=$2,expires_at=now()+interval '1 minute' WHERE id=$1", [row.id, String(e.code || 'RELEASE_FAILED').slice(0, 80)]);
      }
    }
    await db.query('COMMIT');
  } catch (e) {
    await db.query('ROLLBACK');
    throw e;
  } finally {
    db.release();
  }
}
