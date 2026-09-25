/* owner studio ki screen aur buttons. Data save/read API routes ke through hota hai. */
"use client";
import {FREE_ACCESS_MODE} from "../../../shared/src/access-mode.js";

import { CheckoutSandbox } from "./checkout-sandbox";
import { BulkPlans } from "./bulk-plans";
import { OwnerWebsiteEditor } from "./website-editor";
import { OwnerCommandPolicies } from "./command-policies";
import { requestJson, DashboardRequestError } from "@/lib/browser-request";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Bot, Command, Copy, KeyRound, Layers3, LockKeyhole, LogOut, Plus, RefreshCw, Save, Search, ShieldCheck, Tag, Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { Toaster } from "@/components/ui/sonner";
import { toast } from "sonner";
import type { CommercialCatalog, CommandCategory, CommandDefinition, PlanTierDefinition, PromoDefinition } from "@/lib/commercial-types";
type View = "tiers" | "commands" | "promos" | "website" | "checkout";
const money = new Intl.NumberFormat("en-IN", {
  style: "currency",
  currency: "INR",
  maximumFractionDigits: 0
});
const dateValue = (v: string | null) => {
  if (!v) return "";
  const d = new Date(v);
  return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};
const iso = (v: string) => v ? new Date(v).toISOString() : null;
const slug = (v: string) => v.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 48);
function Field({
  label,
  children,
  hint
}: {
  label: string;
  children: React.ReactNode;
  hint?: string;
}) {
  return <div className="grid gap-2"><Label>{label}</Label>{children}{hint && <p className="text-sm text-slate-400">{hint}</p>}</div>;
}
function Panel({
  title,
  description,
  children
}: {
  title: string;
  description: string;
  children: React.ReactNode;
}) {
  return <section className="rounded-2xl border border-white/8 bg-[#10141c]"><div className="border-b border-white/8 p-5"><h2 className="font-semibold">{title}</h2><p className="mt-1 text-sm text-slate-500">{description}</p></div><div className="grid gap-4 p-5">{children}</div></section>;
}
function Toggle({
  label,
  detail,
  checked,
  onChange
}: {
  label: string;
  detail: string;
  checked: boolean;
  onChange: (v: boolean) => void;
}) {
  return <div className="flex items-center justify-between gap-4 rounded-xl border border-white/8 bg-black/15 p-4"><div><p className="text-sm font-medium">{label}</p><p className="mt-1 text-sm text-slate-400">{detail}</p></div><Switch checked={checked} onCheckedChange={onChange} /></div>;
}
function Login({
  done
}: {
  done: () => void;
}) {
  return <main className="prix-unlock"><div className="prix-login"><LockKeyhole /><h1>Private owner console</h1><p>Only the Prix owner account can open this console.</p><Button asChild><a href="/api/auth/login?next=/owner">Continue with Discord</a></Button><Button variant="outline" onClick={done}>Check access again</Button><Link href="/">Back to server dashboard</Link></div></main>;
}
export function OwnerStudio() {
  const [auth, setAuth] = useState<"checking" | "locked" | "ready">("checking"),
    [catalog, setCatalog] = useState<CommercialCatalog | null>(null),
    [saved, setSaved] = useState(""),
    [commands, setCommands] = useState<CommandDefinition[]>([]),
    [categories, setCategories] = useState<CommandCategory[]>([]),
    [view, setView] = useState<View>(FREE_ACCESS_MODE ? "website" : "commands"),
    [tierId, setTierId] = useState(""),
    [promoId, setPromoId] = useState(""),
    [saving, setSaving] = useState(false),
    [saveError, setSaveError] = useState(""),
    [saveIssues, setSaveIssues] = useState<{path: string; message: string}[]>([]),
    [search, setSearch] = useState(""),
    [category, setCategory] = useState("all");
  const dirty = !!catalog && !!saved && JSON.stringify(catalog) !== saved;
  const tier = catalog?.tiers.find(t => t.id === tierId) ?? catalog?.tiers[0],
    promo = catalog?.promos.find(p => p.id === promoId) ?? catalog?.promos[0];
  async function load() {
    try {
      const [ca, co] = await Promise.all([requestJson("/api/owner/catalog"), requestJson("/api/owner/commands")]);
      setSaveError(""); setSaveIssues([]);
      setCatalog(ca);
      setSaved(JSON.stringify(ca));
      setCommands(co.commands ?? []);
      setCategories(co.categories ?? []);
      setTierId(x => x || ca.tiers[0]?.id || "");
      setPromoId(x => x || ca.promos[0]?.id || "");
      setAuth("ready");
    } catch (e) {
      if (e instanceof DashboardRequestError && [401, 403].includes(e.status)) {
        setAuth("locked");
        return;
      }
      toast.error(e instanceof Error ? e.message : "API unavailable");
      setAuth("ready");
    }
  }
  useEffect(() => {
    fetch("/api/owner/session").then(r => r.json()).then((j: any) => j.authenticated ? load() : setAuth("locked")).catch(() => setAuth("locked"));
  }, []);
  async function save() {
    if (!catalog) return;
    setSaving(true);
    setSaveError(""); setSaveIssues([]);
    const submitted = JSON.stringify(catalog);
    try {
      const j = await requestJson("/api/owner/catalog", {
        method: "PUT",
        headers: {
          "content-type": "application/json"
        },
        body: submitted
      });
      // Save ke dauran kiye edits ko response se overwrite mat karo.
      setCatalog(current => !current || JSON.stringify(current) === submitted ? j : { ...current, version: j.version, updatedAt: j.updatedAt });
      setSaved(JSON.stringify(j));
      toast.success(`Catalog v${j.version} saved`);
    } catch (e) {
      const message = e instanceof DashboardRequestError && e.status === 409
        ? "The saved catalog changed in another session. Your draft is still here. Download it before using Refresh."
        : e instanceof Error ? e.message : "Save failed";
      setSaveError(message);
      setSaveIssues(e instanceof DashboardRequestError ? e.details : []);
      toast.error(message);
    } finally {
      setSaving(false);
    }
  }
  function updateTier(patch: Partial<PlanTierDefinition>) {
    if (catalog && tier) setCatalog({
      ...catalog,
      tiers: catalog.tiers.map(t => t.id === tier.id ? {
        ...t,
        ...patch
      } : t)
    });
  }
  function updatePromo(patch: Partial<PromoDefinition>) {
    if (catalog && promo) setCatalog({
      ...catalog,
      promos: catalog.promos.map(p => p.id === promo.id ? {
        ...p,
        ...patch
      } : p)
    });
  }
  function addTier(source?: PlanTierDefinition) {
    if (!catalog) return;
    let id = slug(source ? `${source.name}-copy` : "new-tier"),
      n = 2;
    while (catalog.tiers.some(t => t.id === id)) id = `${slug(source?.name ?? "new-tier")}-${n++}`;
    let code = source ? `${source.code}_COPY`.slice(0, 24) : "NEW_TIER";
    while (catalog.tiers.some(t => t.code === code)) code = `NEW_TIER_${n++}`;
    const next = source ? {
      ...structuredClone(source),
      id,
      code,
      name: `${source.name} Copy`,
      active: false
    } : {
      id,
      code,
      name: "New Tier",
      description: "",
      color: "#45d6b0",
      priority: catalog.tiers.length * 10,
      active: false,
      seasonal: false,
      startsAt: null,
      endsAt: null,
      prices: [{
        interval: "MONTH" as const,
        months: 1,
        amountPaise: 0,
        label: "1 month"
      }],
      limits: structuredClone(catalog.tiers[0]?.limits ?? {}),
      commandIds: []
    };
    setCatalog({
      ...catalog,
      tiers: [...catalog.tiers, next]
    });
    setTierId(id);
  }
  function addPromo() {
    if (!catalog) return;
    const id = `promo-${Date.now()}`,
      next: PromoDefinition = {
        id,
        code: `PRIX20${catalog.promos.length + 1}`,
        description: "20% promotional discount",
        discountPercent: 20,
        active: false,
        startsAt: null,
        endsAt: null,
        maxRedemptions: 0,
        applicableTierIds: catalog.tiers.filter(t => t.code !== "FREE").map(t => t.id)
      };
    setCatalog({
      ...catalog,
      promos: [...catalog.promos, next]
    });
    setPromoId(id);
  }
  const shown = useMemo(() => commands.filter(c => (category === "all" || c.category === category) && (!search || `${c.id} ${c.summary} ${c.usage}`.toLowerCase().includes(search.toLowerCase()))), [commands, search, category]);
  if (auth === "checking") return <main className="grid min-h-screen place-items-center bg-[#080a0f]"><RefreshCw className="animate-spin text-[#7955ef]" /></main>;
  if (auth === "locked") return <Login done={load} />;
  return <div className="min-h-screen bg-[#080a0f] text-slate-100"><Toaster theme="dark" richColors /><header className="sticky top-0 z-40 border-b border-white/8 bg-[#080a0f]/90 backdrop-blur"><div className="mx-auto flex min-h-20 max-w-[1700px] items-center gap-3 px-4 sm:px-6"><img src="/prix-logo.jpg" alt="Prix" className="prix-logo" /><div><div className="flex items-center gap-2 font-bold">PRIX OWNER <Badge variant="outline" className="border-emerald-400/20 text-emerald-300"><ShieldCheck />Private</Badge></div><p className="text-sm text-slate-400">Plans, limits, promos and command access</p></div><div className="ml-auto flex flex-wrap gap-2"><Link href="/owner/email" className="rounded-lg border border-white/15 px-3 py-2 text-sm text-cyan-200">Support & email</Link><Link href="/servers" onClick={event => {
            if (dirty && !window.confirm("Discard unsaved plan edits?")) event.preventDefault();
          }} className="rounded-lg border border-white/15 px-3 py-2 text-sm text-violet-200">Dashboard</Link><Button variant="outline" size="sm" onClick={() => {
            if (!dirty || window.confirm("Discard unsaved plan edits and reload?")) void load();
          }}><RefreshCw />Refresh</Button><Button size="sm" disabled={!dirty || saving} onClick={save}>{saving ? <RefreshCw className="animate-spin" /> : <Save />}Save</Button><Button variant="ghost" size="icon-sm" onClick={async () => {
            await fetch("/api/auth/session", {
              method: "DELETE"
            });
            setAuth("locked");
          }}><LogOut /></Button></div></div></header><main className="mx-auto max-w-[1700px] p-4 sm:p-6">{saveError && <section role="alert" className="mb-5 rounded-xl border border-red-400/40 bg-red-500/10 p-4"><h2 className="font-semibold">Changes were not confirmed</h2><p>{saveError}</p>{saveIssues.length > 0 && <ul className="mt-2 list-disc pl-5">{saveIssues.map((issue, i) => <li key={i}>{issue.path}: {issue.message}</li>)}</ul>}<Button variant="outline" className="mt-3" onClick={() => {
      const url = URL.createObjectURL(new Blob([JSON.stringify(catalog, null, 2)], {type: "application/json"}));
      const link = document.createElement("a"); link.href = url; link.download = "prix-plan-draft.json"; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
    }}>Download unsaved draft</Button></section>}<div className="mb-6 flex flex-wrap items-end justify-between gap-4"><div><p className="text-xs font-bold uppercase tracking-[.18em] text-[#b99bff]">OWNER WORKSPACE</p><h1 className="mt-2 text-3xl font-semibold">{FREE_ACCESS_MODE ? "Owner settings" : "Plan Maker"}</h1>{!FREE_ACCESS_MODE && <a href="/owner/subscriptions" className="mr-5 text-sm text-violet-300">Account access →</a>}<a href="/owner/operations" className="text-sm text-cyan-300">Operations →</a><p className="mt-2 text-sm text-slate-400">Manage website content, support details and saved configuration.</p></div><Badge variant="outline" className="border-amber-400/20 p-3 text-amber-300">{FREE_ACCESS_MODE ? "Owner console" : "Checkout preview • no money collected"}</Badge></div><div className="mb-5 flex flex-wrap gap-2">{([["tiers", Layers3, "Tiers & pricing"], ["commands", Command, `Quick plan setup (${commands.length})`], ["promos", Tag, "Promo codes"], ["website", Layers3, FREE_ACCESS_MODE ? "Website settings" : "Website & test access"], ["checkout", ShieldCheck, "Checkout tests"]] as const).filter(([v])=>!FREE_ACCESS_MODE || v==="website").map(([v, I, l]) => <Button key={v} variant={view === v ? "default" : "outline"} onClick={() => setView(v)}><I />{l}</Button>)}</div>{!catalog ? <Panel title="API unavailable" description="Start Prix API and press Refresh."><span /></Panel> : <>{view === "checkout" && <CheckoutSandbox catalog={catalog} disabled={dirty || saving} />}{view === "website" && <OwnerWebsiteEditor catalog={catalog} onChange={website => setCatalog({
          ...catalog,
          website
        })} />}
{view === "tiers" && tier && <div className="grid gap-5 xl:grid-cols-[300px_1fr]"><aside className="rounded-2xl border border-white/8 bg-[#10141c] p-3"><div className="flex items-center justify-between p-2"><b>All tiers</b><Button size="icon-sm" variant="outline" onClick={() => addTier()}><Plus /></Button></div>{[...catalog.tiers].sort((a, b) => a.priority - b.priority).map(t => <button key={t.id} onClick={() => setTierId(t.id)} className={`mt-2 flex w-full items-center gap-3 rounded-xl border p-3 text-left ${t.id === tier.id ? "border-[#7955ef]/40 bg-[#7955ef]/10" : "border-transparent hover:bg-white/5"}`}><span className="size-3 rounded-full" style={{
                background: t.color
              }} /><span className="flex-1"><b className="block text-sm">{t.name}</b><small className="text-slate-500">{t.prices[0] ? money.format(t.prices[0].amountPaise / 100) : "Free forever"} • {t.commandIds.length} cmds</small></span></button>)}</aside><div className="grid gap-5"><Panel title="Identity & availability" description="Create normal or date-limited seasonal tiers."><div className="grid gap-4 md:grid-cols-4"><Field label="Name"><Input value={tier.name} onChange={e => updateTier({
                    name: e.target.value
                  })} /></Field><Field label="Code"><Input value={tier.code} disabled={JSON.parse(saved || '{"tiers":[]}').tiers.some((t: PlanTierDefinition) => t.id === tier.id)} onChange={e => updateTier({
                    code: e.target.value.toUpperCase().replace(/[^A-Z0-9_]/g, "").slice(0, 24)
                  })} /></Field><Field label="Priority"><Input type="number" value={tier.priority} onChange={e => updateTier({
                    priority: Number(e.target.value) || 0
                  })} /></Field><Field label="Colour"><Input type="color" value={tier.color} onChange={e => updateTier({
                    color: e.target.value
                  })} /></Field></div><Field label="Description"><Textarea value={tier.description} onChange={e => updateTier({
                  description: e.target.value
                })} /></Field><div className="grid gap-3 md:grid-cols-2"><Toggle label="Active" detail="Active tiers appear publicly. Save to publish." checked={tier.active} onChange={active => updateTier({
                  active
                })} /><Toggle label="Seasonal" detail="Useful for Diwali and limited plans." checked={tier.seasonal} onChange={seasonal => updateTier({
                  seasonal
                })} /></div>{tier.seasonal && <div className="grid gap-4 md:grid-cols-2"><Field label="Starts"><Input type="datetime-local" value={dateValue(tier.startsAt)} onChange={e => updateTier({
                    startsAt: iso(e.target.value)
                  })} /></Field><Field label="Ends"><Input type="datetime-local" value={dateValue(tier.endsAt)} onChange={e => updateTier({
                    endsAt: iso(e.target.value)
                  })} /></Field></div>}</Panel><Panel title="Pricing" description="Total price for the selected period, in rupees. Payment collection is not enabled.">{tier.prices.map((p, i) => <div key={i} className="grid gap-3 rounded-xl border border-white/8 p-4 md:grid-cols-[1fr_100px_150px_auto]"><Field label="Label"><Input value={p.label} onChange={e => updateTier({
                    prices: tier.prices.map((x, j) => j === i ? {
                      ...x,
                      label: e.target.value
                    } : x)
                  })} /></Field><Field label="Months"><Input type="number" min={1} value={p.months} onChange={e => updateTier({
                    prices: tier.prices.map((x, j) => j === i ? {
                      ...x,
                      months: Number(e.target.value) || 1
                    } : x)
                  })} /></Field><Field label="Price ₹"><Input type="number" min={0} value={p.amountPaise / 100} onChange={e => updateTier({
                    prices: tier.prices.map((x, j) => j === i ? {
                      ...x,
                      amountPaise: Math.round((Number(e.target.value) || 0) * 100)
                    } : x)
                  })} /></Field><Button variant="ghost" size="icon" className="self-end" onClick={() => updateTier({
                  prices: tier.prices.filter((_, j) => j !== i)
                })}><Trash2 /></Button></div>)}<Button variant="outline" onClick={() => updateTier({
                prices: [...tier.prices, {
                  interval: "CUSTOM",
                  months: 1,
                  amountPaise: 0,
                  label: "Custom"
                }]
              })}><Plus />Period</Button></Panel><Panel title="AutoMod word limit" description="The maximum configured blocked words for this tier."><Field label="Blocked words"><Input type="number" min={0} max={10000} value={tier.limits.blockedWords ?? 50} onChange={e => updateTier({
                  limits: {
                    ...tier.limits,
                    blockedWords: Number(e.target.value)
                  }
                })} /></Field></Panel><BulkPlans key={tier.id} catalog={catalog} tier={tier} onCatalogChange={setCatalog} /><OwnerCommandPolicies catalog={catalog} tier={tier} onChange={updateTier} /><div className="flex justify-between"><Button variant="outline" onClick={() => addTier(tier)}><Copy />Duplicate</Button><Button variant="destructive" disabled={catalog.tiers.length === 1 || tier.code === "FREE"} onClick={() => {
                if (!window.confirm("Delete this tier? Existing servers assigned to it will lose its command access after saving.")) return;
                const tiers = catalog.tiers.filter(t => t.id !== tier.id);
                setCatalog({
                  ...catalog,
                  tiers,
                  promos: catalog.promos.map(p => ({
                    ...p,
                    applicableTierIds: p.applicableTierIds.filter(id => id !== tier.id)
                  }))
                });
                setTierId(tiers[0].id);
              }}><Trash2 />Delete</Button></div></div></div>}
{view === "commands" && <><div className="prix-bulk-tier-choice"><label>Edit tier <select value={tier?.id ?? ""} onChange={e => setTierId(e.target.value)}>{catalog.tiers.map(t => <option key={t.id} value={t.id}>{t.name}</option>)}</select></label></div>{tier && <BulkPlans key={tier.id} catalog={catalog} tier={tier} onCatalogChange={setCatalog} />}<details className="bulk16-advanced"><summary>Advanced: individual command access table</summary><div className="overflow-hidden rounded-2xl border border-white/8 bg-[#10141c]"><div className="grid gap-3 border-b border-white/8 p-5 md:grid-cols-[1fr_200px]"><div className="relative"><Search className="absolute left-3 top-2.5 size-4 text-slate-500" /><Input className="pl-9" placeholder="Search command, use or permission" value={search} onChange={e => setSearch(e.target.value)} /></div><Select value={category} onValueChange={setCategory}><SelectTrigger className="w-full"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All categories</SelectItem>{categories.map(c => <SelectItem key={c.id} value={c.id}>{c.emoji} {c.name}</SelectItem>)}</SelectContent></Select></div><div className="overflow-x-auto"><table className="w-full min-w-[900px] text-sm"><thead><tr className="border-b border-white/8"><th className="sticky left-0 bg-[#10141c] p-4 text-left">Command & use</th>{catalog.tiers.map(t => <th key={t.id} className="p-4"><div>{t.name}</div><div className="mt-2 flex flex-col gap-2"><Button size="sm" variant="outline" onClick={() => setCatalog({
                          ...catalog,
                          tiers: catalog.tiers.map(x => x.id !== t.id ? x : {
                            ...x,
                            commandIds: [...new Set([...x.commandIds, ...shown.map(c => c.id)])]
                          })
                        })}>Allow shown</Button><Button size="sm" variant="ghost" onClick={() => setCatalog({
                          ...catalog,
                          tiers: catalog.tiers.map(x => x.id !== t.id ? x : {
                            ...x,
                            commandIds: x.commandIds.filter(id => !shown.some(c => c.id === id))
                          })
                        })}>Block shown</Button></div></th>)}</tr></thead><tbody>{shown.map(c => <tr key={c.id} className="border-b border-white/5"><td className="sticky left-0 bg-[#10141c] p-4"><code className="text-[#c1aaff]">/{c.command} {c.subcommand}</code><p className="mt-1 text-xs text-slate-400">{c.summary}</p><small className="text-slate-400">{c.permission}</small></td>{catalog.tiers.map(t => <td key={t.id} className="p-4 text-center"><Checkbox checked={t.commandIds.includes(c.id)} onCheckedChange={v => setCatalog({
                        ...catalog,
                        tiers: catalog.tiers.map(x => x.id !== t.id ? x : {
                          ...x,
                          commandIds: v === true ? [...new Set([...x.commandIds, c.id])] : x.commandIds.filter(id => id !== c.id)
                        })
                      })} /></td>)}</tr>)}</tbody></table></div></div></details></>}
{view === "promos" && <div className="grid gap-5 xl:grid-cols-[300px_1fr]"><aside className="rounded-2xl border border-white/8 bg-[#10141c] p-3"><Button className="w-full" variant="outline" onClick={addPromo}><Plus />New promo</Button>{catalog.promos.map(p => <button key={p.id} onClick={() => setPromoId(p.id)} className={`mt-2 w-full rounded-xl border p-3 text-left ${promo?.id === p.id ? "border-[#7955ef]/40" : "border-white/5"}`}><b>{p.code}</b><Badge className="float-right">{p.discountPercent}% OFF</Badge><p className="mt-2 text-sm text-slate-400">{p.active ? "Active" : "Inactive"}</p></button>)}</aside>{promo ? <div className="grid content-start gap-5"><Panel title="Promo settings" description="Choose a whole percentage from 1 to 100. Checkout remains a no-charge preview."><div className="grid gap-4 md:grid-cols-3"><Field label="Code"><Input value={promo.code} onChange={e => updatePromo({
                    code: e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, "")
                  })} /></Field><Field label="Discount (%)" hint="1–100%; applies to selected tiers"><Input type="number" min={1} max={100} step={1} value={promo.discountPercent} onChange={e => updatePromo({
                    discountPercent: Number(e.target.value)
                  })} /></Field><Field label="Max redemptions" hint="0 = unlimited"><Input type="number" min={0} value={promo.maxRedemptions} onChange={e => updatePromo({
                    maxRedemptions: Number(e.target.value) || 0
                  })} /></Field></div><Field label="Description"><Input value={promo.description} onChange={e => updatePromo({
                  description: e.target.value
                })} /></Field><Toggle label="Active" detail="Optional dates still apply." checked={promo.active} onChange={active => updatePromo({
                active
              })} /><div className="grid gap-4 md:grid-cols-2"><Field label="Starts"><Input type="datetime-local" value={dateValue(promo.startsAt)} onChange={e => updatePromo({
                    startsAt: iso(e.target.value)
                  })} /></Field><Field label="Ends"><Input type="datetime-local" value={dateValue(promo.endsAt)} onChange={e => updatePromo({
                    endsAt: iso(e.target.value)
                  })} /></Field></div></Panel><Panel title="Applicable tiers" description="Select which paid tiers accept this promo."><div className="grid gap-3 md:grid-cols-4">{catalog.tiers.map(t => <label key={t.id} className="flex items-center gap-3 rounded-xl border border-white/8 p-4"><Checkbox checked={promo.applicableTierIds.includes(t.id)} onCheckedChange={v => updatePromo({
                    applicableTierIds: v === true ? [...new Set([...promo.applicableTierIds, t.id])] : promo.applicableTierIds.filter(id => id !== t.id)
                  })} />{t.name}</label>)}</div></Panel><Button variant="destructive" className="justify-self-start" onClick={() => {
              const promos = catalog.promos.filter(p => p.id !== promo.id);
              setCatalog({
                ...catalog,
                promos
              });
              setPromoId(promos[0]?.id ?? "");
            }}><Trash2 />Delete promo</Button></div> : <Panel title="No promos" description="Create a code and choose its discount percentage."><span /></Panel>}</div>}</>}</main></div>;
}
