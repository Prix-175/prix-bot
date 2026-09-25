/* This view reads manager-authorized data; unavailable telemetry is never shown as healthy. */
'use client';
import {useEffect,useState,useRef} from 'react';
import Link from 'next/link';
import {FREE_ACCESS_MODE} from '../../../../shared/src/access-mode.js';
import {Button} from '@/components/ui/button';
import {requestJson} from '@/lib/browser-request';
import {COMMAND_CATEGORIES} from '../../../../shared/src/command-catalog.js';
export function ServerOverview({guildId,settings,onOpen}:{guildId:string;settings:any;onOpen:(view:string,category?:string)=>void}){
 const [data,setData]=useState<any>(null),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 const sequence=useRef(0);
 async function refresh(){const n=++sequence.current;setBusy(true);setError('');try{const d=await requestJson('/api/guild-overview/'+guildId);if(n===sequence.current)setData(d);}catch(e){if(n===sequence.current)setError((e as Error).message);}finally{if(n===sequence.current)setBusy(false);}}
 useEffect(()=>{setData(null);if(guildId)void refresh();return()=>{sequence.current++;};},[guildId]);
 if(!guildId)return <p>Select an authorized server to view its overview.</p>;
 const modules=COMMAND_CATEGORIES.filter(c=>settings.modules[c.id]).length;
 const checklist=[{label:'Prefix configured',done:!!settings.prefix,view:'identity'},{label:'Moderation enabled',done:!!settings.modules.moderation,view:'categories',category:'moderation'},{label:'Logging channel configured',done:!!settings.community?.logging?.channelId,view:'categories',category:'logging'},{label:'Ticket support roles configured',done:!!settings.tickets?.supportRoleIds?.length,view:'categories',category:'tickets'}];
 return <section className="prix-overview"><header className="prix-page-heading"><div><p className="prix-eyebrow">SERVER OVERVIEW</p><h1>Server status and setup</h1><p>{data?'Last checked '+new Date(data.checkedAt).toLocaleString():'Load a current snapshot of this server.'}</p></div><Button variant="outline" onClick={refresh} disabled={busy}>{busy?'Refreshing…':'Refresh status'}</Button></header>
 {error&&<p role="alert" className="prix-error">{error} {data&&'The previous snapshot is shown below; it may be stale.'}</p>}
 <div className="overview17-cards" aria-busy={busy}>
 <article><small>Bot heartbeat</small><strong>{data?.health.bot.state??(busy?'Loading…':'Unknown')}</strong><span>{data?.health.bot.latencyMs!=null?data.health.bot.latencyMs+' ms Gateway latency':'Awaiting a recent bot heartbeat'}</span></article>
 <article>{FREE_ACCESS_MODE ? <><small>YOUR COMMUNITY TOOLKIT</small><strong>Prix</strong><span>A free-to-use Discord bot.</span></> : <><small>Current plan</small><strong>{settings.plan}</strong><span>{settings.planExpiresAt?'Expires '+new Date(settings.planExpiresAt).toLocaleString():'No scheduled expiry'}</span></>}</article>
 <article><small>Enabled modules · saved settings</small><strong>{modules} / {COMMAND_CATEGORIES.length}</strong><button onClick={()=>onOpen('categories')}>Manage modules →</button></article>
 <article><small>Commands · last 24h</small><strong>{data?.usage.commands24h??'—'}</strong><span>{data?data.usage.errors24h+' errors · '+(data.usage.averageLatencyMs??'—')+' ms average result time':'No usage snapshot yet'}</span></article></div>
 <div className="overview17-grid"><article><h2>Setup checklist</h2>{checklist.map(c=><button className="overview17-task" key={c.label} onClick={()=>onOpen(c.view,c.category)}><span>{c.done?'✓':'○'} {c.label}</span><span>{c.done?'Review':'Configure'} →</span></button>)}<p className="prix-note">Checklist uses saved configuration. Enabling a module does not verify every Discord permission.</p></article>
 <article><h2>Recommendations</h2>{!settings.modules.automod&&<button onClick={()=>onOpen('categories','automod')}>Review AutoMod protection →</button>}{!FREE_ACCESS_MODE&&settings.planExpiresAt&&<p>Review the plan expiry before changing premium settings.</p>}{data?.health.bot.state!=='online'&&<p>Bot heartbeat is missing or reconnecting. Refresh status; check bot logs if it persists.</p>}{data&&!data.health.redis&&<p>Redis is unavailable. Settings use the database/cache fallback.</p>}<Link href="/docs">Setup and troubleshooting guide →</Link><Link href="/contact">Contact support →</Link></article>
 <article><h2>Usage by category</h2>{data&&Object.entries(data.usage.byCategory).length?Object.entries(data.usage.byCategory).map(([id,count])=><div className="overview17-line" key={id}><span>{COMMAND_CATEGORIES.find(c=>c.id===id)?.name??id}</span><b>{String(count)}</b></div>):<p>No recorded command usage in this snapshot. Metrics are batched and can take a few seconds to appear.</p>}</article>
 <article><h2>Recent recorded activity</h2>{data?.activity.length?data.activity.map((e:any)=><div className="overview17-line" key={e.id}><span>{e.action.replaceAll('_',' ')}</span><small>{new Date(e.created_at).toLocaleString()}</small></div>):<p>No recent audit entries.</p>}<button onClick={()=>onOpen('logs')}>Open all logs →</button></article></div>
 </section>;
}
