import {applyMessageTemplate} from "../../../../shared/src/message-template.js";
import {messageTemplateErrors} from "../../../../shared/src/message-validation.js";
import { recordRef } from "../../services/records.js";
/* Saved custom commands, backups aur scheduled messages ka code. */
import { createRecord, findRecord, updateRecord, withRecords } from '../../services/records.js';
import { userError, auditAction } from '../../utils/discord.js';
import { output, upload, snapshot, snapshotKeys, triggerName, renderResponse, destination, recordLines } from '../../utils/record-helpers.js';
import { effectiveOverrides, policyFor } from '../../../../shared/src/command-policy.js';
export async function recordCommand(group, context) {
  const {
      interaction: i,
      settings,
      services,
      requestId
    } = context,
    action = i.options.getSubcommand();
  const text = n => i.options.getString(n),
    num = n => i.options.getInteger(n),
    say = (title, value) => output(settings, title, value);
  const result = await withRecords(services.database.pool, i.guildId, group, async db => {
    // create command ka kaam yahan hota hai.
    if (action === 'create') {
      const data = group === 'backup' ? {
        snapshot: snapshot(settings)
      } : group === 'schedule' ? {
        channelId: destination(i, i.options.getChannel('channel')).id,
        attempts: 0
      } : {};
      if(group==='schedule' && text('template')) {
        const embed=await findRecord(db,i.guildId,'embeds',text('template'),i.user.id);
        if(messageTemplateErrors(embed.data.template).length)throw userError('That embed needs fixing before scheduling.');
        data.template=structuredClone(embed.data.template);
      }
      const row = await createRecord(db, {
        guild: i.guildId,
        category: group,
        owner: i.user.id,
        title: group === 'custom' ? triggerName(text('name'), settings) : text('name'),
        body: text('text') ?? '',
        data,
        due: group === 'schedule' ? new Date(Date.now() + num('minutes') * 60000) : null,
        limit: group === 'backup' ? 25 : group === 'schedule' ? 100 : 100
      });
      return say('Created • ' + row.title, `ID: \`${recordRef(row)}\`${group === 'custom' ? `\nTrigger: \`${settings.prefix}${row.title}\`\nVariables: {{user}}, {{username}}, {{server}}` : group === 'backup' ? '\nIncludes prefix, appearance, timezone and module switches. No member data, credentials or billing entitlements.' : `\nDelivery: <t:${Math.floor(new Date(row.due_at).getTime() / 1000)}:R>`}`);
    }
    if (action === 'list' || action === 'history') {
      const page = num('page') ?? 1;
      const rows = await db.query("SELECT * FROM community_records WHERE guild_id=$1 AND category=$2 AND ($3::boolean=false OR state IN ('delivered','failed','cancelled')) ORDER BY created_at DESC LIMIT 10 OFFSET $4", [i.guildId, group, action === 'history', (page - 1) * 10]);
      return say(`${group === 'schedule' ? 'Announcements' : group} • page ${page}`, recordLines(rows.rows));
    }
    const row = await findRecord(db, i.guildId, group, text('id'), i.user.id);
    if (group === 'schedule' && row.state === 'processing') throw userError('Delivery is in progress. Refresh shortly.');
    // show command ka kaam yahan hota hai.
    if (action === 'show') return say(row.title, `${row.body}\nStatus: ${row.state}\nID: \`${recordRef(row)}\`\n${group === 'backup' ? JSON.stringify(row.data.snapshot, null, 2) : JSON.stringify(row.data, null, 2)}${row.due_at ? `\nDue: <t:${Math.floor(new Date(row.due_at).getTime() / 1000)}:R>` : ''}`);
    // delete command ka kaam yahan hota hai.
    if (action === 'delete') {
      if (i.options.getBoolean('confirm') !== true) throw userError('Set confirm:true to delete this entry.');
      if (group === 'schedule' && row.state === 'active') throw userError('Pause or cancel the announcement before deleting it.');
      await db.query('DELETE FROM community_records WHERE id=$1', [row.id]);
      return say('Deleted', row.title);
    }
    if (group === 'backup') {
      // export command ka kaam yahan hota hai.
      if (action === 'export') return upload({
        format: 'prix-settings-snapshot-v1',
        guildId: i.guildId,
        name: row.title,
        settings: row.data.snapshot
      }, 'prix-settings-snapshot.json');
      // diff command ka kaam yahan hota hai.
      if (action === 'diff') {
        const before = snapshot(settings);
        return say('Snapshot differences', snapshotKeys.filter(k => JSON.stringify(before[k]) !== JSON.stringify(row.data.snapshot[k])).map(k => `${k}: current ${JSON.stringify(before[k])}\nSaved ${JSON.stringify(row.data.snapshot[k])}`).join('\n\n') || 'These settings match.');
      }
      // restore command ka kaam yahan hota hai.
      if (action === 'restore') {
        if (i.options.getBoolean('confirm') !== true) throw userError('Set confirm:true after reviewing /backup diff.');
        const safe = snapshot(row.data.snapshot ?? {});
        const updated = await db.query('UPDATE guild_settings SET settings=settings||$3::jsonb,version=version+1,updated_at=NOW() WHERE guild_id=$1 AND version=$2 RETURNING version', [i.guildId, settings.version, JSON.stringify(safe)]);
        if (!updated.rowCount) {
          services.settingsCache.invalidate(i.guildId);
          throw userError('Settings changed elsewhere. Refresh and try again.');
        }
        await auditAction(db, {
          guildId: i.guildId,
          actorId: i.user.id,
          action: 'CONFIG_SNAPSHOT_RESTORED',
          targetType: 'SETTINGS',
          targetId: row.id,
          requestId,
          metadata: {
            fields: Object.keys(safe)
          }
        });
        return {
          ...say('Configuration restored', 'Saved snapshot fields restored. Billing, user records and command policies were preserved.'),
          _version: Number(updated.rows[0].version)
        };
      }
    }
    if (group === 'custom') {
      if (['run', 'preview'].includes(action)) {
        if (action === 'run' && (row.state !== 'active' || row.data.channelId && row.data.channelId !== i.channelId)) throw userError('Command unavailable.');
        return {
          content: renderResponse(row.body, i),
          ephemeral: action === 'preview',
          allowedMentions: {
            parse: []
          }
        };
      }
      // channel command ka kaam yahan hota hai.
      if (action === 'channel') await updateRecord(db, row, {
        data: {
          channelId: destination(i, i.options.getChannel('channel')).id
        }
      });else // clear-channel command ka kaam yahan hota hai.
        if (action === 'clear-channel') await updateRecord(db, row, {
          data: {
            channelId: null
          }
        });else // edit command ka kaam yahan hota hai.
          if (action === 'edit') await updateRecord(db, row, {
            body: text('text')
          });else // rename command ka kaam yahan hota hai.
            if (action === 'rename') await updateRecord(db, row, {
              title: triggerName(text('name'), settings)
            });else if (['enable', 'disable'].includes(action)) await updateRecord(db, row, {
              state: action === 'enable' ? 'active' : 'paused'
            });else throw userError('Unknown custom response action.');
      return say('Custom response updated', 'Saved. Trigger changes refresh automatically.');
    }
    if (group === 'schedule') {
      if (['delivered', 'cancelled'].includes(row.state)) throw userError('This announcement is finished. Create a new one.');
      // edit command ka kaam yahan hota hai.
      if (action === 'template') {
        const embed=await findRecord(db,i.guildId,'embeds',text('template'),i.user.id);
        if(messageTemplateErrors(embed.data.template).length)throw userError('That embed needs fixing before scheduling.');
        await updateRecord(db,row,{data:{template:structuredClone(embed.data.template)}});
      } else if (action === 'edit') await updateRecord(db, row, {
        body: text('text'), data: {template:null}
      });else // pause command ka kaam yahan hota hai.
        if (action === 'pause') await updateRecord(db, row, {
          state: 'paused'
        });else // cancel command ka kaam yahan hota hai.
          if (action === 'cancel') await updateRecord(db, row, {
            state: 'cancelled'
          });else // resume command ka kaam yahan hota hai.
            if (action === 'resume') {
              if (row.state !== 'paused' || new Date(row.due_at).getTime() <= Date.now()) throw userError('Resume requires a paused announcement with a future time. Use reschedule.');
              await updateRecord(db, row, {
                state: 'active'
              });
            } else // reschedule command ka kaam yahan hota hai.
              if (action === 'reschedule') await updateRecord(db, row, {
                state: 'active',
                due_at: new Date(Date.now() + num('minutes') * 60000),
                data: {
                  attempts: 0,
                  error: null
                }
              });else throw userError('Unknown announcement action.');
      return say('Announcement updated', 'Saved. Uncertain deliveries are marked failed for manual review, not automatically resent.');
    }
    // rename command ka kaam yahan hota hai.
    if (action === 'rename') {
      await updateRecord(db, row, {
        title: text('name')
      });
      return say('Snapshot renamed', text('name'));
    }
    throw userError('Command unavailable.');
  });
  services.day7?.invalidate(i.guildId);
  if (result._version) {
    services.settingsCache.invalidate(i.guildId);
    await services.settingsCache.publish?.(i.guildId, result._version).catch(() => {});
    delete result._version;
  }
  return result;
}
export async function scheduleTick(services) {
  const pool = services.database.pool;
  // An interrupted Discord request may have delivered. Do not automatically duplicate it.
  await pool.query("UPDATE community_records SET state='failed',data=data||'{\"error\":\"Delivery interrupted; check the channel before rescheduling.\"}'::jsonb,updated_at=NOW() WHERE category='schedule' AND state='processing' AND updated_at<NOW()-INTERVAL '10 minutes'");
  const claimed = await pool.query("WITH ready AS (SELECT id FROM community_records WHERE category='schedule' AND state='active' AND due_at<=NOW() ORDER BY due_at FOR UPDATE SKIP LOCKED LIMIT 10) UPDATE community_records c SET state='processing',updated_at=NOW() FROM ready WHERE c.id=ready.id RETURNING c.*");
  for (const row of claimed.rows) {
    try {
      const settings = await services.settingsCache.get(row.guild_id),
        catalog = await services.commercialCache.get(),
        policy = policyFor(catalog, settings.plan, 'embeds.announcement-create'),
        override = effectiveOverrides(settings.commands?.['embeds.announcement-create'], policy);
      if (!settings.modules.embeds || override.enabled === false || !(await services.commercialCache.allows(settings.plan, 'embeds.announcement-create'))) {
        await pool.query("UPDATE community_records SET state='paused',updated_at=NOW() WHERE id=$1 AND state='processing'", [row.id]);
        continue;
      }
      const guild = services.client.guilds.cache.get(row.guild_id),
        member = await guild?.members.fetch(row.owner_id),
        channel = await guild?.channels.fetch(row.data.channelId);
      const {
        PermissionFlagsBits
      } = await import('discord.js');
      if (!member?.permissions.has(PermissionFlagsBits.ManageGuild) || override.allowedRoleIds?.length && !override.allowedRoleIds.some(id => member.roles.cache.has(id)) || override.allowedChannelIds?.length && !override.allowedChannelIds.includes(row.data.channelId)) throw new Error('Announcement creator no longer has required access.');
      destination({
        guildId: row.guild_id,
        guild,
        member
      }, channel);
      if(row.data.template && messageTemplateErrors(row.data.template).length)throw new Error('Invalid announcement embed');
      const payload=row.data.template ? applyMessageTemplate({},row.data.template,{username:member.user?.username ?? '',user:`<@${row.owner_id}>`,server:guild.name,channel:`<#${channel.id}>`}) : {content:row.body.slice(0,1900)};
      const sent = await channel.send({
        ...payload,
        allowedMentions: {
          parse: []
        }
      });
      await pool.query("UPDATE community_records SET state='delivered',data=data||$2::jsonb,updated_at=NOW() WHERE id=$1 AND state='processing'", [row.id, JSON.stringify({
        messageId: sent.id
      })]);
    } catch {
      await pool.query("UPDATE community_records SET state='failed',data=data||'{\"error\":\"Delivery could not be confirmed. Check channel and permissions before rescheduling.\"}'::jsonb,updated_at=NOW() WHERE id=$1 AND state='processing'", [row.id]);
    }
  }
}
