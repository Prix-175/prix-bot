import { destination } from "../../utils/record-helpers.js";
import { recordRef } from "../../services/records.js";
/* Social, arcade aur extra utility commands ka code. action se command choose hota hai. */
import { randomInt } from 'node:crypto';
import { PermissionFlagsBits } from 'discord.js';
import { DAY10_CATALOG } from '../../../../shared/src/catalog/extras.js';
import { buildGroupedCommand } from '../routing/group-builder.js';
import { userError, baseEmbed } from '../../utils/discord.js';
import { rolePermissions } from '../../utils/role-permissions.js';
import { withRecords, createRecord } from '../../services/records.js';
import { evaluateArithmetic } from '../../utils/math-expression.js';
const groups = {
  social: 'fun',
  arcade: 'games',
  extra: 'utility'
};
const colors = ['#7955ef', '#3b82f6', '#14b8a6', '#ec4899'];
const facts = ['Octopuses have three hearts.', 'A day on Venus is longer than its year.', 'Honey can remain stable for a very long time when sealed.', 'Bananas are berries in botanical terms.', 'The first computer bug was a real moth found in a relay.'];
const banners = ['https://dummyimage.com/1200x400/17152f/b9a5ff&text=PRIX+NIGHT', 'https://dummyimage.com/1200x400/10253c/72d8ff&text=PRIX+ORBIT', 'https://dummyimage.com/1200x400/241434/f7a7ff&text=PRIX+NEBULA'];
const pfps = ['https://dummyimage.com/512x512/7955ef/ffffff&text=P', 'https://dummyimage.com/512x512/2563eb/ffffff&text=PX', 'https://dummyimage.com/512x512/0f766e/ffffff&text=PR'];
const choices = ['It is looking good.', 'Ask again after a snack.', 'Probably, but test it first.', 'The answer is hiding in the logs.', 'Signs point to maybe.'];
const words = ['orbit', 'nebula', 'lantern', 'pixel', 'galaxy', 'comet', 'cipher', 'rocket'];
const cleanTarget = i => {
  const u = i.options.getUser('member');
  return u?.id && u.id !== i.user.id ? `<@${u.id}> ` : '';
};
const txt = (i, n) => i.options.getString(n);
async function weather(city) {
  const g = await fetch(`https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(city)}&count=1&language=en&format=json`, {
    redirect: 'error',
    signal: AbortSignal.timeout(5000)
  });
  if (!g.ok) throw new Error();
  const place = (await g.json()).results?.[0];
  if (!place) throw userError('City not found.');
  const w = await fetch(`https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,relative_humidity_2m,weather_code,wind_speed_10m&timezone=auto`, {
    redirect: 'error',
    signal: AbortSignal.timeout(5000)
  });
  if (!w.ok) throw new Error();
  const c = (await w.json()).current;
  return `${place.name}, ${place.country_code ?? ''}\nTemperature: ${c.temperature_2m}°C\nHumidity: ${c.relative_humidity_2m}%\nWind: ${c.wind_speed_10m} km/h\nWeather code: ${c.weather_code}`;
}
function pick(a) {
  return a[randomInt(a.length)];
}
async function day10(context) {
  const {
      interaction: i,
      settings,
      services
    } = context,
    a = i.options.getSubcommand(),
    category = i.commandName === 'social' ? 'fun' : i.commandName === 'arcade' ? 'games' : 'utility';
  const def = DAY10_CATALOG.find(c => c.command === i.commandName && c.subcommand === a);
  if (!def) throw userError('Command unavailable.');
  if (!i.deferred && !i.replied) await i.deferReply({
    ephemeral: false
  });
  if (i.commandName === 'social') {
    // facts command ka kaam yahan hota hai.
    if (a === 'facts') return i.editReply({
      embeds: [baseEmbed(settings, 'Prix fact', pick(facts))]
    });
    // 8ball command ka kaam yahan hota hai.
    if (a === '8ball') return i.editReply({
      embeds: [baseEmbed(settings, 'Magic 8 ball', pick(choices))]
    });
    // ratewaifu command ka kaam yahan hota hai.
    if (a === 'ratewaifu') return i.editReply({
      embeds: [baseEmbed(settings, 'Fictional fan score', `${txt(i, 'character')} scores **${randomInt(55, 101)}%** in this playful random meter.`)]
    });
    // howsimp command ka kaam yahan hota hai.
    if (a === 'howsimp') return i.editReply({
      content: `${cleanTarget(i)}fan-energy reading: **${randomInt(1, 101)}%**. This is a random joke, not a judgement.`
    });
    // howgay command ka kaam yahan hota hai.
    if (a === 'howgay') return i.editReply({
      content: `🌈 Your random rainbow meter: **${randomInt(1, 101)}%**. It does not infer anyone’s sexuality.`
    });
    // pickup command ka kaam yahan hota hai.
    if (a === 'pickup') return i.editReply({
      content: pick(['Are you a clean deploy? Because you just improved the whole channel.', 'I would cache this conversation, but it is already memorable.', 'Are you the missing semicolon? Everything works when you arrive.'])
    });
    // random-banner command ka kaam yahan hota hai.
    if (a === 'random-banner') return i.editReply({
      embeds: [baseEmbed(settings, 'Prix random banner', 'A generated preview for your server.').setImage(pick(banners))]
    });
    // random-pfp command ka kaam yahan hota hai.
    if (a === 'random-pfp') return i.editReply({
      embeds: [baseEmbed(settings, 'Prix random PFP', 'A generated avatar preview.').setThumbnail(pick(pfps))]
    });
    const reaction = {
      kill: 'anime action',
      shoot: 'anime laser-tag',
      pat: 'anime pat'
    }[a];
    if (reaction) return i.editReply({
      content: `${cleanTarget(i)}✨ SFW ${reaction} reaction — no graphic content.`
    });
  }
  if (i.commandName === 'arcade') {
    // coinflip command ka kaam yahan hota hai.
    if (a === 'coinflip') return i.editReply({
      content: `🪙 **${pick(['Heads', 'Tails'])}** — no bets or points.`
    });
    // truth-dare command ka kaam yahan hota hai.
    if (a === 'truth-dare') {
      const kind = txt(i, 'kind') || pick(['truth', 'dare']);
      const q = kind === 'truth' ? pick(['What is a skill you want to learn?', 'Which game do you replay most?', 'What makes a server feel welcoming?']) : pick(['Describe your day using three emojis.', 'Type a tongue twister once.', 'Compliment the next helpful person you see.']);
      return i.editReply({
        embeds: [baseEmbed(settings, kind === 'truth' ? 'Truth' : 'Dare', q)]
      });
    }
    // quiz command ka kaam yahan hota hai.
    if (a === 'quiz') return i.editReply({
      embeds: [baseEmbed(settings, 'Quick quiz', pick(['Which planet is known as the Red Planet? Answer: Mars.', 'How many sides does a hexagon have? Answer: 6.', 'What does CPU stand for? Answer: Central Processing Unit.']))]
    });
    // unscramble command ka kaam yahan hota hai.
    if (a === 'unscramble') {
      const w = pick(words);
      return i.editReply({
        content: `🔤 Unscramble: **${w.split('').sort(() => Math.random() - .5).join('')}**`
      });
    }
    // wordle command ka kaam yahan hota hai.
    if (a === 'wordle') throw userError('Wordle is still in development. Try /play word.');
    // word-chain command ka kaam yahan hota hai.
    if (a === 'word-chain') return i.editReply({
      content: '🔗 Word chain: start with a word; the next player must begin with its last letter. No score or wager.'
    });
    // match-challenge command ka kaam yahan hota hai.
    if (a === 'match-challenge') throw userError('Match Challenge is still in development. Try /play trivia.');
    // connect4 command ka kaam yahan hota hai.
    if (a === 'connect4') throw userError('Connect 4 is still in development. Try /play xo.');
  }
  if (i.commandName === 'extra') {
    // calc command ka kaam yahan hota hai.
    if (a === 'calc') {
      let value;
      try {
        value = evaluateArithmetic(txt(i, 'expression'));
      } catch {
        throw userError('Use only safe arithmetic numbers and + - * / % parentheses.');
      }
      return i.editReply({
        content: `🧮 Result: **${value}**`
      });
    }
    // translate command ka kaam yahan hota hai.
    if (a === 'translate') {
      const q = encodeURIComponent(txt(i, 'text').slice(0, 500)),
        from = txt(i, 'from').slice(0, 12),
        to = txt(i, 'to').slice(0, 12);
      const r = await fetch(`https://api.mymemory.translated.net/get?q=${q}&langpair=${encodeURIComponent(from + '|' + to)}`, {
        redirect: 'error',
        signal: AbortSignal.timeout(6000)
      });
      if (!r.ok) throw userError('Translation provider unavailable.');
      const j = await r.json();
      const out = j.responseData?.translatedText;
      if (!out) throw userError('No translation returned.');
      return i.editReply({
        embeds: [baseEmbed(settings, `Translation ${from} → ${to}`, out).setFooter({
          text: 'External translation provider; do not send secrets.'
        })]
      });
    }
    // weather command ka kaam yahan hota hai.
    if (a === 'weather') {
      try {
        return i.editReply({
          embeds: [baseEmbed(settings, 'Weather', await weather(txt(i, 'city')))]
        });
      } catch (e) {
        if (e instanceof Error && e.message.includes('City')) throw e;
        throw userError('Weather provider unavailable. Try again later.');
      }
    }
    // emojilist command ka kaam yahan hota hai.
    if (a === 'emojilist') {
      const rows = [...i.guild.emojis.cache.values()].slice(((i.options.getInteger('page') || 1) - 1) * 30, (i.options.getInteger('page') || 1) * 30);
      return i.editReply({
        content: rows.length ? rows.map(e => String(e) + ' \`' + e.name + '\`').join('\n') : 'No custom emojis found.',
        allowedMentions: {
          parse: []
        }
      });
    }
    // shorten command ka kaam yahan hota hai.
    if (a === 'shorten') {
      const url = txt(i, 'url');
      if (!/^https:\/\/[^\s]{4,1000}$/i.test(url)) throw userError('Only a public HTTPS URL can be shortened.');
      const r = await fetch(`https://is.gd/create.php?format=simple&url=${encodeURIComponent(url)}`, {
        redirect: 'error',
        signal: AbortSignal.timeout(5000)
      });
      const out = (await r.text()).trim();
      if (!/^https:\/\/is\.gd\//.test(out)) throw userError('Short-link provider unavailable.');
      return i.editReply({
        content: `Short link: ${out}`
      });
    }
    // suggest command ka kaam yahan hota hai.
    if (a === 'suggest') return withRecords(services.database.pool, i.guildId, 'suggestions', async db => {
      const row = await createRecord(db, {
        guild: i.guildId,
        category: 'suggestions',
        owner: i.user.id,
        title: 'Suggestion',
        body: txt(i, 'text'),
        data: {}
      });
      return i.editReply({
        embeds: [baseEmbed(settings, 'Suggestion saved', `ID: ${recordRef(row)}\nThanks — staff can review it from the dashboard.`)]
      });
    });
    // timer command ka kaam yahan hota hai.
    if (a === 'timer') {
      const row = await withRecords(services.database.pool, i.guildId, 'reminders', db => createRecord(db, {
        guild: i.guildId,
        category: 'reminders',
        owner: i.user.id,
        title: txt(i, 'text') || 'Prix timer',
        body: txt(i, 'text') || 'Timer finished',
        due: new Date(Date.now() + i.options.getInteger('minutes') * 60000),
        data: {channelId: destination(i,i.channel).id}
      }));
      return i.editReply({
        content: `⏱️ Timer set for <t:${Math.floor(new Date(row.due_at).getTime() / 1000)}:R>. ID: ${recordRef(row)}`
      });
    }
  }
  throw userError('That Day10 command is unavailable.');
}
export const day10Commands = Object.entries(groups).map(([group, category]) => ({
  data: buildGroupedCommand(category, group),
  moduleKey: category,
  cooldownMs: group === 'arcade' ? 2000 : 3000,
  commandId: i => `${category}.${group}-${i.options.getSubcommand()}`,
  async execute(context) {
    const {
      interaction: i,
      services
    } = context;
    const def = DAY10_CATALOG.find(c => c.command === group && c.subcommand === i.options.getSubcommand());
    if (!def) throw userError('Command unavailable.');
    if (def.permission === 'Manage Server' && !i.memberPermissions?.has(PermissionFlagsBits.ManageGuild)) throw userError('You need Manage Server.');
    return day10({
      ...context,
      interaction: i,
      services
    });
  }
}));
