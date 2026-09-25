/* test checkout ki screen aur buttons. Data save/read API routes ke through hota hai. */
"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from "@/components/ui/select";
import type { CommercialCatalog } from "@/lib/commercial-types";
const money = (paise: number) => new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR"
}).format(paise / 100);
type Quote = {
  totalPaise: number;
  subtotalPaise: number;
  discountPaise: number;
  status?: string;
  message?: string;
  id?: string;
};
export function TestCheckout({
  guildId,
  catalog
}: {
  guildId: string;
  catalog: CommercialCatalog | null;
}) {
  const [tierId, setTierId] = useState(""),
    [priceIndex, setPriceIndex] = useState("0"),
    [promoCode, setPromoCode] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [quote, setQuote] = useState<Quote | null>(null),
    [requestId, setRequestId] = useState("");
  const tiers = catalog?.tiers.filter(t => t.active && t.prices.length) ?? [],
    tier = tiers.find(t => t.id === tierId) ?? tiers[0];
  const reset = () => {
    setQuote(null);
    setRequestId("");
  };
  async function submit(simulate: boolean) {
    if (!catalog || !tier) return;
    setBusy(true);
    setError("");
    try {
      const id = requestId || crypto.randomUUID();
      setRequestId(id);
      const r = await fetch("/api/billing-test/" + guildId, {
        method: "POST",
        headers: {
          "content-type": "application/json"
        },
        body: JSON.stringify({
          tierId: tier.id,
          priceIndex: Number(priceIndex),
          promoCode,
          catalogVersion: catalog.version,
          simulate,
          requestId: id
        })
      });
      const data = (await r.json()) as Quote & {
        error?: string;
      };
      if (!r.ok) throw new Error(data.error ?? "Checkout request failed");
      setQuote(data);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }
  return <section className="prix-section"><div className="prix-section-body"><p className="prix-eyebrow">TEST MODE • NO CHARGE</p><h1>Checkout preview</h1><p>This simulates checkout using saved prices and owner-configured promo codes. It does not contact FamApp, collect money or activate a plan.</p>{!tier ? <p>No active priced plans. The Prix owner can add a test price in Plan Maker.</p> : <><div className="prix-form-grid"><label className="prix-field"><span>Tier</span><Select value={tier.id} onValueChange={v => {
              setTierId(v);
              setPriceIndex("0");
              reset();
            }}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{tiers.map(t => <SelectItem key={t.id} value={t.id}>{t.name}</SelectItem>)}</SelectContent></Select></label><label className="prix-field"><span>Billing period</span><Select value={priceIndex} onValueChange={v => {
              setPriceIndex(v);
              reset();
            }}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent>{tier.prices.map((p, n) => <SelectItem key={n} value={String(n)}>{p.label} • {money(p.amountPaise)}</SelectItem>)}</SelectContent></Select></label><label className="prix-field"><span>Promo code (optional)</span><Input value={promoCode} maxLength={32} onChange={e => {
              setPromoCode(e.target.value.toUpperCase());
              reset();
            }} /></label></div><Button disabled={busy} onClick={() => submit(false)}>Preview total</Button>{quote && <div className="prix-section"><p>Subtotal: {money(quote.subtotalPaise)}</p><p>Discount: {money(quote.discountPaise)}</p><h2>Simulated total: {money(quote.totalPaise)}</h2><p>Actual charge: ₹0.00</p>{quote.status === "SIMULATED" ? <div role="status"><b>Simulation complete</b><p>{quote.message ?? "No payment was taken. Your server plan is unchanged."}</p><small>Test reference: {quote.id}</small></div> : <Button disabled={busy} onClick={() => submit(true)}>Simulate checkout — no charge</Button>}</div>}</>}{error && <p role="alert" className="prix-error">{error}</p>}</div></section>;
}
