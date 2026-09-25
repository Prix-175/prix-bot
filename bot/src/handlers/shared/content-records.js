import { recordRef } from "../../services/records.js";
/* Tasks, knowledge articles aur events ke common database actions hain. */
import { createRecord, findRecord, updateRecord } from '../../services/records.js';
import { userError } from '../../utils/discord.js';
import { text, num, say, list, upload, isoDate, staff, https, sendChannel } from '../../utils/content-helpers.js';
export async function recordCommands(category, {
  interaction: i,
  settings
}, db) {
  let action = i.options.getSubcommand(),
    kind = category;
  const guild = i.guildId,
    owner = i.user.id;
  if (category === 'productivity') {
    const [prefix, ...rest] = action.split('-');
    action = rest.join('-');
    kind = prefix === 'task' ? 'tasks' : prefix === 'card' ? 'cards' : 'focus';
  }
  const privateKind = category === 'productivity';
  const all = async () => (await db.query('SELECT * FROM community_records WHERE guild_id=$1 AND category=$2 AND ($3::text IS NULL OR owner_id=$3) ORDER BY created_at DESC LIMIT 1000', [guild, kind, privateKind ? owner : null])).rows;
  let rows;
  if (kind === 'focus') {
    rows = await all();
    const active = rows.find(r => r.state === 'active');
    // start command ka kaam yahan hota hai.
    if (action === 'start') {
      if (active) throw userError('You already have an active focus session. Finish or cancel it.');
      const r = await createRecord(db, {
        guild,
        category: kind,
        owner,
        title: text(i, 'subject') || 'Focus',
        data: {
          minutes: num(i, 'minutes')
        },
        due: new Date(Date.now() + num(i, 'minutes') * 60000)
      });
      return say(settings, 'Focus started', `${r.title}\nEnds <t:${Math.floor(new Date(r.due_at) / 1000)}:R>. Use /productivity focus-finish afterwards.`);
    }
    // history command ka kaam yahan hota hai.
    if (action === 'history') return say(settings, 'Focus history', list(rows.filter(r => r.state === 'completed')));
    if (!active) throw userError('No active focus session.');
    // status command ka kaam yahan hota hai.
    if (action === 'status') return say(settings, 'Focus session', `${active.title}\nEnds <t:${Math.floor(new Date(active.due_at) / 1000)}:R>`);
    if (action === 'finish' && new Date(active.due_at) > new Date()) throw userError('The focus timer is still running.');
    await updateRecord(db, active, {
      state: action === 'finish' ? 'completed' : 'cancelled'
    });
    return say(settings, 'Focus ' + (action === 'finish' ? 'completed' : 'cancelled'), active.title);
  }
  if (['create', 'add'].includes(action)) {
    const title = kind === 'cards' ? text(i, 'question') : text(i, 'title'),
      body = kind === 'cards' ? text(i, 'answer') : text(i, 'text') || '';
    const row = await createRecord(db, {
      guild,
      category: kind,
      owner,
      title,
      body,
      due: category === 'events' ? isoDate(text(i, 'date')) : null,
      data: category === 'events' ? {
        capacity: 100,
        location: ''
      } : {}
    });
    if (['events', 'knowledge'].includes(category)) await updateRecord(db, row, {
      state: 'draft'
    });
    return say(settings, 'Saved', `${title}\nID: ${recordRef(row)}${['events', 'knowledge'].includes(category) ? '\nDraft: publish it when ready.' : ''}`);
  }
  const listing = ['list', 'search', 'completed', 'overdue', 'export', 'stats', 'drafts', 'archived', 'featured', 'topics', 'by-topic', 'random', 'quiz', 'upcoming', 'past', 'my'];
  if (listing.includes(action)) {
    rows = await all();
    if (category === 'knowledge') rows = rows.filter(r => r.state === ({
      drafts: 'draft',
      archived: 'archived'
    }[action] || 'published'));
    if (category === 'events' && !['stats', 'drafts'].includes(action)) rows = rows.filter(r => r.state === 'published');
    // drafts command ka kaam yahan hota hai.
    if (action === 'drafts') rows = rows.filter(r => r.state === 'draft');
    // search command ka kaam yahan hota hai.
    if (action === 'search') {
      const q = text(i, 'query').toLowerCase();
      rows = rows.filter(r => (r.title + ' ' + r.body).toLowerCase().includes(q));
    }
    // completed command ka kaam yahan hota hai.
    if (action === 'completed') rows = rows.filter(r => r.state === 'completed');
    // overdue command ka kaam yahan hota hai.
    if (action === 'overdue') rows = rows.filter(r => r.state === 'active' && r.due_at && new Date(r.due_at) < new Date());
    if (kind === 'tasks' && action === 'list') rows = rows.filter(r => r.state === 'active').sort((a, b) => (b.data.priority ?? 0) - (a.data.priority ?? 0));
    // featured command ka kaam yahan hota hai.
    if (action === 'featured') rows = rows.filter(r => r.data.pinned);
    // topics command ka kaam yahan hota hai.
    if (action === 'topics') return say(settings, 'Knowledge topics', [...new Set(rows.map(r => r.data.topic).filter(Boolean))].join('\n'));
    // by-topic command ka kaam yahan hota hai.
    if (action === 'by-topic') rows = rows.filter(r => r.data.topic?.toLowerCase() === text(i, 'topic').toLowerCase());
    if (category === 'events' && ['list', 'upcoming', 'past'].includes(action)) rows = rows.filter(r => action === 'past' ? new Date(r.due_at) < new Date() : new Date(r.due_at) >= new Date() && (action !== 'upcoming' || new Date(r.due_at) - Date.now() < 7 * 86400000));
    // my command ka kaam yahan hota hai.
    if (action === 'my') {
      const joined = await db.query('SELECT record_id FROM prix_event_rsvp WHERE user_id=$1', [owner]);
      const ids = new Set(joined.rows.map(r => r.record_id));
      rows = rows.filter(r => ids.has(r.id));
    }
    // stats command ka kaam yahan hota hai.
    if (action === 'stats') {
      const counts = {};
      for (const r of rows) counts[r.state] = (counts[r.state] ?? 0) + 1;
      return say(settings, category + ' statistics', Object.entries(counts).map(([k, v]) => `${k}: ${v}`).join('\n'));
    }
    // export command ka kaam yahan hota hai.
    if (action === 'export') return upload(rows, kind);
    if (['random', 'quiz'].includes(action)) {
      if (!rows.length) throw userError('No entries yet.');
      const r = rows[Math.floor(Math.random() * rows.length)];
      return say(settings, r.title, action === 'quiz' ? `Use /productivity card-answer id:${recordRef(r)}` : r.body);
    }
    return say(settings, category + ' • ' + rows.length + ' entries', list(rows));
  }
  const r = await findRecord(db, guild, kind, text(i, 'id'), owner);
  if (privateKind && r.owner_id !== owner) throw userError('Entry not found.');
  if (['knowledge', 'events'].includes(category) && r.state !== 'published' && !staff(i)) throw userError('Entry not found.');
  if (['show', 'answer'].includes(action)) return say(settings, r.title, `${r.body}\n${r.data.topic ? 'Topic: ' + r.data.topic + '\n' : ''}${r.data.url || ''}${r.due_at ? '\nDate: <t:' + Math.floor(new Date(r.due_at) / 1000) + ':F>' : ''}\nStatus: ${r.state}\nID: ${recordRef(r)}`);
  if (category === 'events') {
    if (['join', 'leave', 'attendees'].includes(action)) {
      // attendees command ka kaam yahan hota hai.
      if (action === 'attendees') {
        const a = await db.query('SELECT user_id FROM prix_event_rsvp WHERE record_id=$1 ORDER BY created_at LIMIT 1000', [r.id]);
        return say(settings, r.title + ' • ' + a.rowCount + ' attending', a.rows.slice(0, 50).map(v => '<@' + v.user_id + '>').join(', '));
      }
      // join command ka kaam yahan hota hai.
      if (action === 'join') {
        if (r.state !== 'published' || new Date(r.due_at) < new Date()) throw userError('RSVP is closed.');
        const c = await db.query('SELECT COUNT(*)::int AS n FROM prix_event_rsvp WHERE record_id=$1', [r.id]);
        const own = await db.query('SELECT 1 FROM prix_event_rsvp WHERE record_id=$1 AND user_id=$2', [r.id, owner]);
        if (!own.rowCount && c.rows[0].n >= (r.data.capacity ?? 100)) throw userError('This event is full.');
        await db.query('INSERT INTO prix_event_rsvp(record_id,user_id) VALUES($1,$2) ON CONFLICT DO NOTHING', [r.id, owner]);
      } else await db.query('DELETE FROM prix_event_rsvp WHERE record_id=$1 AND user_id=$2', [r.id, owner]);
      return say(settings, 'RSVP updated', action === 'join' ? 'You are attending.' : 'Your RSVP was removed.');
    }
    // announce command ka kaam yahan hota hai.
    if (action === 'announce') {
      if (r.state !== 'published') throw userError('Publish the event first.');
      const p = say(settings, r.title, r.body + '\n<t:' + Math.floor(new Date(r.due_at) / 1000) + ':F>\nRSVP: /events join id:' + recordRef(r));
      await sendChannel(i, i.options.getChannel('channel'), {
        embeds: p.embeds
      });
      return say(settings, 'Event announced', r.title);
    }
  }
  // delete command ka kaam yahan hota hai.
  if (action === 'delete') {
    if (category === 'events' && !['draft', 'cancelled'].includes(r.state)) throw userError('Cancel a published event before deleting it.');
    await db.query('DELETE FROM community_records WHERE id=$1', [r.id]);
    return say(settings, 'Deleted', recordRef(r));
  }
  // clone command ka kaam yahan hota hai.
  if (action === 'clone') {
    const copy = await createRecord(db, {
      guild,
      category: kind,
      owner,
      title: text(i, 'title'),
      body: r.body,
      data: r.data,
      due: r.due_at
    });
    await updateRecord(db, copy, {
      state: 'draft'
    });
    return say(settings, 'Draft copied', recordRef(copy));
  }
  const changes = {};
  // edit command ka kaam yahan hota hai.
  if (action === 'edit') changes.body = text(i, 'text');else // rename command ka kaam yahan hota hai.
    if (action === 'rename') changes.title = text(i, 'title');else if (['append', 'note'].includes(action)) {
      changes.body = r.body + '\n' + text(i, 'text');
      if (changes.body.length > 3500) throw userError('Text is limited to 3,500 characters.');
    } else if (['done', 'reopen', 'publish', 'unpublish', 'archive', 'restore', 'cancel'].includes(action)) changes.state = {
      done: 'completed',
      reopen: 'active',
      publish: 'published',
      unpublish: 'draft',
      archive: 'archived',
      restore: 'draft',
      cancel: 'cancelled'
    }[action];else if (['due', 'reschedule'].includes(action)) changes.due_at = isoDate(text(i, 'date'));else if (['pin', 'unpin'].includes(action)) changes.data = {
      pinned: action === 'pin'
    };else // priority command ka kaam yahan hota hai.
      if (action === 'priority') changes.data = {
        priority: num(i, 'priority')
      };else // topic command ka kaam yahan hota hai.
        if (action === 'topic') changes.data = {
          topic: text(i, 'topic').slice(0, 80)
        };else // capacity command ka kaam yahan hota hai.
          if (action === 'capacity') {
            const count = await db.query('SELECT COUNT(*)::int AS n FROM prix_event_rsvp WHERE record_id=$1', [r.id]);
            if (num(i, 'capacity') < count.rows[0].n) throw userError('Capacity cannot be lower than current attendance.');
            changes.data = {
              capacity: num(i, 'capacity')
            };
          } else // location command ka kaam yahan hota hai.
            if (action === 'location') changes.data = {
              location: text(i, 'location').slice(0, 300)
            };else // link command ka kaam yahan hota hai.
              if (action === 'link') changes.data = {
                url: https(text(i, 'url'))
              };else throw userError('Unknown record action.');
  if (action === 'publish' && category === 'events' && new Date(r.due_at) <= new Date()) throw userError('Reschedule this event into the future before publishing.');
  await updateRecord(db, r, changes);
  return say(settings, 'Updated', r.title + '\nID: ' + recordRef(r));
}
