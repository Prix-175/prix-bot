/* automod ka message filter handler. Interaction se input leta hai aur result/reply deta hai. */
import { PermissionFlagsBits } from "discord.js";
const linkPattern = /https?:\/\/|\bwww\.|\b(?:[a-z0-9-]+\.)+(?:com|net|org|gg|io|co|in|xyz|app|dev|me|ru|uk)(?:\b|\/)/i;
const invitePattern = /(?:discord\.gg|discord(?:app)?\.com\/invite)\//i;
export function countEmojis(content) {
  const custom = content.match(/<a?:[A-Za-z0-9_]+:\d+>/g)?.length ?? 0;
  const plain = content.replace(/<a?:[A-Za-z0-9_]+:\d+>/g, '');
  const unicode = plain.match(/\p{Regional_Indicator}{2}|[0-9#*]\uFE0F?\u20E3|\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})?(?:\u200D\p{Extended_Pictographic}(?:\uFE0F|\p{Emoji_Modifier})?)*/gu)?.length ?? 0;
  return custom + unicode;
}
export async function inspectMessage(message, settings) {
  const rule = settings.automod;
  if (!rule?.enabled || !message.guild || !message.member || !message.content) return false;
  if (message.member.permissions.has(PermissionFlagsBits.ManageMessages)) return false;
  if (rule.exemptChannelIds.includes(message.channelId) || rule.exemptRoleIds.some(id => message.member.roles.cache.has(id))) return false;
  const lower = message.content.toLocaleLowerCase("en-IN");
  let reason = "";
  if (rule.blockedWords.some(phrase => phrase && lower.includes(phrase.toLocaleLowerCase("en-IN")))) reason = "blocked phrase";else if (rule.blockInvites && invitePattern.test(message.content)) reason = "Discord invite";else if (rule.blockLinks && linkPattern.test(message.content)) reason = "external link";else if (rule.maxMentions > 0 && message.mentions.users.size + message.mentions.roles.size > rule.maxMentions) reason = "too many mentions";else if (rule.maxEmojis > 0 && countEmojis(message.content) > rule.maxEmojis) reason = "emoji flooding";else if (rule.capsPercentage > 0) {
    const letters = [...message.content].filter(character => /[a-z]/i.test(character));
    const uppercase = letters.filter(character => character === character.toUpperCase()).length;
    if (letters.length >= 8 && uppercase / letters.length * 100 >= rule.capsPercentage) reason = "excessive capitals";
  }
  if (!reason) return false;
  try {
    await message.delete();
  } catch {
    console.warn(JSON.stringify({
      level: "warn",
      event: "automod_delete_denied",
      guildId: message.guildId,
      channelId: message.channelId
    }));
    return true;
  }
  const notice = await message.channel.send({
    content: `<@${message.author.id}>, your message was removed by AutoMod (${reason}).`,
    allowedMentions: {
      users: [message.author.id]
    }
  }).catch(() => null);
  if (notice) setTimeout(() => void notice.delete().catch(() => {}), 5_000).unref();
  console.log(JSON.stringify({
    level: "info",
    event: "automod_action",
    guildId: message.guildId,
    userId: message.author.id,
    rule: reason
  }));
  return true;
}
