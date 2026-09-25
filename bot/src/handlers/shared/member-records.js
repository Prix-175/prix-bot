/* Profiles aur earned virtual points ke record read/update karta hai. */
import { MATERIALS } from "../economy/items.js";
import { randomInt } from 'node:crypto';
import { userError } from '../../utils/discord.js';
import { text, num, say, upload, state, saveState, hex, https } from '../../utils/content-helpers.js';
export const SHOP = Object.freeze([...MATERIALS, {
  id: 'comet',
  name: 'Comet Pin',
  price: 100,
  description: 'A bright cyan profile collectible.'
}, {
  id: 'orbit',
  name: 'Orbit Badge',
  price: 250,
  description: 'A violet orbital badge.'
}, {
  id: 'nova',
  name: 'Nova Banner',
  price: 500,
  description: 'A magenta nova collectible.'
}, {
  id: 'explorer',
  name: 'Explorer Badge',
  price: 750,
  description: 'For curious community members.'
}, {
  id: 'aurora',
  name: 'Aurora Crest',
  price: 1000,
  description: 'The full Prix spectrum.'
}]);
export function makePuzzle(action) {
  const a = randomInt(2, 21),
    b = randomInt(2, 13),
    words = ['planet', 'orbit', 'galaxy', 'comet', 'nebula', 'server', 'keyboard', 'network'],
    word = words[randomInt(words.length)];
  const shuffled = [...word];
  for (let j = shuffled.length - 1; j > 0; j--) {
    const k = randomInt(j + 1);
    [shuffled[j], shuffled[k]] = [shuffled[k], shuffled[j]];
  }
  const cases = {
    addition: [`${a} + ${b} = ?`, a + b],
    subtraction: [`${a + b} − ${b} = ?`, a],
    multiplication: [`${a} × ${b} = ?`, a * b],
    division: [`${a * b} ÷ ${b} = ?`, a],
    sequence: [`${a}, ${a + b}, ${a + 2 * b}, ?`, a + 3 * b],
    scramble: [`Unscramble: ${shuffled.join('')}`, word],
    binary: [`Convert binary ${a.toString(2)} to decimal.`, a],
    hex: [`Convert hexadecimal ${a.toString(16).toUpperCase()} to decimal.`, a],
    square: [`${a} squared = ?`, a * a],
    sqrt: [`Square root of ${a * a} = ?`, a],
    percent: [`10% of ${a * 10} = ?`, a],
    anagram: [`Unscramble: ${shuffled.join('')}`, word],
    missing: [`? + ${b} = ${a + b}`, a],
    compare: [`Which is larger: ${a} or ${b}?`, Math.max(a, b)],
    alphabet: [`Alphabet position of ${String.fromCharCode(64 + a)}?`, a],
    reverse: [`Reverse ${word}.`, [...word].reverse().join('')],
    length: [`How many letters in ${word}?`, word.length],
    remainder: [`Remainder of ${a} ÷ ${b}?`, a % b]
  };
  if (!cases[action]) return null;
  return {
    kind: action,
    prompt: cases[action][0],
    answer: String(cases[action][1]),
    createdAt: Date.now(),
    expiresAt: Date.now() + 600000,
    attempts: 0,
    hinted: false
  };
}
export async function personalCommands(category, {
  interaction: i,
  settings
}, db) {
  const a = i.options.getSubcommand(),
    guild = i.guildId,
    user = i.user.id;
  const data = await state(db, guild, user, category),
    save = () => saveState(db, guild, user, category, data);
  if (category === 'profiles') {
    // privacy command ka kaam yahan hota hai.
    if (a === 'privacy') return say(settings, 'Profile privacy', 'Profiles start private. Public profiles can be read by members of this server. Export or delete your own profile at any time. No email or billing data is included.');
    if (['directory', 'search'].includes(a)) {
      const r = await db.query("SELECT user_id,data FROM prix_member_state WHERE guild_id=$1 AND kind='profiles' AND data->>'public'='true' LIMIT 1000", [guild]);
      const q = (text(i, 'query') || '').toLowerCase();
      return say(settings, 'Public profiles', r.rows.filter(r => (r.data.bio + ' ' + r.data.title).toLowerCase().includes(q)).slice(0, 20).map(r => `<@${r.user_id}> • ${r.data.title || 'Member'}\n${r.data.bio || ''}`).join('\n'));
    }
    // export command ka kaam yahan hota hai.
    if (a === 'export') return upload(data, 'prix-profile');
    // delete command ka kaam yahan hota hai.
    if (a === 'delete') {
      if (i.options.getBoolean('confirm') !== true) throw userError('Confirm deletion with confirm:true.');
      await db.query("DELETE FROM prix_member_state WHERE guild_id=$1 AND user_id=$2 AND kind='profiles'", [guild, user]);
      return say(settings, 'Profile deleted', 'Your profile and preferences were removed.');
    }
    // time command ka kaam yahan hota hai.
    if (a === 'time') return say(settings, 'Your local time', new Intl.DateTimeFormat('en-IN', {
      dateStyle: 'full',
      timeStyle: 'long',
      timeZone: data.timezone || 'Asia/Kolkata'
    }).format(new Date()));
    if (['show', 'preview'].includes(a)) {
      const target = i.options.getUser('member')?.id || user;
      const row = target === user ? data : (await db.query("SELECT data FROM prix_member_state WHERE guild_id=$1 AND user_id=$2 AND kind='profiles'", [guild, target])).rows[0]?.data;
      if (!row || target !== user && !row.public) throw userError('That profile is private or unavailable.');
      const result = say({
        ...settings,
        accentColor: row.color || settings.accentColor
      }, row.title || 'Prix profile', `<@${target}>\n${Object.entries(row).filter(([k]) => !['public', 'color', 'banner', 'title'].includes(k)).map(([k, v]) => `${k}: ${v}`).join('\n')}`);
      if (row.banner) result.embeds[0].setImage(row.banner);
      return result;
    }
    // visibility command ka kaam yahan hota hai.
    if (a === 'visibility') data.public = i.options.getBoolean('public');else if (a.startsWith('clear-')) delete data[a.slice(6)];else // color command ka kaam yahan hota hai.
      if (a === 'color') data.color = hex(text(i, 'hex'));else if (['banner', 'website'].includes(a)) data[a] = https(text(i, 'url'));else // timezone command ka kaam yahan hota hai.
        if (a === 'timezone') {
          try {
            new Intl.DateTimeFormat('en', {
              timeZone: text(i, 'timezone')
            });
          } catch {
            throw userError('Use an IANA timezone, for example Asia/Kolkata.');
          }
          data.timezone = text(i, 'timezone');
        } else data[a] = String(text(i, 'text') || text(i, 'language')).slice(0, a === 'bio' ? 500 : 100);
    await save();
    return say(settings, 'Profile updated', 'Your ' + a + ' preference was saved.');
  }
  if (category === 'games') {
    // leaderboard command ka kaam yahan hota hai.
    if (a === 'leaderboard') {
      const rows = await db.query("SELECT user_id,COALESCE((data->>'wins')::int,0) AS wins FROM prix_member_state WHERE guild_id=$1 AND kind='games' ORDER BY wins DESC LIMIT 15", [guild]);
      return say(settings, 'Puzzle leaderboard', rows.rows.map((r, j) => `${j + 1}. <@${r.user_id}> • ${r.wins} wins`).join('\n'));
    }
    // stats command ka kaam yahan hota hai.
    if (a === 'stats') return say(settings, 'Puzzle statistics', `Wins: ${data.wins || 0}\nAnswer attempts: ${data.attempts || 0}\nBest response: ${data.bestMs ? Math.round(data.bestMs / 1000) + 's' : '—'}`);
    // reset command ka kaam yahan hota hai.
    if (a === 'reset') {
      if (i.options.getBoolean('confirm') !== true) throw userError('Confirm reset with confirm:true.');
      await saveState(db, guild, user, category, {});
      return say(settings, 'Puzzle progress reset', 'Your puzzle statistics were deleted.');
    }
    const puzzle = makePuzzle(a);
    if (puzzle) {
      if (data.current && data.current.expiresAt > Date.now()) throw userError('Finish or skip your current puzzle first.');
      data.current = puzzle;
      await save();
      return say(settings, 'Puzzle • ' + a, puzzle.prompt + '\nAnswer with /games answer text:<answer>. Expires in 10 minutes.');
    }
    const current = data.current;
    if (!current || current.expiresAt < Date.now()) throw userError('No active puzzle. Start a new one.');
    // current command ka kaam yahan hota hai.
    if (a === 'current') return say(settings, 'Current puzzle', current.prompt);
    // hint command ka kaam yahan hota hai.
    if (a === 'hint') {
      current.hinted = true;
      await save();
      return say(settings, 'Hint', `The answer has ${current.answer.length} characters and starts with ${current.answer[0]}. This round will not award a win.`);
    }
    // skip command ka kaam yahan hota hai.
    if (a === 'skip') {
      delete data.current;
      await save();
      return say(settings, 'Puzzle ended', 'Answer: ' + current.answer);
    }
    // answer command ka kaam yahan hota hai.
    if (a === 'answer') {
      data.attempts = (data.attempts || 0) + 1;
      current.attempts++;
      const correct = text(i, 'text').trim().toLowerCase() === current.answer.toLowerCase();
      if (correct) {
        if (!current.hinted) {
          data.wins = (data.wins || 0) + 1;
          data.bestMs = Math.min(data.bestMs || Infinity, Date.now() - current.createdAt);
        }
        delete data.current;
      } else if (current.attempts >= 3) delete data.current;
      await save();
      return say(settings, correct ? 'Correct!' : 'Try again', correct ? current.hinted ? 'Puzzle solved with a hint.' : 'One win added.' : current.attempts >= 3 ? 'Round ended. Answer: ' + current.answer : `${3 - current.attempts} attempts remaining.`);
    }
  }
  if (category === 'economy') {
    data.balance ??= 0;
    data.inventory ??= {};
    data.claims ??= {};
    data.donated ??= 0;
    const ledger = (amount, action) => db.query('INSERT INTO prix_economy_ledger(guild_id,user_id,amount,action) VALUES($1,$2,$3,$4)', [guild, user, amount, action]);
    const earns = {
      daily: [86400000, 100],
      weekly: [7 * 86400000, 500],
      work: [3600000, 25]
    };
    if (earns[a]) {
      const [duration, amount] = earns[a];
      if ((data.claims[a] || 0) + duration > Date.now()) throw userError(`Next ${a} claim <t:${Math.ceil(((data.claims[a] || 0) + duration) / 1000)}:R>.`);
      if (data.balance + amount > 10000000) throw userError('Balance limit reached.');
      data.balance += amount;
      data.claims[a] = Date.now();
      await ledger(amount, a);
      await save();
      return say(settings, 'Points earned', `+${amount} virtual points. Balance: ${data.balance}.`);
    }
    if (['shop', 'catalog'].includes(a)) return say(settings, 'Prix collectible shop', SHOP.map(v => `${v.id} • ${v.name} • ${v.price} points${a === 'catalog' ? '\n' + v.description : ''}`).join('\n'));
    // rules command ka kaam yahan hota hai.
    if (a === 'rules') return say(settings, 'Virtual points only', 'Points are earned here, cannot be purchased or cashed out, and have no monetary value. All shop items have fixed prices. No wagering or random paid rewards.');
    // balance command ka kaam yahan hota hai.
    if (a === 'balance') return say(settings, 'Your balance', data.balance + ' virtual points');
    // inventory command ka kaam yahan hota hai.
    if (a === 'inventory') return say(settings, 'Your collection', Object.entries(data.inventory).filter(([, v]) => v > 0).map(([k, v]) => `${k}: ${v}`).join('\n'));
    // collection command ka kaam yahan hota hai.
    if (a === 'collection') return say(settings, 'Collection progress', `${SHOP.filter(v => data.inventory[v.id] > 0).length}/${SHOP.length} collectibles owned.`);
    // profile command ka kaam yahan hota hai.
    if (a === 'profile') return say(settings, 'Economy profile', `Points: ${data.balance}\nEquipped: ${data.equipped || 'None'}${data.itemName ? ' • ' + data.itemName : ''}\nDonated: ${data.donated}`);
    // cooldowns command ka kaam yahan hota hai.
    if (a === 'cooldowns') return say(settings, 'Earning times', Object.entries(earns).map(([k, [ms]]) => `${k}: ${(data.claims[k] || 0) + ms > Date.now() ? '<t:' + Math.ceil(((data.claims[k] || 0) + ms) / 1000) + ':R>' : 'Ready'}`).join('\n'));
    // export command ka kaam yahan hota hai.
    if (a === 'export') return upload(data, 'prix-economy');
    // history command ka kaam yahan hota hai.
    if (a === 'history') {
      const r = await db.query('SELECT amount,action,created_at FROM prix_economy_ledger WHERE guild_id=$1 AND user_id=$2 ORDER BY created_at DESC LIMIT 20', [guild, user]);
      return say(settings, 'Point history', r.rows.map(v => `${v.amount >= 0 ? '+' : ''}${v.amount} • ${v.action} • ${new Date(v.created_at).toISOString()}`).join('\n'));
    }
    if (['leaderboard', 'donations', 'stats'].includes(a)) {
      const r = await db.query("SELECT user_id,data FROM prix_member_state WHERE guild_id=$1 AND kind='economy' ORDER BY COALESCE((data->>$2)::int,0) DESC LIMIT 1000", [guild, a === 'donations' ? 'donated' : 'balance']);
      return say(settings, a, a === 'stats' ? `Accounts (up to 1,000): ${r.rowCount}\nVirtual points: ${r.rows.reduce((n, v) => n + (v.data.balance || 0), 0)}` : r.rows.slice(0, 15).map((v, j) => `${j + 1}. <@${v.user_id}> • ${v.data[a === 'donations' ? 'donated' : 'balance'] || 0}`).join('\n'));
    }
    // reset command ka kaam yahan hota hai.
    if (a === 'reset') {
      if (i.options.getBoolean('confirm') !== true) throw userError('Confirm reset with confirm:true.');
      await ledger(-data.balance, 'reset');
      data.balance = 0;
      data.inventory = {};
      delete data.equipped;
      delete data.itemName;
      await save();
      return say(settings, 'Economy reset', 'Points and collectibles removed. Claim cooldowns remain to prevent repeated rewards.');
    }
    // unequip command ka kaam yahan hota hai.
    if (a === 'unequip') {
      delete data.equipped;
      delete data.itemName;
    } else // rename command ka kaam yahan hota hai.
      if (a === 'rename') {
        if (!data.equipped) throw userError('Equip a collectible first.');
        data.itemName = text(i, 'name').slice(0, 60);
      } else if (['transfer', 'donate'].includes(a)) {
        const amount = num(i, 'amount');
        if (data.balance < amount) throw userError('Not enough virtual points.');
        // transfer command ka kaam yahan hota hai.
        if (a === 'transfer') {
          const member = i.options.getUser('member');
          if (member.id === user || member.bot || !i.options.getMember('member')) throw userError('Choose another human server member.');
          const target = await state(db, guild, member.id, category);
          if ((target.balance || 0) + amount > 10000000) throw userError('Recipient balance limit reached.');
          target.balance = (target.balance || 0) + amount;
          await saveState(db, guild, member.id, category, target);
          await db.query('INSERT INTO prix_economy_ledger(guild_id,user_id,amount,action) VALUES($1,$2,$3,$4)', [guild, member.id, amount, 'received']);
        } else data.donated += amount;
        data.balance -= amount;
        await ledger(-amount, a);
      } else {
        const item = SHOP.find(v => v.id === text(i, 'item')?.toLowerCase());
        if (!item) throw userError('Choose an item from /economy shop.');
        // item command ka kaam yahan hota hai.
        if (a === 'item') return say(settings, item.name, item.description + '\nPrice: ' + item.price + ' virtual points');
        // buy command ka kaam yahan hota hai.
        if (a === 'buy') {
          if (data.balance < item.price) throw userError('Not enough virtual points.');
          if ((data.inventory[item.id] || 0) >= 100) throw userError('You already own 100 of this item.');
          data.balance -= item.price;
          data.inventory[item.id] = (data.inventory[item.id] || 0) + 1;
          await ledger(-item.price, 'buy:' + item.id);
        } else {
          if (!data.inventory[item.id]) throw userError('You do not own this collectible.');
          // equip command ka kaam yahan hota hai.
          if (a === 'equip') {
            data.equipped = item.id;
            delete data.itemName;
          } else // gift command ka kaam yahan hota hai.
            if (a === 'gift') {
              const member = i.options.getUser('member');
              if (member.id === user || member.bot || !i.options.getMember('member')) throw userError('Choose another human server member.');
              const target = await state(db, guild, member.id, category);
              target.inventory ??= {};
              if ((target.inventory[item.id] || 0) >= 100) throw userError('Recipient item limit reached.');
              target.inventory[item.id] = (target.inventory[item.id] || 0) + 1;
              data.inventory[item.id]--;
              if (data.equipped === item.id && !data.inventory[item.id]) {
                delete data.equipped;
                delete data.itemName;
              }
              await saveState(db, guild, member.id, category, target);
            } else throw userError('Unknown economy action.');
        }
      }
    await save();
    return say(settings, 'Economy updated', `Action: ${a}\nBalance: ${data.balance} virtual points.`);
  }
  throw userError('Unknown personal action.');
}
