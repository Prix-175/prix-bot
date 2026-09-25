import { recordRef } from "../services/records.js";
/* content helpers: kai commands me use hone wale chhote common helpers. */
import { AttachmentBuilder, PermissionFlagsBits } from 'discord.js';
import { baseEmbed, userError } from './discord.js';
export const text = (i, n) => i.options.getString(n);
export const num = (i, n) => i.options.getInteger(n);
export const upload = (data, name) => ({
  files: [new AttachmentBuilder(Buffer.from(JSON.stringify(data, null, 2)), {
    name: name + '.json'
  })],
  ephemeral: true
});
export const say = (settings, title, description) => ({
  embeds: [baseEmbed(settings, title, String(description || 'No entries yet.'))],
  ephemeral: true
});
export const list = rows => rows.slice(0, 15).map(r => `**${r.title}** • ${r.state}\n${recordRef(r)}`).join('\n\n');
export const staff = i => i.memberPermissions?.has(PermissionFlagsBits.ManageGuild);
export function isoDate(value) {
  if (!/T.*(?:Z|[+-]\d\d:\d\d)$/.test(value ?? '')) throw userError('Use an ISO date with timezone, for example 2026-09-27T18:30:00+05:30.');
  const d = new Date(value);
  if (!Number.isFinite(d.valueOf())) throw userError('Invalid date.');
  return d;
}
export function https(value) {
  let u;
  try {
    u = new URL(value);
  } catch {
    throw userError('Enter a valid HTTPS URL.');
  }
  if (u.protocol !== 'https:' || u.username || u.password || u.href.length > 1000) throw userError('Use an HTTPS URL without credentials.');
  return u.href;
}
export function hex(value) {
  if (!/^#[0-9a-f]{6}$/i.test(value ?? '')) throw userError('Use a six-digit HEX value such as #7955ef.');
  return value;
}
export async function state(db, guild, user, kind) {
  await db.query('INSERT INTO prix_member_state(guild_id,user_id,kind) VALUES($1,$2,$3) ON CONFLICT DO NOTHING', [guild, user, kind]);
  return (await db.query('SELECT data FROM prix_member_state WHERE guild_id=$1 AND user_id=$2 AND kind=$3 FOR UPDATE', [guild, user, kind])).rows[0].data;
}
export const saveState = (db, guild, user, kind, data) => db.query('UPDATE prix_member_state SET data=$4::jsonb,updated_at=NOW() WHERE guild_id=$1 AND user_id=$2 AND kind=$3', [guild, user, kind, JSON.stringify(data)]);
export async function sendChannel(i, channel, payload) {
  if (!channel?.isTextBased() || channel.guildId !== i.guildId || !channel.permissionsFor(i.member)?.has([PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages]) || !channel.permissionsFor(i.guild.members.me)?.has([PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.EmbedLinks])) throw userError('You and Prix need access, Send Messages and Prix needs Embed Links in that channel.');
  return channel.send({
    ...payload,
    allowedMentions: {
      parse: []
    }
  });
}
