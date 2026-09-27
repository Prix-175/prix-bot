/* setup flow ki screen aur buttons. Data save/read API routes ke through hota hai. */
"use client";
import {FREE_ACCESS_MODE} from "../../../shared/src/access-mode.js";

import { BetaNotice } from "./beta-notice";
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PublicHeader, PublicFooter, rupees, type PublicCatalog } from './public-site';
import { requestJson } from '@/lib/browser-request';
import type { GuildSettings } from '@/lib/prix-types';
export function SetupFlow() {
  const [catalog, setCatalog] = useState<PublicCatalog | null>(null),
    [tierId, setTierId] = useState(FREE_ACCESS_MODE ? 'free' : ''),
    [price, setPrice] = useState(0),
    [guildId, setGuildId] = useState(''),
    [servers, setServers] = useState<any[]>([]),
    [session, setSession] = useState<any>(null),
    [resources, setResources] = useState<any>(null),
    [settings, setSettings] = useState<GuildSettings | null>(null),
    [step, setStep] = useState(0),
    [error, setError] = useState(''),
    [busy, setBusy] = useState(false),
    [promo, setPromo] = useState(''),
    [quote, setQuote] = useState<any>(null),
    [simulated, setSimulated] = useState(false),
    [requestId, setRequestId] = useState('');
  const tier = catalog?.tiers.find(t => t.id === tierId),
    free = !!tier?.free;
  const nextPath = () => '/setup?' + new URLSearchParams({
    tier: tierId,
    price: String(price),
    ...(guildId ? {
      guild: guildId
    } : {})
  }).toString();
  async function load() {
    setError('');
    setBusy(true);
    try {
      const c = await requestJson('/api/public/catalog');
      setCatalog(c);
      const s = await requestJson('/api/auth/session');
      setSession(s);
      if (s.authenticated) setServers((await requestJson('/api/servers')).servers);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  useEffect(() => {
    const p = new URLSearchParams(location.search);
    setTierId(FREE_ACCESS_MODE ? 'free' : p.get('tier') ?? '');
    setPrice(Number(p.get('price') ?? 0));
    setGuildId(p.get('guild') ?? '');
    setRequestId(crypto.randomUUID());
    void load();
  }, []);
  useEffect(() => {
    if (!quote) return;
    setQuote(null);
    setRequestId(crypto.randomUUID());
  }, [promo, tierId, price, guildId]);
  async function connect() {
    if (!guildId) return;
    setBusy(true);
    setError('');
    try {
      const [rs, st] = await Promise.all([requestJson('/api/guild-resources/' + guildId), requestJson('/api/guild-settings/' + guildId)]);
      setResources(rs);
      setSettings(st);
      setStep(1);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function finish() {
    if (!settings) return;
    setBusy(true);
    setError('');
    try {
      const result = await requestJson('/api/guild-settings/' + guildId, {
        method: 'PUT',
        headers: {
          'content-type': 'application/json'
        },
        body: JSON.stringify({
          ...settings,
          onboarding: {
            ...settings.onboarding,
            completed: true,
            completedAt: new Date().toISOString()
          }
        })
      });
      setSettings(result);
      setStep(free && !FREE_ACCESS_MODE ? 5 : 4);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  async function testCheckout(simulate = false) {
    if (!catalog || !tier) return;
    setBusy(true);
    setError('');
    try {
      const q = await requestJson('/api/billing-test/' + guildId, {
        method: 'POST',
        headers: {
          'content-type': 'application/json'
        },
        body: JSON.stringify({
          tierId,
          priceIndex: price,
          promoCode: promo,
          catalogVersion: catalog.version,
          simulate,
          requestId
        })
      });
      setQuote(q);
      if (simulate) setSimulated(true);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  const planAlreadyActive = !free && settings?.plan === tier?.code;
  const paidGate = !FREE_ACCESS_MODE && step === 1 && !free && !planAlreadyActive && !simulated;
  const done = step === (free && !FREE_ACCESS_MODE ? 5 : 4);
  return <div className="public-shell"><PublicHeader invite={catalog?.website.discordInvite} /><main className="public-page setup-layout"><BetaNotice setup /><span className="public-kicker">SERVER SETUP</span><h1>{done ? 'Your server is ready.' : FREE_ACCESS_MODE ? 'Set up Prix' : tier ? `Set up ${tier.name}` : 'Choose a plan first.'}</h1><p>{FREE_ACCESS_MODE ? 'Choose your server and configure Prix.' : tier ? `${tier.name} · ${free ? 'All available features are currently free' : tier.prices[price] ? rupees(tier.prices[price].amountPaise) + ' / ' + tier.prices[price].label : 'Choose an available period'}` : 'Start on the plans page to compare what is included.'}</p>{error && <p className="setup-error" role="alert">{error}</p>}
 {!tier ? <Button asChild><Link href={FREE_ACCESS_MODE ? "/setup?tier=free" : "/plans"}>{FREE_ACCESS_MODE ? "Start server setup" : "View plans"}</Link></Button> : !session?.authenticated ? <div className="setup-card"><h2>Connect your Discord account</h2><p>Select a server you manage before continuing. Your settings apply to the selected server.</p><Button asChild><a href={'/api/auth/login?next=' + encodeURIComponent(nextPath())}>Continue with Discord</a></Button><Button variant="outline" onClick={load}>Check sign-in again</Button></div> : step === 0 ? <div className="setup-card"><h2>Choose your server</h2><select aria-label="Server for setup" value={guildId} onChange={e => {
          setGuildId(e.target.value);
          setResources(null);
          setSettings(null);
        }}><option value="">Choose a server</option>{servers.map(g => <option key={g.id} value={g.id}>{g.name}{g.installed ? ' · Prix installed' : ''}</option>)}</select>{guildId && <><Button asChild variant="outline"><a href={'/api/invite/' + guildId} target="_blank" rel="noreferrer">Authorize Prix in Discord</a></Button><p>After Discord confirms Prix was added, check the connection here.</p><Button disabled={busy} onClick={connect}>{busy ? 'Checking…' : 'Prix is added — continue'}</Button></>}<Button variant="ghost" onClick={load}>Refresh server list</Button><Link href="/servers">Back to servers</Link></div> : paidGate ? <div className="setup-card"><h2>{planAlreadyActive ? 'Your plan is active' : 'Checkout preview'}</h2><p>Selected server: {resources?.guild.name}. Live payments are not available yet. No card details, UPI PIN or money are collected here.</p><div className="setup-benefits"><span>UPI / GPay — not connected</span></div>{session.isOwner ? <><label>Promo code<Input value={promo} maxLength={32} onChange={e => setPromo(e.target.value.toUpperCase())} /></label><Button variant="outline" disabled={busy} onClick={() => testCheckout(false)}>Preview total</Button>{quote && <div><p>Subtotal: {rupees(quote.subtotalPaise)}</p><p>Discount: {rupees(quote.discountPaise)}</p><b>Preview total: {rupees(quote.totalPaise)}</b></div>}<Button disabled={busy || !quote} onClick={() => testCheckout(true)}>Simulate checkout · no payment</Button><small>Owner preview only. Simulation does not activate premium. Use Plan Maker → Website & test access to test a tier on your private server.</small></> : <p>You can try the checkout demo below, or start with Free forever.</p>}<Button asChild><Link href={'/checkout-demo?tier=' + encodeURIComponent(tierId)}>Try checkout demo · no payment</Link></Button><Button asChild variant="outline"><Link href={'/plans?guild=' + guildId}>Choose Free or another plan</Link></Button></div> : <>
 <div className="setup-steps">{(free && !FREE_ACCESS_MODE ? ['Prefix', 'Updates channel', 'Optional upgrade', 'Explore'] : ['Prefix', 'Updates channel', 'Explore']).map((s, i) => <span className={step === i + 1 ? 'active' : ''} key={s}>{i + 1}. {s}</span>)}</div>
 {(simulated || planAlreadyActive) && step === 1 && <div className="setup-success"><h2>{simulated ? 'Checkout preview completed' : 'Congratulations — ' + tier.name + ' is active!'}</h2><p>{simulated ? 'No payment was made and no premium access was granted. Here is what this tier includes:' : 'Your server has access to:'}</p><div className="setup-benefits">{tier.features.filter(f => f.value > 0).map(f => <span key={f.id}>{f.label} · {f.value}</span>)}</div></div>}
 <div className="setup-card">{step === 1 ? <><h2>1. Pick your prefix</h2><p>Slash commands also work. Your prefix can contain 1–5 characters without spaces.</p><label>Prefix<Input autoFocus value={settings?.prefix ?? ''} maxLength={5} onChange={e => setSettings(s => s ? {
                ...s,
                prefix: e.target.value
              } : s)} /></label><Button disabled={!settings || !/^\S{1,5}$/.test(settings.prefix)} onClick={() => setStep(2)}>Continue</Button></> : step === 2 ? <><h2>2. Choose an updates channel</h2><p>Choose where you want Prix updates. This preference is saved; release announcements are not sent automatically in this build.</p><label>Updates channel<select value={settings?.onboarding.updateChannelId ?? ''} onChange={e => setSettings(s => s ? {
                ...s,
                onboarding: {
                  ...s.onboarding,
                  updateChannelId: e.target.value
                }
              } : s)}><option value="">No updates channel</option>{resources?.channels.map((c: any) => <option key={c.id} value={c.id}>#{c.name}</option>)}</select></label><div className="setup-actions"><Button variant="outline" onClick={() => setStep(1)}>Back</Button><Button onClick={() => setStep(3)}>Continue</Button></div></> : free && !FREE_ACCESS_MODE && step === 3 ? <><h2>3. Want more customization?</h2><p>Compare premium command access and response editing. You can continue with Free without payment.</p><div className="setup-benefits">{catalog?.tiers.filter(t => !t.free).map(t => <span key={t.id}>{t.name} · {t.commandCount} commands</span>)}</div><Button asChild variant="outline"><Link href={'/plans?guild=' + guildId}>Compare premium plans</Link></Button><Button onClick={() => setStep(4)}>No thanks — keep Free</Button><Button variant="ghost" onClick={() => setStep(2)}>Back</Button></> : done ? <><h2>Setup complete.</h2><p>Use /help for command instructions. Open the dashboard to manage modules and server settings.</p><div className="setup-actions"><Button asChild><Link href={'/dashboard?guild=' + guildId}>Open dashboard</Link></Button><Button asChild variant="outline"><Link href="/commands">View commands</Link></Button></div></> : <><h2>{free && !FREE_ACCESS_MODE ? '4' : '3'}. Review setup</h2><p>Your prefix: <b>{settings?.prefix}</b></p><p>Updates: {resources?.channels.find((c: any) => c.id === settings?.onboarding.updateChannelId)?.name ?? 'No channel selected'}</p><p>Open Modules for category settings, Commands for examples, and Logs for recorded server activity.</p>{simulated && <p>Preview only: your server keeps its existing tier.</p>}<div className="setup-actions"><Button variant="outline" onClick={() => setStep(free && !FREE_ACCESS_MODE ? 3 : 2)}>Back</Button><Button disabled={busy} onClick={finish}>{busy ? 'Saving…' : 'Save setup'}</Button></div></>}{!done && <Button variant="ghost" onClick={() => {
            if (window.confirm('Leave setup? Unsaved prefix and channel choices will be discarded.')) location.href = '/servers';
          }}>Cancel setup</Button>}</div></>}
 </main><PublicFooter site={catalog?.website} /></div>;
}
