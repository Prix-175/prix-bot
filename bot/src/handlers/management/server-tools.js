/* management ka server tools handler. Interaction se input leta hai aur result/reply deta hai. */
import { ChannelType, PermissionFlagsBits } from 'discord.js';
import { userError, auditAction, cleanChannelName } from '../../utils/discord.js';
import { text, num, say } from '../../utils/content-helpers.js';
export async function managementCommands({
  interaction: i,
  settings,
  services,
  requestId
}) {
  const a = i.options.getSubcommand(),
    g = i.guild,
    c = i.options.getChannel('channel'),
    reason = `Prix ${a} by ${i.user.id}`;
  const visible = c => c?.permissionsFor(i.member)?.has(PermissionFlagsBits.ViewChannel);
  const read = ['emojis', 'stickers', 'channel-info', 'categories', 'threads', 'permissions', 'boost-capacity'];
  if (read.includes(a)) {
    // emojis command ka kaam yahan hota hai.
    if (a === 'emojis') return say(settings, 'Custom emojis', g.emojis.cache.map(e => `${e.name} • ${e.id}`).slice(0, 50).join('\n'));
    // stickers command ka kaam yahan hota hai.
    if (a === 'stickers') return say(settings, 'Stickers', (await g.stickers.fetch()).map(s => `${s.name} • ${s.id}`).slice(0, 50).join('\n'));
    if (a === 'categories' || a === 'threads') return say(settings, a, g.channels.cache.filter(c => visible(c) && (a === 'categories' ? c.type === ChannelType.GuildCategory : c.isThread())).map(c => `${c.name} • ${c.id}`).slice(0, 50).join('\n'));
    // boost-capacity command ka kaam yahan hota hai.
    if (a === 'boost-capacity') return say(settings, 'Server media capacity', `Boost tier: ${g.premiumTier}\nBoosts: ${g.premiumSubscriptionCount || 0}\nMaximum bitrate: ${g.maximumBitrate / 1000} kbps`);
    if (!visible(c)) throw userError('Channel unavailable.');
    return say(settings, c.name, a === 'permissions' ? c.permissionsFor(i.member).toArray().join(', ') : `ID: ${c.id}\nType: ${c.type}\nTopic: ${c.topic || '—'}\nSlowmode: ${c.rateLimitPerUser ?? '—'}\nParent: ${c.parentId || '—'}`);
  }
  let result;
  const p = a.startsWith('thread-') && a !== 'thread-create' ? PermissionFlagsBits.ManageThreads : a.startsWith('invite') ? a === 'invite-create' ? PermissionFlagsBits.CreateInstantInvite : PermissionFlagsBits.ManageGuild : PermissionFlagsBits.ManageChannels;
  if (!i.memberPermissions.has(p) || !g.members.me.permissions.has(p)) throw userError('You and Prix need the required management permission.');
  if (c && (!visible(c) || !c.permissionsFor(g.members.me)?.has(PermissionFlagsBits.ViewChannel))) throw userError('Channel unavailable.');
  if (c && !a.startsWith('invite') && (!c.permissionsFor(i.member)?.has(p) || !c.permissionsFor(g.members.me)?.has(p))) throw userError('Channel permissions deny this management action.');
  if (['channel-create', 'category-create', 'voice-create'].includes(a)) {
    result = await g.channels.create({
      name: cleanChannelName(text(i, 'name')),
      type: {
        'channel-create': ChannelType.GuildText,
        'category-create': ChannelType.GuildCategory,
        'voice-create': ChannelType.GuildVoice
      }[a],
      reason
    });
  } else // invites command ka kaam yahan hota hai.
    if (a === 'invites') {
      const values = await g.invites.fetch();
      return say(settings, 'Server invites', values.map(v => `${v.code} • uses ${v.uses ?? 0}`).slice(0, 30).join('\n'));
    } else // invite-create command ka kaam yahan hota hai.
      if (a === 'invite-create') result = await c.createInvite({
        maxAge: 86400,
        maxUses: 10,
        unique: true,
        reason
      });else // invite-revoke command ka kaam yahan hota hai.
        if (a === 'invite-revoke') {
          const invites = await g.invites.fetch(),
            v = invites.get(text(i, 'code'));
          if (!v) throw userError('Invite not found in this server.');
          result = await v.delete(reason);
        } else // channel-delete command ka kaam yahan hota hai.
          if (a === 'channel-delete') {
            if (i.options.getBoolean('confirm') !== true) throw userError('Channel deletion requires confirm:true.');
            if (c.id === i.channelId) throw userError('Run this command from a different channel.');
            if (c.type === ChannelType.GuildCategory && c.children.cache.size) throw userError('Move channels out of this category first.');
            result = await c.delete(reason);
          } else // channel-rename command ka kaam yahan hota hai.
            if (a === 'channel-rename') result = await c.setName(text(i, 'name').slice(0, 100), reason);else // channel-topic command ka kaam yahan hota hai.
              if (a === 'channel-topic') {
                if (![ChannelType.GuildText, ChannelType.GuildAnnouncement].includes(c.type)) throw userError('Choose a text or announcement channel.');
                result = await c.setTopic(text(i, 'text').slice(0, 1024), reason);
              } else // channel-move command ka kaam yahan hota hai.
                if (a === 'channel-move') {
                  const parent = await g.channels.fetch(text(i, 'category-id')).catch(() => null);
                  if (parent?.type !== ChannelType.GuildCategory || !visible(parent)) throw userError('Use a category ID you can view.');
                  if (c.isThread() || c.type === ChannelType.GuildCategory) throw userError('Choose an ordinary channel.');
                  result = await c.setParent(parent, {
                    lockPermissions: false,
                    reason
                  });
                } else // slowmode command ka kaam yahan hota hai.
                  if (a === 'slowmode') {
                    if (typeof c.setRateLimitPerUser !== 'function') throw userError('This channel does not support slowmode.');
                    result = await c.setRateLimitPerUser(num(i, 'seconds'), reason);
                  } else if (a === 'voice-limit' || a === 'voice-bitrate') {
                    if (c.type !== ChannelType.GuildVoice) throw userError('Choose a voice channel.');
                    if (a === 'voice-bitrate' && num(i, 'kbps') * 1000 > g.maximumBitrate) throw userError('This bitrate exceeds your server boost limit.');
                    result = a === 'voice-limit' ? await c.setUserLimit(num(i, 'limit'), reason) : await c.setBitrate(num(i, 'kbps') * 1000, reason);
                  } else // thread-create command ka kaam yahan hota hai.
                    if (a === 'thread-create') {
                      if (!c.threads || ![ChannelType.GuildText, ChannelType.GuildAnnouncement].includes(c.type)) throw userError('Choose a text channel that supports threads.');
                      result = await c.threads.create({
                        name: text(i, 'name').slice(0, 100),
                        autoArchiveDuration: 1440,
                        reason
                      });
                    } else if (a.startsWith('thread-')) {
                      if (!c.isThread()) throw userError('Choose a thread.');
                      result = ['thread-archive', 'thread-unarchive'].includes(a) ? await c.setArchived(a === 'thread-archive', reason) : await c.setLocked(a === 'thread-lock', reason);
                    } else throw userError('Unknown management action.');
  await auditAction(services.database.pool, {
    guildId: g.id,
    actorId: i.user.id,
    action: 'MANAGEMENT_' + a.toUpperCase(),
    targetType: 'CHANNEL',
    targetId: result?.id || c?.id || null,
    requestId
  });
  return say(settings, 'Server updated', `${a}: ${a === 'invite-create' ? result.url : result?.name || result?.code || 'Done'}`);
}
