/* utility ka tools handler. Interaction se input leta hai aur result/reply deta hai. */
import { PermissionFlagsBits } from 'discord.js';
import { say } from '../../utils/content-helpers.js';
import { userError } from '../../utils/discord.js';
export async function utility({
  interaction: i,
  settings
}) {
  const a = i.options.getSubcommand(),
    get = n => i.options.getString(n),
    now = new Date(),
    zone = get('zone') || settings.timezone || 'Asia/Kolkata',
    out = (title, body) => say(settings, title, body);
  if (['date', 'day', 'timezone'].includes(a)) {
    try {
      return out('Date & time', new Intl.DateTimeFormat('en-IN', {
        timeZone: zone,
        ...(a === 'day' ? {
          weekday: 'long'
        } : a === 'date' ? {
          dateStyle: 'full'
        } : {
          dateStyle: 'full',
          timeStyle: 'long'
        })
      }).format(now));
    } catch {
      throw userError('Use an IANA timezone such as Asia/Kolkata.');
    }
  }
  // timezones command ka kaam yahan hota hai.
  if (a === 'timezones') {
    const query = (get('search') || '').toLowerCase(),
      page = i.options.getInteger('page') || 1;
    return out('Timezones', Intl.supportedValuesOf('timeZone').filter(z => z.toLowerCase().includes(query)).slice((page - 1) * 30, page * 30).join('\n'));
  }
  // calendar command ka kaam yahan hota hai.
  if (a === 'calendar') {
    const y = i.options.getInteger('year'),
      m = i.options.getInteger('month'),
      start = new Date(Date.UTC(y, m - 1, 1)).getUTCDay(),
      days = new Date(Date.UTC(y, m, 0)).getUTCDate();
    const cells = [...Array(start).fill('  '), ...Array.from({
        length: days
      }, (_, j) => String(j + 1).padStart(2, ' '))],
      rows = [];
    for (let j = 0; j < cells.length; j += 7) rows.push(cells.slice(j, j + 7).join(' '));
    return out(`Calendar ${y}-${m}`, '```\nSu Mo Tu We Th Fr Sa\n' + rows.join('\n') + '\n```');
  }
  // countdown command ka kaam yahan hota hai.
  if (a === 'countdown') {
    const input = get('date');
    if (!/T.*(?:Z|[+-]\d\d:\d\d)$/.test(input)) throw userError('Use ISO with timezone, for example 2026-09-27T18:00:00+05:30.');
    const date = new Date(input);
    if (!Number.isFinite(+date)) throw userError('Invalid date.');
    return out('Countdown', `<t:${Math.floor(+date / 1000)}:F> • <t:${Math.floor(+date / 1000)}:R>`);
  }
  // google command ka kaam yahan hota hai.
  if (a === 'google') return out('Google search', `[Open search results](https://www.google.com/search?q=${encodeURIComponent(get('query'))})`);
  // mail command ka kaam yahan hota hai.
  if (a === 'mail') {
    const to = get('to');
    if (!/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9.-]+\.[a-z]{2,}$/i.test(to) || to.length > 254) throw userError('Enter one valid email address.');
    const uri = `mailto:${encodeURIComponent(to)}?subject=${encodeURIComponent(get('subject'))}&body=${encodeURIComponent(get('body') || '')}`;
    return {
      content: `Email draft (nothing sent):\n<${uri}>`,
      allowedMentions: {
        parse: []
      }
    };
  }
  if (['nickname', 'nickname-reset'].includes(a)) {
    if (!i.memberPermissions?.has(PermissionFlagsBits.ChangeNickname)) throw userError('You need Change Nickname permission.');
    const member = await i.guild.members.fetch(i.user.id);
    if (!member.manageable) throw userError('Prix cannot change your nickname; check role hierarchy.');
    const name = a === 'nickname' ? get('name') : null;
    if (name && name.length > 32) throw userError('Nickname maximum: 32 characters.');
    await member.setNickname(name, 'Member requested own nickname change');
    return out('Nickname updated', name || 'Reset to your Discord name.');
  }
  throw userError('Unknown utility.');
}
