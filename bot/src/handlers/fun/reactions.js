/* fun ka reactions handler. Interaction se input leta hai aur result/reply deta hai. */
import { randomInt } from 'node:crypto';
import { state, saveState, say } from '../../utils/content-helpers.js';
import { withRecords } from '../../services/records.js';
import { userError } from '../../utils/discord.js';
const JOKES = ['My calendar is booked, but my code is still pending.', 'The cache said it remembered me. It was lying for 30 seconds.', 'My bot asked for a break. I gave it a line break.', 'The server is not lazy; it is aggressively conserving requests.'];
const DRY = ['The deadline has entered the chat. The tests have left.', 'My backup plan was named final-final-really-final.zip.', 'The progress bar reached 99%. That was its retirement plan.'];
const ROAST = ['Your tabs have formed their own operating system.', 'Your TODO list just asked for an assistant.', 'Your keyboard knows the retry button by heart.'];
const MEMES = ['Me: one tiny change.\nThe dependency tree: family reunion.', 'Brain: sleep.\nMe: just one more CSS pixel.', 'Code works locally.\nLaptop: please do not tell anyone.'];
const category = {
  hit: 'bonk',
  cheer: 'happy'
};
export async function reaction({
  interaction: i,
  settings,
  services
}) {
  const a = i.options.getSubcommand(),
    target = i.options.getUser('member'),
    guild = i.guildId,
    user = i.user.id;
  if (['optin', 'optout'].includes(a)) return withRecords(services.database.pool, guild, 'reactions', async db => {
    const d = await state(db, guild, user, 'reaction-consent');
    d.enabled = a === 'optin';
    await saveState(db, guild, user, 'reaction-consent', d);
    return say(settings, 'Reaction preferences', d.enabled ? 'Targeted reactions enabled. Use /react optout anytime.' : 'Targeted reactions towards you are blocked.');
  });
  if (target && target.id !== user) {
    if (target.bot || !i.options.getMember('member')) throw userError('Choose a human server member.');
    const pref = (await services.database.pool.query("SELECT data FROM prix_member_state WHERE guild_id=$1 AND user_id=$2 AND kind='reaction-consent'", [guild, target.id])).rows[0]?.data;
    if (pref?.enabled === false || ['kiss', 'lick', 'cuddle', 'roast'].includes(a) && pref?.enabled !== true) throw userError('This member has not enabled this reaction. They can use /react optin.');
  }
  if (['jokes', 'dark-joke', 'roast', 'meme'].includes(a)) {
    const rows = a === 'jokes' ? JOKES : a === 'dark-joke' ? DRY : a === 'roast' ? ROAST : MEMES;
    return say(settings, a === 'meme' ? 'Prix original meme' : a, `${target ? '<@' + target.id + '>\n' : ''}${rows[randomInt(rows.length)]}`);
  }
  const embed = say(settings, 'Anime • ' + a, `<@${user}> • ${a}${target ? ' • <@' + target.id + '>' : ''}`).embeds[0];
  try {
    // SFW-only, fixed provider endpoint, no arbitrary URL fetching or NSFW fallbacks.
    const response = await fetch('https://api.waifu.pics/sfw/' + (category[a] || a), {
      redirect: 'error',
      signal: AbortSignal.timeout(5000)
    });
    if (!response.ok) throw new Error('Provider unavailable');
    const data = await response.json(),
      url = new URL(data.url);
    if (url.protocol !== 'https:' || url.username || url.password || url.hostname !== 'i.waifu.pics' || url.href.length > 1000) throw new Error('Unexpected image host');
    embed.setImage(url.href);
    embed.setFooter({
      text: 'Anime reaction • waifu.pics SFW collection'
    });
  } catch {
    embed.addFields({
      name: 'Image unavailable',
      value: 'The anime provider did not respond. Try again later.'
    });
  }
  return {
    embeds: [embed],
    allowedMentions: {
      parse: []
    }
  };
}
