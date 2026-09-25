/* activity panel ki screen aur buttons. Data save/read API routes ke through hota hai. */
"use client";

import { useEffect, useState, useRef } from 'react';
import { Button } from '@/components/ui/button';
import { requestJson } from '@/lib/browser-request';
export function ActivityPanel({
  guildId
}: {
  guildId: string;
}) {
  const [events, setEvents] = useState<any[]>([]),
    [kind, setKind] = useState('all'),
    [error, setError] = useState(''),
    [loading, setLoading] = useState(false),
    [more, setMore] = useState(false);
  const sequence = useRef(0);
  async function load(append = false) {
    const n = ++sequence.current;
    setLoading(true);
    setError('');
    try {
      const p = new URLSearchParams({
        kind
      });
      if (append && events.length) p.set('before', events.at(-1).created_at);
      const j = await requestJson('/api/guild-activity/' + guildId + '?' + p);
      if (n !== sequence.current) return;
      setEvents(prev => append ? [...prev, ...j.events] : j.events);
      setMore(j.events.length === 50);
    } catch (e) {
      if (n === sequence.current) setError((e as Error).message);
    } finally {
      if (n === sequence.current) setLoading(false);
    }
  }
  useEffect(() => {
    setEvents([]);
    if (guildId) void load();
    return () => {
      sequence.current++;
    };
  }, [guildId, kind]);
  return <section><div className="prix-page-heading"><div><p className="prix-eyebrow">SERVER ACTIVITY</p><h1>Logs</h1><p>Recorded moderation, AutoMod, settings and community events for this server.</p></div></div><div className="prix-command-toolbar"><select className="rounded border p-3 bg-[#111322]" aria-label="Log type" value={kind} onChange={e => setKind(e.target.value)}>{['all', 'moderation', 'automod', 'settings', 'community'].map(k => <option key={k} value={k}>{k}</option>)}</select><Button variant="outline" disabled={loading} onClick={() => load()}>Refresh</Button></div>{error && <p role="alert" className="prix-error">{error}</p>}<div className="prix-activity">{events.map(e => <article key={e.kind + ':' + e.id}><b>{e.action.replaceAll('_', ' ')}</b><small>{new Date(e.created_at).toLocaleString()}</small><small>{e.actor_id ? 'Actor: ' + e.actor_id : ''}{e.target_id ? ' · Target: ' + e.target_id : ''}</small><small>{e.kind}</small></article>)}</div>{!loading && !error && !events.length && <p className="prix-empty">No matching events recorded yet. Community event recording follows the Logging module settings.</p>}{loading && <p>Loading activity…</p>}{more && <Button variant="outline" disabled={loading} onClick={() => load(true)}>Older activity</Button>}</section>;
}
