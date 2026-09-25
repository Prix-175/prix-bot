/* server picker ki screen aur buttons. Data save/read API routes ke through hota hai. */
"use client";

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PublicHeader, PublicFooter } from './public-site';
import { requestJson, DashboardRequestError } from '@/lib/browser-request';
export function ServerPicker() {
  const [servers, setServers] = useState<any[] | null>(null),
    [error, setError] = useState(''),
    [login, setLogin] = useState(false),
    [search, setSearch] = useState('');
  async function load() {
    setError('');
    try {
      const j = await requestJson('/api/servers');
      setServers(j.servers);
      setLogin(false);
    } catch (e) {
      setError((e as Error).message);
      setLogin(e instanceof DashboardRequestError && e.status === 401);
    }
  }
  useEffect(() => {
    void load();
  }, []);
  const installed = servers?.filter(g => g.installed === true),
    available = servers?.filter(g => g.installed !== true);
  const card = (g: any) => <article className="server-card" key={g.id}><div className="server-card-top"><div className="server-card-identity">{g.icon ? <img src={`https://cdn.discordapp.com/icons/${g.id}/${g.icon}.png?size=128`} alt="" /> : <span className="server-avatar">{g.name.slice(0, 1)}</span>}<div><span className="server-card-kicker">PRIX WORKSPACE</span><h2>{g.name}</h2></div></div><span className={"server-card-status " + (g.installed ? "installed" : "available")}><i />{g.installed ? "Connected" : "Not connected"}</span></div><small className="server-card-id">{g.id}</small><div className="server-card-meta"><span><b>{g.installed ? g.members ?? '—' : '—'}</b><small>members</small></span><span><b>{g.installed ? g.online ?? '—' : '—'}</b><small>online</small></span><span><b>{g.installed ? 'READY' : 'SETUP'}</b><small>status</small></span></div><p>{g.installed ? 'Your server is connected. Open its workspace to manage modules, embeds and logs.' : g.error || 'Prix is ready to be added to this server.'}</p><div className="server-card-actions">{g.installed ? <Button asChild><Link href={`/dashboard?guild=${g.id}`}>Manage server <span>↗</span></Link></Button> : g.installed === false && g.manager ? <Button variant="outline" asChild><Link href={`/setup?tier=free&guild=${g.id}`}>Add Prix <span>↗</span></Link></Button> : <Button variant="outline" onClick={load}>Retry verification</Button>}</div></article>;
  return <div className="public-shell"><PublicHeader /><main className="public-page servers-page"><div className="servers-page-heading"><div><span className="public-kicker">YOUR WORKSPACE</span><h1>Your servers.</h1><p>Only servers your account can manage appear here. Member counts come from Discord.</p></div><img src="/prix-logo.jpg" alt="Prix" className="servers-page-logo" /></div>{error && <p className="setup-error" role="alert">{error}</p>}{login ? <Button asChild><a href="/api/auth/login?next=/servers">Continue with Discord</a></Button> : <><div className="public-filter"><Input aria-label="Search servers" placeholder="Find your server" value={search} onChange={e => setSearch(e.target.value)} /><Button variant="outline" onClick={load}>Refresh servers</Button></div>{!servers ? <p>Checking your servers…</p> : <><div className="servers-section-heading"><div><span className="public-kicker">CONNECTED</span><h2>Prix is installed</h2></div><b>{installed?.length ?? 0} servers</b></div>{!installed?.length && <p>No installed servers found for this account yet.</p>}<div className="server-grid">{installed?.filter(g => g.name.toLowerCase().includes(search.toLowerCase())).map(card)}</div><div className="servers-section-heading servers-section-heading-secondary"><div><span className="public-kicker">DISCOVER</span><h2>Add Prix to another server</h2></div></div><div className="server-grid">{available?.filter(g => g.name.toLowerCase().includes(search.toLowerCase())).map(card)}</div>{!servers.length && <p>You need Manage Server or Administrator permission to add Prix. Switch your Discord account if needed.</p>}</>}</>}</main><PublicFooter /></div>;
}
