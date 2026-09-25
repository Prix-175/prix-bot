/* Category aur feature selections ko multiple tiers ke draft par apply karta hai. Save owner ke paas rehta hai. */
"use client";
import { useState } from 'react';
import { COMMAND_CATEGORIES, COMMAND_CATALOG } from '../../../shared/src/command-catalog.js';
import { bulkCatalogPatch, draftPolicyFor } from '../../../shared/src/plan-bulk.js';
import { applicableFeatures } from '../../../shared/src/command-policy.js';
import type { CommercialCatalog, PlanTierDefinition } from '@/lib/commercial-types';
import { Button } from '@/components/ui/button';
const features = [
  ['message','Embed & message editor','Text, colours, images, banners, fields and buttons share this permission.'],
  ['aliases','Short commands / aliases','Allow custom prefix shortcuts.'],
  ['cooldown','Cooldown customization','Allow server managers to change command cooldowns.'],
  ['reason','Moderation reason controls','Applicable moderation commands only.'],
  ['confirmation','Moderation confirmation controls','Applicable moderation commands only.'],
  ['rolePermissions','Role permission defaults','Applies to the role creation command.']
] as const;
const defaults=()=>Object.fromEntries(features.map(([id])=>[id,'keep']));
export function BulkPlans({catalog,tier,onCatalogChange}:{catalog:CommercialCatalog;tier:PlanTierDefinition;onCatalogChange:(c:CommercialCatalog)=>void}) {
  const [targets,setTargets]=useState([tier.id]),[categories,setCategories]=useState<string[]>([]),[search,setSearch]=useState(''),[excluded,setExcluded]=useState<string[]>([]);
  const [access,setAccess]=useState('keep'),[featureActions,setFeatureActions]=useState<Record<string,string>>(defaults),[cooldown,setCooldown]=useState(''),[daily,setDaily]=useState(''),[source,setSource]=useState('');
  const [notice,setNotice]=useState(''),[undo,setUndo]=useState<{before:CommercialCatalog;after:string}|null>(null),[page,setPage]=useState(0);
  const rows=COMMAND_CATALOG.filter(c=>categories.includes(c.category)&&`${c.id} ${c.summary}`.toLowerCase().includes(search.toLowerCase()));
  const chosen=rows.filter(c=>!excluded.includes(c.id));
  const needsSource=access==='copy'||Object.values(featureActions).includes('copy');
  const hasAction=access!=='keep'||Object.values(featureActions).some(v=>v!=='keep')||cooldown!==''||daily!=='';
  const pageCount=Math.max(1,Math.ceil(rows.length/24)),currentPage=Math.min(page,pageCount-1);
  const canUndo=!!undo&&JSON.stringify(catalog)===undo.after;
  const toggle=(list:string[],id:string,enabled:boolean)=>enabled?[...new Set([...list,id])]:list.filter(x=>x!==id);
  function apply(){try{
    const next=bulkCatalogPatch(catalog,{tierIds:targets,ids:chosen.map(c=>c.id),access,features:featureActions,cooldown:cooldown===''?null:Number(cooldown),daily:daily===''?null:Number(daily),source:catalog.tiers.find(t=>t.id===source)??null});
    if(JSON.stringify(next)===JSON.stringify(catalog)){setNotice('The selected settings already match. No changes made.');return;}
    setUndo({before:structuredClone(catalog),after:JSON.stringify(next)});onCatalogChange(next);
    setNotice(`Applied to ${chosen.length} selected commands across ${targets.length} tiers in your draft. Click Save at the top to publish.`);
  }catch(e){setNotice(e instanceof Error?e.message:'Could not apply bulk edit.');}}
  return <section className="prix-bulk-panel day16-bulk">
    <header><span className="prix-bulk-kicker">QUICK PLAN SETUP</span><h2>Category and customization controls</h2><p>Select tiers, choose categories, then change only the permissions you need. Prices stay unchanged.</p></header>
    <fieldset><legend>1. Target tiers</legend><div className="bulk16-chips">{catalog.tiers.map(t=><label key={t.id}><input type="checkbox" checked={targets.includes(t.id)} onChange={e=>setTargets(toggle(targets,t.id,e.target.checked))}/>{t.name}{!t.active&&<small>Draft / inactive</small>}</label>)}</div><div className="prix-bulk-actions"><Button variant="outline" onClick={()=>setTargets(catalog.tiers.map(t=>t.id))}>All tiers</Button><Button variant="outline" onClick={()=>setTargets(catalog.tiers.filter(t=>t.code!=='FREE').map(t=>t.id))}>Paid tiers</Button><Button variant="outline" onClick={()=>setTargets([tier.id])}>Only {tier.name}</Button></div></fieldset>
    <fieldset><legend>2. Categories and commands</legend><div className="prix-bulk-actions"><Button variant="outline" onClick={()=>{setCategories(COMMAND_CATEGORIES.map(c=>c.id));setExcluded([]);setPage(0);}}>All categories</Button><Button variant="outline" onClick={()=>{setCategories(['moderation','automod','roles','management','tickets','logging']);setPage(0);}}>Staff categories</Button><Button variant="outline" onClick={()=>{setCategories([]);setExcluded([]);setSearch('');setPage(0);}}>Clear selection</Button></div><div className="prix-bulk-categories">{COMMAND_CATEGORIES.map(c=><label key={c.id}><input type="checkbox" checked={categories.includes(c.id)} onChange={e=>{setCategories(toggle(categories,c.id,e.target.checked));setPage(0);}}/><span>{c.emoji} {c.name}</span><small>{COMMAND_CATALOG.filter(x=>x.category===c.id).length}</small></label>)}</div><label>Search within selected categories<input value={search} onChange={e=>{setSearch(e.target.value);setPage(0);}} placeholder="Optional command name or description"/></label><p className="prix-note">{chosen.length} commands selected. Only matching, checked commands below will change.</p></fieldset>
    <fieldset><legend>3. Choose changes</legend><div className="prix-bulk-grid"><label>Command access<select value={access} onChange={e=>setAccess(e.target.value)}><option value="keep">Keep existing access</option><option value="allow">Allow commands</option><option value="block">Block commands</option><option value="copy">Copy access from tier</option></select></label><label>Minimum cooldown (seconds)<input type="number" min={1} max={3600} value={cooldown} onChange={e=>setCooldown(e.target.value)} placeholder="Blank: keep current"/></label><label>Daily uses per member<input type="number" min={0} max={1000000} value={daily} onChange={e=>setDaily(e.target.value)} placeholder="Blank: keep; 0: unlimited"/></label></div>
    <div className="prix-bulk-actions"><Button variant="outline" onClick={()=>setFeatureActions(Object.fromEntries(features.map(([id])=>[id,'allow'])))}>Allow all applicable customization</Button><Button variant="outline" onClick={()=>setFeatureActions(Object.fromEntries(features.map(([id])=>[id,'block'])))}>Disable all customization</Button><Button variant="outline" onClick={()=>{setFeatureActions(defaults());setAccess('keep');setCooldown('');setDaily('');}}>Reset actions</Button></div>
    <div className="bulk16-features">{features.map(([id,label,description])=>{const supported=chosen.filter(c=>applicableFeatures(c.id).some(f=>f.id===id)).length;return <label key={id}><b>{label}</b><small>{description}</small><select aria-label={label} value={featureActions[id]} onChange={e=>setFeatureActions({...featureActions,[id]:e.target.value})}><option value="keep">Keep existing</option><option value="allow">Allow</option><option value="block">Disable</option><option value="copy">Copy from tier</option></select><small>{supported} applicable selected commands</small></label>;})}</div>
    {needsSource&&<label>Copy from tier<select value={source} onChange={e=>setSource(e.target.value)}><option value="">Choose source</option>{catalog.tiers.filter(t=>!targets.includes(t.id)).map(t=><option key={t.id} value={t.id}>{t.name}</option>)}</select></label>}
    <p className="prix-note">Customization permissions do not automatically enable a blocked command. Reason/confirmation changes never bypass Discord permissions or role hierarchy.</p></fieldset>
    <fieldset><legend>4. Review and apply</legend><div className="bulk16-summary">{targets.map(id=>{const t=catalog.tiers.find(t=>t.id===id);return t&&<span key={id}><b>{t.name}</b>Currently {chosen.filter(c=>t.commandIds.includes(c.id)).length}/{chosen.length} commands allowed · {chosen.filter(c=>draftPolicyFor(t,c.id).features.includes('message')).length}/{chosen.length} embed permissions enabled</span>;})}</div>
    <details><summary>Review or exclude commands ({chosen.length} selected)</summary><div className="bulk16-command-list">{rows.slice(currentPage*24,currentPage*24+24).map(c=><label key={c.id}><input type="checkbox" checked={!excluded.includes(c.id)} onChange={e=>setExcluded(toggle(excluded,c.id,!e.target.checked))}/><span><b>/{c.command} {c.subcommand}</b><small>{c.summary}</small></span></label>)}</div><div className="prix-bulk-actions"><Button variant="outline" disabled={currentPage===0} onClick={()=>setPage(currentPage-1)}>Previous</Button><span>Page {currentPage+1} / {pageCount}</span><Button variant="outline" disabled={currentPage+1>=pageCount} onClick={()=>setPage(currentPage+1)}>Next</Button></div></details>
    <div className="prix-bulk-actions"><Button disabled={!chosen.length||!targets.length||!hasAction||(needsSource&&!source)} onClick={apply}>Apply to {chosen.length} commands · {targets.length} tiers</Button><Button variant="outline" disabled={!canUndo} onClick={()=>{if(undo&&canUndo){onCatalogChange(undo.before);setUndo(null);setNotice('Last bulk edit undone in the draft.');}}}>Undo bulk edit</Button></div><small>Undo is available until another draft change or Save. Apply edits the draft; Save publishes it.</small>{notice&&<p role="status">{notice}</p>}</fieldset>
  </section>;
}
