import {recordRef,referenceLookup} from "../../services/records.js";
/* economy ka marketplace handler. Interaction se input leta hai aur result/reply deta hai. */
import { randomInt, randomUUID } from 'node:crypto';
import { SHOP } from '../shared/member-records.js';
import { state, saveState, say } from '../../utils/content-helpers.js';
import { RECIPES, PLACES } from './items.js';
import { userError } from '../../utils/discord.js';
const CAP = 10000000,
  ITEM_CAP = 100;
export async function economy(group, {
  interaction: i,
  settings
}, db) {
  const a = i.options.getSubcommand(),
    guild = i.guildId,
    user = i.user.id;
  const d = await state(db, guild, user, 'economy');
  d.balance ??= 0;
  d.inventory ??= {};
  d.claims ??= {};
  d.favorites ??= [];
  const inventory = d.inventory,
    q = i.options.getInteger('quantity') ?? 1;
  const output = (title, body) => say(settings, title, body);
  const save = () => saveState(db, guild, user, 'economy', d);
  const ledger = (uid, amount, action) => db.query('INSERT INTO prix_economy_ledger(guild_id,user_id,amount,action) VALUES($1,$2,$3,$4)', [guild, uid, amount, action]);
  const credit = (account, value) => {
    if (account.balance + value > CAP || account.balance + value < 0) throw userError('Insufficient points or balance limit reached.');
    account.balance += value;
  };
  const add = (inv, k, v) => {
    if ((inv[k] || 0) + v > ITEM_CAP || (inv[k] || 0) + v < 0) throw userError('Insufficient items or item limit reached (100).');
    inv[k] = (inv[k] || 0) + v;
  };
  const rowText = rows => rows.map(r => `${recordRef(r)}\n${r.item} ×${r.quantity} • ${r.price} points each • ${r.state}`).join('\n\n') || 'No listings.';
  const page = Math.max(1, i.options.getInteger('page') ?? 1);
  if (group === 'expedition') {
    d.location ??= 'forest';
    d.expeditions ??= {};
    d.catches ??= {};
    const today = new Date().toISOString().slice(0, 10);
    d.quest ??= {
      day: today,
      count: 0,
      claimed: false
    };
    if (d.quest.day !== today) d.quest = {
      day: today,
      count: 0,
      claimed: false
    };
    // map command ka kaam yahan hota hai.
    if (a === 'map') return output('Expedition map', Object.entries(PLACES).map(([k, v]) => `${k}: ${Object.keys(v).join(', ')}`).join('\n'));
    // travel command ka kaam yahan hota hai.
    if (a === 'travel') {
      d.location = i.options.getString('location');
      await save();
      return output('Destination changed', d.location);
    }
    // location command ka kaam yahan hota hai.
    if (a === 'location') return output('Current destination', d.location);
    // bestiary command ka kaam yahan hota hai.
    if (a === 'bestiary') return output('Creature cards', ['fox', 'owl', 'crab', 'bat'].map(k => `${k}: ${d.catches[k] || 0} discovered`).join('\n'));
    // catches command ka kaam yahan hota hai.
    if (a === 'catches') return output('Expedition collection', Object.entries(d.catches).map(([k, v]) => `${k}: ${v}`).join('\n'));
    // cooldowns command ka kaam yahan hota hai.
    if (a === 'cooldowns') return output('Gathering cooldowns', ['hunt', 'forage', 'fish', 'mine'].map(k => `${k}: ${(d.expeditions[k] || 0) + 60000 > Date.now() ? '<t:' + Math.ceil(((d.expeditions[k] || 0) + 60000) / 1000) + ':R>' : 'Ready'}`).join('\n'));
    // quest command ka kaam yahan hota hai.
    if (a === 'quest') return output('Daily gathering quest', `Gather 5 times today (UTC): ${Math.min(d.quest.count, 5)}/5. Reward: 50 points. ${d.quest.claimed ? 'Claimed.' : 'Use /expedition claim when ready.'}`);
    // claim command ka kaam yahan hota hai.
    if (a === 'claim') {
      if (d.quest.claimed || d.quest.count < 5) throw userError('Complete five gathers today and claim only once.');
      credit(d, 50);
      d.quest.claimed = true;
      await ledger(user, 50, 'quest');
      await save();
      return output('Quest complete', '50 virtual points earned.');
    }
    const resources = PLACES[d.location]?.[a];
    if (!resources) throw userError(`This activity is unavailable in ${d.location}. Use /expedition map and travel.`);
    if ((d.expeditions[a] || 0) + 60000 > Date.now()) throw userError('Wait 60 seconds between attempts of this activity.');
    const found = resources[randomInt(resources.length)];
    add(inventory, found, 1);
    d.expeditions[a] = Date.now();
    d.quest.count++;
    d.catches[found] = (d.catches[found] || 0) + 1;
    await save();
    await ledger(user, 0, 'gather:' + found);
    return output('Discovery', `${found} ×1 added. No entry fee or wager. /market sell or /market craft`);
  }
  if (['browse', 'search'].includes(a)) {
    const query = (i.options.getString('query') || '').toLowerCase();
    return output('Prix marketplace', SHOP.filter(v => `${v.id} ${v.name} ${v.description}`.toLowerCase().includes(query)).slice((page - 1) * 10, page * 10).map(v => `${v.id} • ${v.name}\nBuy ${v.price} / sell ${Math.floor(v.price / 2)} points`).join('\n\n'));
  }
  // balance command ka kaam yahan hota hai.
  if (a === 'balance') return output('Your balance', `${d.balance} earned virtual points. No purchase or cash-out.`);
  // inventory command ka kaam yahan hota hai.
  if (a === 'inventory') return output('Inventory', Object.entries(inventory).filter(([, v]) => v > 0).map(([k, v]) => `${k} ×${v}`).join('\n'));
  // favorites command ka kaam yahan hota hai.
  if (a === 'favorites') return output('Wishlist', d.favorites.map(k => `${k} • owned ${inventory[k] || 0}`).join('\n'));
  // recipes command ka kaam yahan hota hai.
  if (a === 'recipes') return output('Crafting recipes', Object.entries(RECIPES).map(([k, v]) => `${k}: ${Object.entries(v).map(([m, n]) => m + ' ×' + n).join(', ')}`).join('\n'));
  // history command ka kaam yahan hota hai.
  if (a === 'history') {
    const r = await db.query('SELECT amount,action,created_at FROM prix_economy_ledger WHERE guild_id=$1 AND user_id=$2 ORDER BY created_at DESC LIMIT 15', [guild, user]);
    return output('Market history', r.rows.map(v => `${v.amount} • ${v.action} • ${new Date(v.created_at).toISOString()}`).join('\n'));
  }
  if (['listings', 'my-listings'].includes(a)) {
    const r = await db.query("SELECT * FROM prix9_listings WHERE guild_id=$1 AND ($2::text IS NULL OR seller_id=$2) AND ($2::text IS NOT NULL OR state='open') ORDER BY created_at DESC LIMIT 10 OFFSET $3", [guild, a === 'my-listings' ? user : null, (page - 1) * 10]);
    return output('Player listings', rowText(r.rows));
  }
  if (['buy-listing', 'cancel-listing'].includes(a)) {
    const ref=referenceLookup(i.options.getString('id'));
    const r = (await db.query(`SELECT * FROM prix9_listings WHERE ${ref.column}=$1 AND guild_id=$2 AND state='open' FOR UPDATE`, [ref.value, guild])).rows[0];
    if (!r) throw userError('Open listing not found.');
    // cancel-listing command ka kaam yahan hota hai.
    if (a === 'cancel-listing') {
      if (r.seller_id !== user) throw userError('Only the seller can cancel.');
      add(inventory, r.item, r.quantity);
    } else {
      if (r.seller_id === user) throw userError('You cannot buy your own listing.');
      const seller = await state(db, guild, r.seller_id, 'economy');
      seller.balance ??= 0;
      const cost = r.quantity * r.price;
      credit(d, -cost);
      credit(seller, cost);
      add(inventory, r.item, r.quantity);
      await saveState(db, guild, r.seller_id, 'economy', seller);
      await ledger(user, -cost, 'market:buy');
      await ledger(r.seller_id, cost, 'market:sale');
    }
    await db.query('UPDATE prix9_listings SET state=$2,buyer_id=$3,updated_at=now() WHERE id=$1', [r.id, a === 'buy-listing' ? 'sold' : 'cancelled', a === 'buy-listing' ? user : null]);
    await save();
    return output('Listing updated', a === 'buy-listing' ? 'Purchased. Items and points transferred atomically.' : 'Cancelled. Escrowed items returned.');
  }
  // transfer command ka kaam yahan hota hai.
  if (a === 'transfer') {
    const target = i.options.getUser('member'),
      amount = i.options.getInteger('amount');
    if (target.id === user || target.bot || !i.options.getMember('member')) throw userError('Choose another human server member.');
    const other = await state(db, guild, target.id, 'economy');
    other.balance ??= 0;
    credit(d, -amount);
    credit(other, amount);
    await saveState(db, guild, target.id, 'economy', other);
    await ledger(user, -amount, 'transfer');
    await ledger(target.id, amount, 'received');
    await save();
    return output('Points transferred', `${amount} points to <@${target.id}>.`);
  }
  const item = SHOP.find(v => v.id === i.options.getString('item')?.toLowerCase());
  if (!item) throw userError('Unknown item. Use /market browse.');
  const k = item.id;
  // item command ka kaam yahan hota hai.
  if (a === 'item') return output(item.name, `${item.description}\nBuy: ${item.price}; buyback: ${Math.floor(item.price / 2)} virtual points. Owned: ${inventory[k] || 0}`);
  // favorite command ka kaam yahan hota hai.
  if (a === 'favorite') {
    d.favorites = d.favorites.includes(k) ? d.favorites.filter(v => v !== k) : [...d.favorites, k];
  } else // buy command ka kaam yahan hota hai.
    if (a === 'buy') {
      credit(d, -item.price * q);
      add(inventory, k, q);
      await ledger(user, -item.price * q, 'buy:' + k);
    } else // sell command ka kaam yahan hota hai.
      if (a === 'sell') {
        add(inventory, k, -q);
        credit(d, Math.floor(item.price / 2) * q);
        await ledger(user, Math.floor(item.price / 2) * q, 'sell:' + k);
      } else // offer command ka kaam yahan hota hai.
        if (a === 'offer') {
          const count = (await db.query("SELECT count(*)::int AS total FROM prix9_listings WHERE guild_id=$1 AND seller_id=$2 AND state='open'", [guild, user])).rows[0].total;
          if (count >= 20) throw userError('Limit: 20 open listings per member.');
          add(inventory, k, -q);
          const id = randomUUID();
          const created=await db.query('INSERT INTO prix9_listings(id,guild_id,seller_id,item,quantity,price) VALUES($1,$2,$3,$4,$5,$6) RETURNING *', [id, guild, user, k, q, i.options.getInteger('price')]);
          await save();
          return output('Listing created', `${recordRef(created.rows[0])}\n${k} ×${q} held in escrow until sold or cancelled.`);
        } else // gift command ka kaam yahan hota hai.
          if (a === 'gift') {
            const target = i.options.getUser('member');
            if (target.id === user || target.bot || !i.options.getMember('member')) throw userError('Choose another human server member.');
            const other = await state(db, guild, target.id, 'economy');
            other.inventory ??= {};
            add(inventory, k, -q);
            add(other.inventory, k, q);
            await saveState(db, guild, target.id, 'economy', other);
            await ledger(user, 0, 'gift:' + k);
          } else // craft command ka kaam yahan hota hai.
            if (a === 'craft') {
              const recipe = RECIPES[k];
              if (!recipe) throw userError('No recipe for that item.');
              for (const [m, n] of Object.entries(recipe)) add(inventory, m, -n);
              add(inventory, k, 1);
              await ledger(user, 0, 'craft:' + k);
            } else // salvage command ka kaam yahan hota hai.
              if (a === 'salvage') {
                const recipe = RECIPES[k];
                if (!recipe) throw userError('Only crafted items can be salvaged.');
                add(inventory, k, -1);
                for (const [m, n] of Object.entries(recipe)) add(inventory, m, Math.floor(n / 2));
                await ledger(user, 0, 'salvage:' + k);
              } else throw userError('Unknown market action.');
  if (d.equipped && !inventory[d.equipped]) {
    delete d.equipped;
    delete d.itemName;
  }
  await save();
  return output('Marketplace updated', `${a}: ${k}\nBalance: ${d.balance} virtual points.`);
}
