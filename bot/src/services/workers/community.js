import {recordRef} from "../records.js";
import {destination} from "../../utils/record-helpers.js";
/* community: timers aur Discord events par background kaam chalata hai. */
import { Events, PermissionFlagsBits } from "discord.js";
import { levelFor, welcomePayload } from "../../handlers/shared/community-settings.js";
const safeRole = role => role && !role.managed && !role.permissions.has(PermissionFlagsBits.Administrator, false) && ![PermissionFlagsBits.ManageRoles, PermissionFlagsBits.ManageGuild, PermissionFlagsBits.BanMembers, PermissionFlagsBits.KickMembers, PermissionFlagsBits.ModerateMembers, PermissionFlagsBits.ManageChannels, PermissionFlagsBits.ManageWebhooks].some(bit => role.permissions.has(bit, false));
export function startCommunityWorkers(services, {
  schedule = true
} = {}) {
  const {
    client,
    database: {
      pool
    },
    settingsCache,
    commercialCache
  } = services;
  let busy = false,
    closing = false,
    lastPrune = 0;
  const logFailure = error => console.warn(JSON.stringify({
    level: "warn",
    event: "community_worker",
    message: error.message
  }));
  const allowed = async (settings, category) => settings.modules[category] && (await commercialCache.allows(settings.plan, category + ".enable"));
  async function sendEvent(guild, action, target, metadata = {}) {
    const settings = await settingsCache.get(guild.id),
      c = settings.community.logging;
    if (!c.enabled || !settings.modules.logging || !c.events.includes(action) || !(await allowed(settings, "logging"))) return;
    await pool.query("INSERT INTO community_events(guild_id,action,target_id,metadata) VALUES($1,$2,$3,$4)", [guild.id, action, target, JSON.stringify(metadata)]);
    if (c.channelId) {
      const channel = await guild.channels.fetch(c.channelId).catch(() => null);
      if (channel?.isTextBased()) await channel.send({
        content: action + " • ID: " + target,
        allowedMentions: {
          parse: []
        }
      }).catch(logFailure);
    }
  }
  const event = (name, fn) => client.on(name, (...args) => {
    void fn(...args).catch(logFailure);
  });
  event(Events.GuildMemberAdd, async member => {
    await sendEvent(member.guild, "member_join", member.id);
    const settings = await settingsCache.get(member.guild.id),
      c = settings.community.welcome;
    if (!c.enabled || !(await allowed(settings, "welcome"))) return;
    const channel = await member.guild.channels.fetch(c.channelId).catch(() => null);
    if (channel?.isTextBased()) await channel.send(welcomePayload(settings, member)).catch(logFailure);
    if (c.dm) await member.send(welcomePayload(settings, member)).catch(() => {});
    for (const id of c.roleIds) {
      const role = await member.guild.roles.fetch(id).catch(() => null);
      if (safeRole(role) && role.editable) await member.roles.add(role, "Prix welcome role").catch(logFailure);
    }
  });
  event(Events.GuildMemberRemove, member => sendEvent(member.guild, "member_leave", member.id));
  event(Events.GuildRoleCreate, role => sendEvent(role.guild, "role_create", role.id));
  event(Events.GuildRoleDelete, role => sendEvent(role.guild, "role_delete", role.id));
  event(Events.ChannelCreate, channel => channel.guild ? sendEvent(channel.guild, "channel_create", channel.id) : Promise.resolve());
  event(Events.ChannelDelete, channel => channel.guild ? sendEvent(channel.guild, "channel_delete", channel.id) : Promise.resolve());
  event(Events.MessageDelete, message => message.guild ? sendEvent(message.guild, "message_delete", message.id, {
    channelId: message.channelId
  }) : Promise.resolve());
  async function tick() {
    if (busy || closing) return;
    busy = true;
    try {
      // An interrupted send may already have arrived. Avoid duplicate reminders after a crash.
      await pool.query("UPDATE community_records SET state='failed',data=data||'{\"deliveryError\":\"Delivery interrupted. Check the channel before rescheduling.\"}'::jsonb WHERE category='reminders' AND state='processing' AND updated_at<NOW()-INTERVAL '10 minutes'");
      const due = await pool.query("WITH ready AS (SELECT id FROM community_records WHERE category='reminders' AND state='active' AND due_at<=NOW() ORDER BY due_at FOR UPDATE SKIP LOCKED LIMIT 20) UPDATE community_records c SET state='processing',updated_at=NOW() FROM ready WHERE c.id=ready.id RETURNING c.*");
      for (const row of due.rows) {
        try {
          const settings = await settingsCache.get(row.guild_id);
          if (!settings.modules.reminders || settings.commands?.["reminders.add"]?.enabled === false || !(await commercialCache.allows(settings.plan, "reminders.add"))) {
            await pool.query("UPDATE community_records SET state='paused',updated_at=NOW() WHERE id=$1 AND state='processing'", [row.id]);
            continue;
          }
          const guild = client.guilds.cache.get(row.guild_id),
            member = await guild?.members.fetch(row.owner_id);
          if (!member) throw new Error("Member is no longer in this server.");
          const channel=await guild.channels.fetch(row.data.channelId);
          destination({guildId:row.guild_id,guild,member},channel);
          await channel.send({
            content: `⏰ <@${row.owner_id}> · Reminder ${recordRef(row)}\n${row.body}`.slice(0,2000),
            allowedMentions: {
              parse: [], users: [row.owner_id]
            }
          });
          await pool.query("UPDATE community_records SET state='delivered',updated_at=NOW() WHERE id=$1 AND state='processing'", [row.id]);
        } catch {
          await pool.query("UPDATE community_records SET state='failed',data=data||'{\"deliveryError\":\"Delivery failed. Check channel access and use reschedule.\"}'::jsonb,updated_at=NOW() WHERE id=$1 AND state='processing'", [row.id]);
        }
      }
      if (Date.now() - lastPrune > 3600000) {
        await pool.query("DELETE FROM command_daily_usage WHERE day<CURRENT_DATE-INTERVAL '32 days'");
        await pool.query("DELETE FROM community_events e USING guild_settings g WHERE e.guild_id=g.guild_id AND e.created_at<NOW()-(LEAST(365,GREATEST(1,COALESCE((g.settings->'community'->'logging'->>'retentionDays')::int,30))) * INTERVAL '1 day')");
        await pool.query("DELETE FROM community_records WHERE category='reminders' AND state IN ('delivered','failed','cancelled') AND updated_at<NOW()-INTERVAL '90 days'");
        await pool.query("DELETE FROM billing_test_orders WHERE created_at<NOW()-INTERVAL '30 days'");
        lastPrune = Date.now();
      }
    } catch (error) {
      logFailure(error);
    } finally {
      busy = false;
    }
  }
  const timer = schedule ? setInterval(() => void tick(), 15000) : null;
  timer?.unref();
  if (schedule) void tick();
  return {
    runOnce: tick,
    async award(message, settings) {
      const c = settings.community.levels;
      if (!services.config.ENABLE_MESSAGE_FEATURES || !c.enabled || message.content.startsWith(settings.prefix) || !(await allowed(settings, "levels"))) return;
      const result = await pool.query("INSERT INTO member_xp(guild_id,user_id,xp,last_award) VALUES($1,$2,$3,NOW()) ON CONFLICT(guild_id,user_id) DO UPDATE SET xp=LEAST(1000000000,member_xp.xp+$3),last_award=NOW() WHERE member_xp.last_award<=NOW()-($4 * INTERVAL '1 second') RETURNING xp", [message.guildId, message.author.id, c.xpRate, c.cooldown]);
      if (!result.rowCount) return;
      const xp = Number(result.rows[0].xp),
        level = levelFor(xp);
      if (level <= levelFor(Math.max(0, xp - c.xpRate))) return;
      for (const reward of c.rewards.filter(r => r.level <= level)) {
        const role = await message.guild.roles.fetch(reward.roleId).catch(() => null);
        if (safeRole(role) && role.editable) await message.member.roles.add(role, "Prix level reward").catch(logFailure);
      }
      if (c.channelId) {
        const channel = await message.guild.channels.fetch(c.channelId).catch(() => null);
        if (channel?.isTextBased()) await channel.send({
          content: "<@" + message.author.id + "> reached level **" + level + "**!",
          allowedMentions: {
            parse: []
          }
        }).catch(logFailure);
      }
    },
    async close() {
      closing = true;
      clearInterval(timer);
    }
  };
}
