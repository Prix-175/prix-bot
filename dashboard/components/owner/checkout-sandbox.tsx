/* Private test checkout. Real payment forms, PIN fields ya payment provider requests yahan nahi hain. */
"use client";
import { useRef, useState } from 'react';
import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { requestJson } from '@/lib/browser-request';
import { rupees } from '../prix/public-site';
import type { CommercialCatalog } from '@/lib/commercial-types';
export function CheckoutSandbox({catalog,disabled}:{catalog:CommercialCatalog;disabled:boolean}) {
  const [tierId,setTierId]=useState(''), [priceIndex,setPriceIndex]=useState(0), [promo,setPromo]=useState('');
  const [order,setOrder]=useState<any>(null), [busy,setBusy]=useState(false), [error,setError]=useState('');
  const requestId=useRef('');
  const tier=catalog.tiers.find(t=>t.id===tierId);
  const locked=disabled || busy || order?.status==='PENDING';
  function reset() { setOrder(null); requestId.current=''; setError(''); }
  async function action(name:'create'|'complete'|'fail'|'cancel'|'status') {
    if(busy || disabled) return;
    setBusy(true);setError('');
    if(!requestId.current) requestId.current=crypto.randomUUID();
    try {
      const body=name==='create'
        ? {action:name,requestId:requestId.current,tierId,priceIndex,promoCode:promo,catalogVersion:catalog.version}
        : {action:name,orderId:order.id};
      const result=await requestJson('/api/owner/checkout-sandbox',{method:'POST',body:JSON.stringify(body)});
      setOrder(result);
    } catch(e) {setError(e instanceof Error ? e.message : 'Test checkout failed.');}
    finally {setBusy(false);}
  }
  return <section className="rounded-2xl border border-violet-400/25 bg-[#111426] p-5 max-w-4xl">
    <p className="text-sm font-bold text-amber-200">LOCAL TEST · ₹0 CHARGED · OWNER ONLY</p>
    <h2 className="my-3 text-2xl font-semibold">Checkout security test</h2><Button asChild variant="outline"><Link href="/checkout-demo">Open public checkout demo</Link></Button>
    <p className="text-slate-300">Test a one-time purchase and confirmation on your private TEST_GUILD_ID. This does not connect to UPI, GPay, Paytm or PayPal. It cannot send or collect money.</p>
    <p className="mt-3 text-sm text-slate-400">Success activates the saved tier for 24 hours on the private test server. There is no automatic renewal. Existing active access is not overwritten; return the test server to Free in Website & test access first.</p>
    {disabled && <p className="mt-3 text-amber-200">Save or discard your Plan Maker edits before starting a test.</p>}
    <div className="grid gap-4 my-5 sm:grid-cols-2">
      <label className="grid gap-2">Saved tier<select aria-label="Saved test tier" className="rounded-lg border border-white/20 bg-[#171b31] p-3" disabled={locked} value={tierId} onChange={e=>{setTierId(e.target.value);setPriceIndex(0);reset();}}><option value="">Choose tier</option>{catalog.tiers.filter(t=>t.active&&t.code!=='FREE').map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select></label>
      <label className="grid gap-2">Period<select aria-label="Test period" className="rounded-lg border border-white/20 bg-[#171b31] p-3" disabled={locked || !tier} value={priceIndex} onChange={e=>{setPriceIndex(Number(e.target.value));reset();}}>{tier?.prices.map((p,i)=><option key={i} value={i}>{p.label} · {rupees(p.amountPaise)}</option>)}</select></label>
      <label className="grid gap-2">Promo code<Input disabled={locked} maxLength={32} value={promo} onChange={e=>{setPromo(e.target.value.toUpperCase());reset();}} /></label>
    </div>
    {error && <p role="alert" className="my-4 text-red-300">{error}</p>}
    {!order && <Button disabled={disabled || busy || !tier?.prices[priceIndex]} onClick={()=>action('create')}>{busy?'Preparing…':'Create test order'}</Button>}
    {order && <div className="rounded-xl border border-white/15 p-4" aria-live="polite">
      <b>{order.status==='SIMULATED'?'Test checkout complete':`Test order: ${order.status}`}</b>
      <p className="my-2">{order.message}</p>
      <dl className="grid grid-cols-2 gap-2 text-sm"><dt>Tier</dt><dd>{order.tierName}</dd><dt>Quoted total</dt><dd>{rupees(order.totalPaise)}</dd><dt>Actually charged</dt><dd>₹0 · no money</dd><dt>Commands in saved tier</dt><dd>{order.commandCount}</dd><dt>Automatic renewal</dt><dd>Off</dd>{order.accessExpiresAt&&<><dt>Test access expires</dt><dd>{new Date(order.accessExpiresAt).toLocaleString()}</dd></>}</dl>
      <p className="mt-3 text-xs text-slate-400 break-all">Test reference: {order.id}</p>
      <div className="mt-4 flex flex-wrap gap-3">{order.status==='PENDING'&&<><Button disabled={busy||disabled} onClick={()=>action('complete')}>Simulate success & activate test tier</Button><Button variant="outline" disabled={busy||disabled} onClick={()=>action('fail')}>Simulate failure</Button><Button variant="outline" disabled={busy||disabled} onClick={()=>action('cancel')}>Cancel test order</Button></>}<Button variant="outline" disabled={busy||disabled} onClick={()=>action('status')}>Refresh test status</Button>{order.status!=='PENDING'&&<Button variant="outline" disabled={busy||disabled} onClick={reset}>New test</Button>}{order.status==='SIMULATED'&&<Button asChild><Link href="/servers">Open server dashboard</Link></Button>}</div>
    </div>}
    <p className="mt-5 text-xs text-slate-400">Only synthetic payment events are used. Test receipt details are encrypted before storage; a reference, status and timestamps remain searchable. No PIN, password or real payment address is requested.</p>
  </section>;
}
