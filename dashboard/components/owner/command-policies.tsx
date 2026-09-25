/* command policies ki screen aur buttons. Data save/read API routes ke through hota hai. */
"use client";

import { useState, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { Select, SelectTrigger, SelectContent, SelectItem, SelectValue } from "@/components/ui/select";
import { COMMAND_CATALOG, COMMAND_CATEGORIES } from "../../../shared/src/command-catalog.js";
import { draftPolicyFor } from "../../../shared/src/plan-bulk.js";
import { applicableFeatures } from "../../../shared/src/command-policy.js";
import type { CommercialCatalog, PlanTierDefinition } from "@/lib/commercial-types";
export function OwnerCommandPolicies({
  catalog,
  tier,
  onChange
}: {
  catalog: CommercialCatalog;
  tier: PlanTierDefinition;
  onChange: (patch: Partial<PlanTierDefinition>) => void;
}) {
  const [category, setCategory] = useState("all"),
    [search, setSearch] = useState(""), [page, setPage] = useState(0);
  useEffect(() => setPage(0), [category, search, tier.id]);
  const rows = COMMAND_CATALOG.filter(c => (category === "all" || c.category === category) && (c.id + " " + c.summary).toLowerCase().includes(search.toLowerCase()));
  function bulk(enabled: boolean) {
    const policies = {
      ...tier.commandPolicies
    };
    for (const c of rows) {
      const policy = draftPolicyFor(tier, c.id);
      policies[c.id] = {
        ...policy,
        features: enabled ? applicableFeatures(c.id).map(f => f.id) : []
      };
    }
    onChange({
      commandPolicies: policies
    });
  }
  return <section className="prix-section"><div className="prix-section-body"><h2>Every command • customization & limits</h2><p className="prix-note">These settings belong to {tier.name}. Daily uses are per member, per server, per UTC day; 0 means unlimited. Unavailable customizations stop applying after a downgrade while saved designs remain intact.</p><div className="prix-command-toolbar"><Select value={category} onValueChange={setCategory}><SelectTrigger><SelectValue /></SelectTrigger><SelectContent><SelectItem value="all">All categories</SelectItem>{COMMAND_CATEGORIES.map(c => <SelectItem value={c.id} key={c.id}>{c.name}</SelectItem>)}</SelectContent></Select><Input aria-label="Search command policies" value={search} placeholder="Search command…" onChange={e => setSearch(e.target.value)} /><Button variant="outline" onClick={() => bulk(true)}>Allow shown customizations</Button><Button variant="outline" onClick={() => bulk(false)}>Disable shown customizations</Button></div>
 <details><summary>Open individual command overrides ({rows.length})</summary><div className="grid gap-3">{rows.slice(page * 24, page * 24 + 24).map(c => {
            const policy = draftPolicyFor(tier, c.id),
              update = (patch: Partial<typeof policy>) => onChange({
                commandPolicies: {
                  ...tier.commandPolicies,
                  [c.id]: {
                    ...policy,
                    ...patch
                  }
                }
              });
            return <article key={c.id} className="prix-policy-row"><div><b>/{c.command} {c.name}</b><p className="prix-note">{c.summary}</p></div><div className="prix-policy-features">{applicableFeatures(c.id).map(f => <label key={f.id}><Checkbox checked={policy.features.includes(f.id)} onCheckedChange={checked => update({
                    features: checked ? [...policy.features, f.id] : policy.features.filter((x: string) => x !== f.id)
                  })} />{f.name}</label>)}</div><div className="prix-form-grid"><label className="prix-field"><span>Minimum cooldown (seconds)</span><Input type="number" min={1} max={3600} value={policy.limits.minimumCooldown} onChange={e => update({
                    limits: {
                      ...policy.limits,
                      minimumCooldown: Number(e.target.value)
                    }
                  })} /></label><label className="prix-field"><span>Uses per member each day</span><Input type="number" min={0} max={1000000} value={policy.limits.dailyUses} onChange={e => update({
                    limits: {
                      ...policy.limits,
                      dailyUses: Number(e.target.value)
                    }
                  })} /></label></div></article>;
          })}</div><div className="prix-bulk-actions"><Button variant="outline" disabled={page === 0} onClick={() => setPage(page - 1)}>Previous</Button><span>Page {page + 1} / {Math.max(1, Math.ceil(rows.length / 24))}</span><Button variant="outline" disabled={(page + 1) * 24 >= rows.length} onClick={() => setPage(page + 1)}>Next</Button></div></details></div></section>;
}
