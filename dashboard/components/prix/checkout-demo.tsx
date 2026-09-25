/* This page uses only /api/public/catalog. No billing/owner/entitlement write calls. */
"use client";
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { requestJson } from '@/lib/browser-request';
import { PublicHeader, PublicFooter, rupees, type PublicCatalog } from './public-site';
import { checkoutDemoResult } from '../../../shared/src/checkout-demo.js';
export default function CheckoutDemo() {
  const [catalog,setCatalog]=useState<PublicCatalog|null>(null),[tierId,setTierId]=useState(''),[priceIndex,setPriceIndex]=useState(0),[result,setResult]=useState<ReturnType<typeof checkoutDemoResult>|null>(null);
  const [busy,setBusy]=useState(true),[error,setError]=useState('');
  async function load() {
    setBusy(true);setError('');setResult(null);
    try {
      const value=await requestJson('/api/public/catalog');
      setCatalog(value);
      const params=new URLSearchParams(window.location.search);
      setTierId(current=>value.tiers.some((t:any)=>t.id===current)?current:value.tiers.find((t:any)=>t.id===params.get('tier'))?.id??value.tiers[0]?.id??'');
      setPriceIndex(0);
    }catch(e){setError(e instanceof Error?e.message:'Plans could not load.');}
    finally {setBusy(false);}
  }
  useEffect(()=>{void load();},[]);
  const tier=catalog?.tiers.find(t=>t.id===tierId),price=tier?.prices[priceIndex];
  function simulate(outcome:'success'|'failed'|'cancelled') {
    try {setResult(checkoutDemoResult(catalog,{tierId,priceIndex,outcome}));setError('');}
    catch(e){setError(e instanceof Error?e.message:'Could not show demo.');}
  }
  return <div className="public-shell"><PublicHeader/><main className="public-page demo16-page">
    <div className="demo16-notice"><b>CHECKOUT DEMO · ₹0 CHARGED</b><span>Available to everyone. No sign-in, payment details or server access required.</span></div>
    <h1>Try the checkout flow</h1><p>Choose a saved public plan and preview its confirmation, failure or cancellation screen. This demo never changes your server’s tier.</p>
    {error&&<p role="alert" className="setup-error">{error}</p>}
    {busy?<p role="status">Loading published plans…</p>:!catalog?<Button onClick={load}>Retry loading plans</Button>:!catalog.tiers.length?<p>No public plans are available yet.</p>:<div className="demo16-grid">
      <section className="demo16-card"><h2>1. Select a plan</h2><div className="demo16-plans">{catalog.tiers.map(t=><button type="button" key={t.id} aria-pressed={tierId===t.id} onClick={()=>{setTierId(t.id);setPriceIndex(0);setResult(null);}}><b>{t.name}</b><small>{t.free?'Free forever':t.description}</small></button>)}</div>
      {tier&&!tier.free&&<label>Period<select value={priceIndex} onChange={e=>{setPriceIndex(Number(e.target.value));setResult(null);}}>{tier.prices.map((p,i)=><option key={i} value={i}>{p.label} · {rupees(p.amountPaise)}</option>)}</select></label>}
      <h2>2. Review demo</h2><dl className="demo16-totals"><dt>Plan</dt><dd>{tier?.name}</dd><dt>Published price</dt><dd>{tier?.free?'Free':price?rupees(price.amountPaise):'Period unavailable'}</dd><dt>Actual charge</dt><dd>₹0 — demonstration only</dd><dt>Automatic renewal</dt><dd>Off</dd><dt>Plan access granted</dt><dd>None</dd></dl>
      <p className="prix-note">No QR code, UPI PIN, password or card details are requested. Promo validation and real payment processing are not part of this public demo.</p>
      <div className="prix-bulk-actions"><Button disabled={!tier||(!tier.free&&!price)} onClick={()=>simulate('success')}>Show success screen</Button><Button variant="outline" disabled={!tier||(!tier.free&&!price)} onClick={()=>simulate('failed')}>Show failure</Button><Button variant="outline" disabled={!tier||(!tier.free&&!price)} onClick={()=>simulate('cancelled')}>Show cancellation</Button></div>
      </section>
      <section className="demo16-card" aria-live="polite"><span className="public-kicker">CONFIRMATION PREVIEW</span><h2>{result?result.outcome==='success'?'Demo successful':result.outcome==='failed'?'Demo failed':'Demo cancelled':'Preview the result'}</h2><p>{result?.message??'Choose an outcome to see the screen a user would receive.'}</p>
      {result&&<><p><b>{result.tierName}</b> · {result.period}</p><p>Published price: {rupees(result.displayedPricePaise)} · Charged: ₹0</p>{result.outcome==='success'&&<details open><summary>Features shown for this plan</summary><ul className="demo16-features">{result.features.map((f:any)=><li key={f.id}><span>{f.label}</span><b>{f.value||'Not included'}</b></li>)}</ul></details>}<Button variant="outline" onClick={()=>setResult(null)}>Reset demo result</Button></>}
      <div className="prix-bulk-actions"><Button asChild variant="outline"><Link href="/plans">Back to plans</Link></Button><Button asChild variant="outline"><Link href="/servers">Manage servers</Link></Button></div></section>
    </div>}
    <Button className="mt-5" variant="outline" disabled={busy} onClick={load}>Refresh published plans</Button>
  </main><PublicFooter site={catalog?.website}/></div>;
}
