/* legal center ki screen aur buttons. Data save/read API routes ke through hota hai. */
"use client";
import {FREE_ACCESS_MODE} from "../../../shared/src/access-mode.js";

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { ArrowUpRight, ChevronDown, FileText, LockKeyhole, Search, ShieldCheck, SlidersHorizontal, FlaskConical, CreditCard, Cookie, Printer } from 'lucide-react';
import { PublicFooter, PublicHeader } from './public-site';
import { usePublicRuntime, ContactOptions } from './beta-notice';
import { POLICIES } from '../../lib/legal-policies';
import { requestJson } from '@/lib/browser-request';
import { WEBSITE_DEFAULTS } from '../../../shared/src/public-site.js';
const icons: Record<string, typeof FileText> = {terms:FileText,privacy:LockKeyhole,refunds:CreditCard,cookies:Cookie,'acceptable-use':SlidersHorizontal,beta:FlaskConical,security:ShieldCheck};
export default function LegalCenter({
  policyId
}: {
  policyId?: string;
}) {
  const {
    legal
  } = usePublicRuntime();
  const [query, setQuery] = useState(''),
    [expanded, setExpanded] = useState<Set<string>>(new Set()),
    [supplement, setSupplement] = useState('');
  const policy = POLICIES.find(p => p.id === policyId);
  useEffect(() => {
    setQuery('');
    setExpanded(new Set());
    setSupplement('');
    const target = window.location.hash.slice(1);
    if (target) setExpanded(new Set([target.split('--')[0]]));
    let active = true;
    if (['terms', 'privacy', 'refunds'].includes(policyId ?? '')) requestJson('/api/public/catalog').then(value => {
      const name = policyId as 'terms' | 'privacy' | 'refunds';
      if (active && typeof value.website?.[name] === 'string' && value.website[name] !== WEBSITE_DEFAULTS[name]) setSupplement(value.website[name]);
    }).catch(() => {});
    return () => {
      active = false;
    };
  }, [policyId]);
  const needle = query.trim().toLowerCase();
  const matches = (text: string) => !needle || text.toLowerCase().includes(needle);
  const sections = policy?.sections.filter(s => matches(s.title + ' ' + s.points.map(p => p.title + ' ' + p.text).join(' '))) ?? [];
  function toggle(id: string) {
    setExpanded(current => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);else next.add(id);
      return next;
    });
  }
  return <div className="public-shell legal-shell"><PublicHeader /><main className="legal-center">{FREE_ACCESS_MODE && <aside className="sub18-notice" role="note"><b>Prix is a free-to-use bot.</b> No payment is required to use its features.</aside>}
    <div className="legal-breadcrumb"><Link href="/">Prix</Link><span>/</span><Link href="/legal">Trust & policies</Link>{policy && <><span>/</span><span>{policy.short}</span></>}</div>
    <section className="legal-hero"><div><span className="public-kicker"><ShieldCheck size={14} /> PRIX POLICIES</span><h1>{policy?.title ?? <>Terms and policies</>}</h1><p>{policy?.summary ?? 'Read the terms for using Prix, how we handle your data and how to contact support.'}</p><div className="legal-meta"><span><i /> Prix</span><span>Updated {legal.updated}</span><span>{policy ? `${policy.sections.length} sections` : `${POLICIES.length} policies`}</span></div></div><div className="legal-orbit" aria-hidden="true"><ShieldCheck /><span>PRIX / TRUST CENTER</span></div></section>
    <div className="legal-tools"><label><Search size={18} /><input type="search" value={query} onChange={e => setQuery(e.target.value)} placeholder={policy ? 'Find a point in this policy…' : 'Search policies, privacy, data…'} aria-label="Search policies" /></label>{policy && <><button type="button" onClick={() => setExpanded(expanded.size === policy.sections.length ? new Set() : new Set(policy.sections.map(s => s.id)))}>{expanded.size === policy.sections.length ? 'Collapse all' : 'Expand all'}</button><button type="button" onClick={() => window.print()} aria-label="Print this policy"><Printer size={16} /> Print</button></>}</div>
    {!policy ? <div className="legal-grid">{POLICIES.filter(p => matches(p.title + ' ' + p.summary + ' ' + p.sections.map(s => s.points.map(x => x.text).join(' ')).join(' '))).map(p => {
          const Icon = icons[p.id] ?? FileText;
          return <Link href={p.path} className="legal-card" key={p.id}><div className="legal-card-top"><span><Icon size={24} /></span><ArrowUpRight size={20} /></div><small>{p.short}</small><h2>{p.title}</h2><p>{p.summary}</p><footer>{p.sections.length} sections <span>Read policy →</span></footer></Link>;
        })}</div> : <div className="legal-layout"><nav className="legal-sidebar" aria-label="Policy navigation"><small>EXPLORE POLICIES</small>{POLICIES.map((p, i) => {
            const Icon = icons[p.id] ?? FileText;
            return <Link key={p.id} href={p.path} aria-current={p.id === policy.id ? 'page' : undefined}><Icon size={17} />{p.title}</Link>;
          })}<div className="legal-side-contact"><b>Need clarification?</b><p>Ask us before you connect your server.</p><Link href="/contact">Contact Prix <ArrowUpRight size={14} /></Link></div></nav><article className="legal-document">
      {sections.length ? sections.map(s => <section key={s.id} id={s.id} className="legal-section"><button type="button" onClick={() => toggle(s.id)} aria-expanded={!!needle || expanded.has(s.id)} aria-controls={`points-${s.id}`}><span>{s.title}<small>{s.points.length} points</small></span><ChevronDown className={needle || expanded.has(s.id) ? 'rotated' : ''} size={20} /></button>{(!!needle || expanded.has(s.id)) && <div id={`points-${s.id}`} className="legal-points">{s.points.map(p => <section key={p.id} id={`${s.id}--${p.id}`}><h3>{p.title}<a href={`#${s.id}--${p.id}`} aria-label={`Link to ${p.title}`}>#</a></h3><p>{p.text}</p></section>)}</div>}</section>) : <div className="legal-empty"><Search /><h2>No matching points</h2><p>Try “data”, “support” or clear your search.</p><button onClick={() => setQuery('')}>Clear search</button></div>}
      {supplement && <section className="legal-supplement"><h2>Additional operator information</h2><p>{supplement}</p></section>}
      <div className="legal-operator"><small>SERVICE CONTACT</small><b>{legal.operator || 'Prix team'}</b>{legal.email ? <a href={`mailto:${legal.email}`}>{legal.email}</a> : <Link href="/contact?kind=privacy">Ask a policy question</Link>}<p>Use the contact form for access, correction or deletion requests. Include your server ID only when it is relevant to the request.</p></div>
    </article></div>}
    <section className="legal-contact"><div><span className="public-kicker">POLICY SUPPORT</span><h2>Contact us about a policy</h2><p>Choose where to reach us. Share only what is needed to help.</p></div><ContactOptions compact /></section>
    <div className="legal-print-copy" aria-hidden="true">{policy?.sections.map(s => <section key={s.id}><h2>{s.title}</h2>{s.points.map(p => <div key={p.id}><h3>{p.title}</h3><p>{p.text}</p></div>)}</section>)}</div>
  </main><PublicFooter /></div>;
}
