/* public site ki screen aur buttons. Data save/read API routes ke through hota hai. */
"use client";
import {FREE_ACCESS_MODE} from "../../../shared/src/access-mode.js";

import CommandLibrary from "./command-library";
import { useEffect, useState } from 'react';
import { ContactOptions } from "./beta-notice";
import SupportForm from "./support-form";
import Link from 'next/link';
import { Bot, ArrowUpRight, ShieldCheck, Ticket, SlidersHorizontal, Command, Check, Minus, RefreshCw, LogOut, ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { requestJson } from '@/lib/browser-request';
import { WEBSITE_DEFAULTS } from '../../../shared/src/public-site.js';
import { COMMAND_CATALOG, COMMAND_CATEGORIES } from '../../../shared/src/command-catalog.js';
export type PublicTier = {
  id: string;
  code: string;
  name: string;
  description: string;
  color: string;
  free: boolean;
  prices: {
    label: string;
    months: number;
    amountPaise: number;
  }[];
  commandCount: number;
  features: {
    id: string;
    label: string;
    value: number;
    kind: string;
  }[];
};
export type PublicCatalog = {
  version: number;
  website: typeof WEBSITE_DEFAULTS;
  tiers: PublicTier[];
};
export const rupees = (n: number) => new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 2
}).format(n / 100);
export function PublicHeader({
  invite = ''
}: {
  invite?: string;
}) {
  const [session, setSession] = useState<any>(null),
    [error, setError] = useState('');
  useEffect(() => {
    requestJson('/api/auth/session').then(setSession).catch(e => setError(e.message));
  }, []);
  return <header className="public-nav"><Link href="/" className="public-brand"><img src="/prix-logo.jpg" alt="" className="prix-logo" />PRIX <small>PUBLIC BOT</small></Link><nav aria-label="Main navigation">{invite && <a href={invite} target="_blank" rel="noreferrer">Prix Discord <ArrowUpRight size={14} /></a>}<Link href="/features">Features</Link><Link href="/commands">Commands</Link>{!FREE_ACCESS_MODE && <Link href="/plans">Plans</Link>}<Link href="/docs">Docs</Link><Link href="/help">Help</Link><Link href="/status">Status</Link>{!FREE_ACCESS_MODE && <Link href="/checkout-demo">Checkout demo</Link>}</nav><div className="public-account">{session?.authenticated ? <details><summary>{session.user.username}<ChevronDown size={14} /></summary><div><small>{session.user.id}</small><Link href="/servers">Switch server</Link>{!FREE_ACCESS_MODE && <Link href="/subscription">My subscription</Link>}{session.isOwner && <Link href="/owner">{FREE_ACCESS_MODE ? "Owner settings" : "Plan Maker"}</Link>}<button onClick={async () => {
            await requestJson('/api/auth/session', {
              method: 'DELETE'
            });
            if ((window as any).PRIX_CONFIG) window.dispatchEvent(new CustomEvent('prix-login', {detail:'/servers'})); else location.href = '/api/auth/login?next=/servers';
          }}>Switch account</button><button onClick={async () => {
            await requestJson('/api/auth/session', {
              method: 'DELETE'
            });
            location.href = '/';
          }}><LogOut size={14} />Sign out</button></div></details> : <Button variant="outline" asChild><a href="/api/auth/login?next=/servers">{error ? 'Retry sign in' : 'Sign in with Discord'}</a></Button>}</div></header>;
}
export function PublicFooter({
  site = WEBSITE_DEFAULTS
}: {
  site?: typeof WEBSITE_DEFAULTS;
}) {
  return <footer className="public-footer"><div><Link href="/" className="public-brand"><img src="/prix-logo.jpg" alt="" className="prix-logo" />PRIX</Link><p>Discord server management<br />and community tools.</p></div><div><b>Explore</b><Link href={FREE_ACCESS_MODE ? "/setup?tier=free" : "/plans"}>Add to server</Link><Link href="/servers">Manage server</Link><Link href="/commands">Commands</Link></div><div><b>Legal</b><Link href="/legal">Trust & policies</Link><Link href="/terms">Terms of service</Link><Link href="/privacy">Privacy policy</Link>{!FREE_ACCESS_MODE && <Link href="/refunds">Refunds & cancellation</Link>}</div><div><b>Get in touch</b><Link href="/contact">Contact us</Link>{site.discordInvite && <a href={site.discordInvite} target="_blank" rel="noreferrer">Prix Discord server</a>}<Link href="/status">Service status</Link></div><small className="public-copyright">© {new Date().getFullYear()} Prix. An independent Discord bot.</small></footer>;
}
export function PlanCards({
  catalog,
  guildId
}: {
  catalog: PublicCatalog;
  guildId?: string;
}) {
  const [months, setMonths] = useState(1);
  const periods = [...new Set(catalog.tiers.flatMap(t => t.prices.map(p => p.months)))].sort((a, b) => a - b);
  return <><div className="plan-periods" aria-label="Billing duration">{periods.map(n => <Button key={n} variant={months === n ? 'default' : 'outline'} onClick={() => setMonths(n)}>{n === 12 ? 'Yearly' : n === 1 ? 'Monthly' : `${n} months`}</Button>)}</div><div className="public-plans">{catalog.tiers.map(t => {
        const index = t.prices.findIndex(p => p.months === months),
          price = t.prices[index];
        return <article className="public-plan" key={t.id} style={{
          '--plan-color': t.color
        } as React.CSSProperties}><span className="plan-name">{t.name}</span><h2>{t.free ? 'Free forever' : price ? rupees(price.amountPaise) : 'Unavailable'}</h2><p>{t.free ? 'No payment details needed.' : price ? `Total for ${price.label}. One-time payment; no automatic renewal.` : 'Choose a different billing period.'}</p><p>{t.description}</p><Button disabled={!t.free && !price} asChild={t.free || !!price}>{t.free || price ? <Link href={`/setup?tier=${encodeURIComponent(t.id)}&price=${Math.max(0, index)}${guildId ? '&guild=' + encodeURIComponent(guildId) : ''}`}>{t.free ? 'Start free' : `Choose ${t.name}`}<ArrowUpRight size={16} /></Link> : <span>Period not available</span>}</Button><Link className="demo16-link" href={`/checkout-demo?tier=${encodeURIComponent(t.id)}`}>Try checkout demo · ₹0 charged</Link>{!t.free && <p>Account access · up to 10 linked servers</p>}<b>{t.commandCount} commands included</b><ul>{t.features.map(f => <li key={f.id} className={f.value ? '' : 'not-included'}>{f.value ? <Check size={16} /> : <Minus size={16} />}<span>{f.label}</span><strong>{f.value || '—'}</strong></li>)}</ul></article>;
      })}</div></>;
}
export function PublicSite({
  page
}: {
  page: 'home' | 'plans' | 'commands' | 'help' | 'status' | 'terms' | 'privacy' | 'refunds' | 'contact';
}) {
  const [catalog, setCatalog] = useState<PublicCatalog | null>(null),
    [error, setError] = useState(''),
    [search, setSearch] = useState(''),
    [category, setCategory] = useState('all'),
    [status, setStatus] = useState<any>(null);
  const load = () => {
    setError('');
    requestJson('/api/public/catalog').then(setCatalog).catch(e => setError(e.message));
  };
  useEffect(() => {
    if (['home', 'plans', 'status'].includes(page)) load();
    if (page === 'status') requestJson('/api/public/status').then(setStatus).catch(e => setStatus({
      error: e.message
    }));
    const onFocus = () => {
      if (['home', 'plans', 'status'].includes(page)) load();
    };
    window.addEventListener('focus', onFocus);
    return () => window.removeEventListener('focus', onFocus);
  }, [page]);
  const site = catalog?.website ?? WEBSITE_DEFAULTS;
  const cta = <div className="public-actions"><Button size="lg" asChild><Link href={FREE_ACCESS_MODE ? "/setup?tier=free" : "/plans"}>Add to server<ArrowUpRight /></Link></Button><Button size="lg" variant="outline" asChild><Link href="/servers">Manage server</Link></Button></div>;
  return <div className="public-shell"><PublicHeader invite={site.discordInvite} /><main>
 {page === 'home' ? <><section className="public-hero"><div className="public-hero-copy"><span className="public-kicker">DISCORD SERVER MANAGEMENT</span><h1>{site.headline}</h1><p>{site.description}</p>{cta}<small>Prix is a free-to-use Discord bot for moderation, tickets, roles and customization.</small></div><div className="hero-console" aria-label="Prix feature preview"><div className="console-top"><img src="/prix-logo.jpg" alt="" className="prix-logo" /><b>Prix</b><span>COMMUNITY TOOLKIT</span></div><div className="console-message"><span className="console-avatar"><img src="/prix-logo.jpg" alt="Prix" /></span><div><b>Prix <small>APP</small></b><div className="console-embed"><small>SERVER DASHBOARD</small><h3>Manage your server.</h3><p>Configure commands, permissions and support tools in one place.</p><div><span>Role settings</span><span>Ticket settings</span></div></div><span className="console-button">Open dashboard</span></div></div><div className="console-modules"><span><ShieldCheck />Moderation</span><span><Ticket />Tickets</span><span><SlidersHorizontal />Customization</span></div><small>Response design preview</small></div></section><section className="public-feature-band"><span>SERVER TOOLS IN ONE BOT</span><b>{COMMAND_CATEGORIES.length} categories</b><b>{COMMAND_CATALOG.length} commands</b><b>Your server settings</b></section><section className="public-feature-grid">{[[ShieldCheck, 'Moderation and AutoMod', 'Configure moderation actions, filters and staff permissions.'], [Ticket, 'Server tickets', 'Create ticket panels, assign support roles and manage requests.'], [SlidersHorizontal, 'Command customization', 'Set a prefix, control commands and design custom embeds and responses.']].map(([Icon, title, copy]: any) => <article key={title}><Icon /><h2>{title}</h2><p>{copy}</p></article>)}</section><section className="public-last-cta"><span className="public-kicker">SET UP PRIX</span><h2>Add Prix or manage an existing server.</h2>{cta}</section></> : page === 'plans' ? <section className="public-page"><span className="public-kicker">PLANS AND PRICING</span><h1>Choose a plan.</h1><p>Compare current plan prices, features and limits.</p>{catalog ? <PlanCards catalog={catalog} guildId={typeof window !== "undefined" ? new URLSearchParams(window.location.search).get("guild") ?? undefined : undefined} /> : <p>{error || 'Loading current plans…'}</p>}</section> : page === 'commands' ? <section className="public-page"><span className="public-kicker">THE COMMAND LIBRARY</span><h1>Commands and usage</h1><CommandLibrary /></section> : page === 'help' ? <section className="public-page reading"><span className="public-kicker">A QUICK START</span><h1>Set up Prix</h1>{[['1. Add Prix', 'Prix is a free-to-use Discord bot. Add it to your server to configure commands and customization.'], ['2. Connect your server', 'Sign in with Discord and choose a server you manage. Authorize Prix when Discord asks.'], ['3. Set the essentials', 'Choose your prefix and an optional updates channel. You can edit both later.'], ['4. Explore your modules', 'Open the dashboard, pick a category and configure its commands together.'], ['Need help?', 'Use /help in Discord for command examples. Prix needs permission to perform each action, and its role must be above roles it manages.']].map(([title, copy]) => <article key={title}><h2>{title}</h2><p>{copy}</p></article>)}<Button asChild><Link href="/commands">Browse commands</Link></Button></section> : page === 'status' ? <section className="public-page reading"><span className="public-kicker">SERVICE STATUS</span><h1>Service status</h1>{status ? <>{status.error ? <p role="alert">{status.error}</p> : <>{[['Dashboard API', status.api], ['Database', status.database], ['Redis', status.redis]].map(([label, ok]) => <div className="status-row" key={String(label)}><span>{label}</span><b>{ok ? 'Operational' : 'Unavailable'}</b></div>)}<p>Checked {new Date(status.checkedAt).toLocaleString()}</p></>}<p>Manage server verifies where Prix is installed. Discord connection status is not measured on this page.</p></> : <p>Checking services…</p>}<Button onClick={() => {
          setStatus(null);
          requestJson('/api/public/status').then(setStatus).catch(e => setStatus({
            error: e.message
          }));
        }}>Check again</Button></section> : page === 'contact' ? <section className="public-page reading"><span className="public-kicker">GET IN TOUCH</span><h1>Contact Prix</h1><div className="contact-direct"><ContactOptions /><p>Choose a contact option, or sign in to send a request below. Please do not include secrets.</p></div><SupportForm />{site.discordInvite && <p><a href={site.discordInvite}>Join the Prix Discord server</a></p>}</section> : <section className="public-page reading"><span className="public-kicker">PRIX LEGAL</span><h1>{{
            terms: 'Terms of service',
            privacy: 'Privacy policy',
            refunds: 'Refund policy'
          }[page]}</h1><div className="legal-text">{site[page] || 'This policy has not been published yet. Paid checkout stays unavailable until the service operator publishes the policies and contact details.'}</div></section>}
 {error && page !== 'plans' && <div className="public-load-error" role="status">Live information could not load. <Button variant="outline" onClick={load}><RefreshCw size={14} />Retry</Button><small>{error}</small></div>}
 </main><PublicFooter site={site} /></div>;
}
