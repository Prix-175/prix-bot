// Small staff-controlled message packs. Jobs stop on restart; nothing is sent to DMs.
import { randomUUID } from 'node:crypto';
import { setTimeout as sleep } from 'node:timers/promises';
import { PermissionFlagsBits as P } from 'discord.js';
import { userError } from '../utils/discord.js';

export function validatePack({text, count = 3, interval = 5}) {
  if (typeof text !== 'string' || !text.trim() || text.length > 500) throw userError('Provide text between 1 and 500 characters.');
  if (!Number.isInteger(count) || count < 1 || count > 5) throw userError('Use between 1 and 5 messages.');
  if (!Number.isInteger(interval) || interval < 5 || interval > 30) throw userError('Use an interval between 5 and 30 seconds.');
  return {text:text.trim(), count, interval};
}

export function createChatPacks(services, {wait = sleep, now = Date.now} = {}) {
  const jobs = new Map(), cooldowns = new Map();
  let closing = false;
  async function checkStaff(i) {
    if (!i.guild || !i.channel || i.channel.isThread?.() || !i.channel.isTextBased?.()) throw userError('Use this in a server text channel, outside a thread.');
    // Fetch again so a removed moderator role cannot keep an existing job running.
    const member = await i.guild.members.fetch({user:i.user.id,force:true});
    const perms = i.channel.permissionsFor(member);
    if (!perms?.has(P.ManageMessages) || !perms.has(P.ViewChannel) || !perms.has(P.SendMessages)) throw userError('You need Manage Messages, View Channel and Send Messages here.');
    return member;
  }
  async function checkSending(i) {
    await checkStaff(i);
    const me = await i.guild.members.fetchMe();
    const perms = i.channel.permissionsFor(me);
    if (!perms?.has(P.ViewChannel) || !perms.has(P.SendMessages)) throw userError('Prix needs View Channel and Send Messages here.');
    const settings = await services.settingsCache.get(i.guildId);
    if (!settings.modules.moderation || settings.commands?.['moderation.chatpack']?.enabled === false) throw userError('Chat packer is disabled in this server.');
  }
  async function audit(i, action, metadata) {
    await services.database.pool.query('INSERT INTO audit_events (guild_id,actor_id,action,target_type,target_id,request_id,metadata) VALUES ($1,$2,$3,$4,$5,$6,$7::jsonb)',
      [i.guildId,i.user.id,action,'CHANNEL',i.channelId,randomUUID(),JSON.stringify(metadata)]);
  }
  function controls(id) {
    return [{type:1,components:[{type:2,style:4,label:'Stop chat pack',custom_id:'prix:chatpack:stop:'+id}]}];
  }
  async function deliver(i, job, pack) {
    let status = 'Complete';
    try {
      for (let n = 0; n < pack.count; n++) {
        // A delay before every post leaves time to press Stop before the first one.
        await wait(pack.interval * 1000, undefined, {signal:job.controller.signal});
        if (job.controller.signal.aborted) break;
        await checkSending(i);
        if (job.controller.signal.aborted) break;
        await i.channel.send({content:pack.text,allowedMentions:{parse:[],users:[],roles:[],repliedUser:false}});
        job.sent++;
      }
      if (job.controller.signal.aborted) status = 'Stopped';
    } catch (error) {
      status = job.controller.signal.aborted ? 'Stopped' : 'Stopped: delivery or permissions check failed';
      if (!job.controller.signal.aborted) console.warn(JSON.stringify({event:'chat_pack_failed',guildId:i.guildId,code:error.code ?? 'DELIVERY_FAILED'}));
    } finally {
      // Hold the guild lock until the active send settles, even after Stop is pressed.
      if (jobs.get(i.guildId) === job) jobs.delete(i.guildId);
      cooldowns.set(i.guildId,now()+60_000);
      await audit(i,'CHAT_PACK_FINISHED',{jobId:job.id,sent:job.sent,status}).catch(()=>{});
      await i.editReply({content:`Chat pack: ${status}. ${job.sent}/${pack.count} messages sent.`,embeds:[],components:[],allowedMentions:{parse:[]}}).catch(()=>{});
    }
  }
  const replyToStop = (i, content) => i.deferred ? i.editReply({content}) : i.reply({content,ephemeral:true});
  async function stop(i, expectedId) {
    await checkStaff(i);
    const job = jobs.get(i.guildId);
    if (!job || (expectedId && expectedId !== job.id)) return replyToStop(i,'That chat pack has already ended.');
    job.controller.abort();
    await audit(i,'CHAT_PACK_STOP_REQUESTED',{jobId:job.id}).catch(()=>{});
    return replyToStop(i,'Stopping the chat pack. A message already being sent may still arrive.');
  }
  return {
    async execute(i) {
      const action = i.options.getString('action') ?? 'start';
      if (action === 'stop') return stop(i);
      if (action !== 'start') throw userError('Choose start or stop.');
      const pack = validatePack({text:i.options.getString('text'),count:i.options.getInteger('count') ?? 3,interval:i.options.getInteger('interval') ?? 5});
      if (closing) throw userError('Prix is restarting. Try again shortly.');
      await checkSending(i);
      if (closing) throw userError("Prix is restarting. Try again shortly.");
      for (const [key, expiry] of cooldowns) if (expiry <= now()) cooldowns.delete(key);
      if (jobs.has(i.guildId)) throw userError('A chat pack is already active in this server. Use action:stop first.');
      if ((cooldowns.get(i.guildId) ?? 0) > now()) throw userError('Wait 60 seconds after the previous pack ends.');
      if (jobs.size >= 20) throw userError('Chat packer is busy. Try again shortly.');
      const job = {id:randomUUID(),controller:new AbortController(),sent:0,done:null};
      jobs.set(i.guildId,job);
      try {
        await audit(i,'CHAT_PACK_STARTED',{jobId:job.id,count:pack.count,interval:pack.interval});
        if (job.controller.signal.aborted) throw userError('Prix is restarting.');
        await i.reply({content:`Chat pack scheduled: ${pack.count} messages, ${pack.interval}s apart, in this channel. Mentions will not notify anyone.`,ephemeral:true,components:controls(job.id),allowedMentions:{parse:[]}});
        job.done = deliver(i,job,pack);
      } catch (error) { jobs.delete(i.guildId); throw error; }
    },
    async handleButton(i) {
      const prefix = 'prix:chatpack:stop:';
      if (!i.customId?.startsWith(prefix)) return false;
      await i.deferReply({flags:64});
      await stop(i,i.customId.slice(prefix.length));
      return true;
    },
    async close() {
      closing = true;
      for (const job of jobs.values()) job.controller.abort();
      await Promise.allSettled([...jobs.values()].map(job=>job.done));
    }
  };
}
