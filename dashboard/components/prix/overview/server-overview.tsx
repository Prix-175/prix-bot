/* Overview uses saved server data. Action buttons open the actual settings screens. */
'use client';
import {useEffect,useState,useRef} from 'react';
import Link from 'next/link';
import {ShieldCheck,Ticket,Palette,Hash,Layers3,ScrollText,ArrowUpRight,RefreshCw} from 'lucide-react';
import {Button} from '@/components/ui/button';
import {requestJson} from '@/lib/browser-request';
import {COMMAND_CATEGORIES} from '../../../../shared/src/command-catalog.js';
import {CopyCommandButton} from '../copy-command-button';
const actions=[
 {title:'Server protection',description:'Filters, spam detection and exemptions',view:'categories',category:'automod',icon:ShieldCheck},
 {title:'Ticket setup',description:'Support roles, panels and ticket messages',view:'categories',category:'tickets',icon:Ticket},
 {title:'Prefix & appearance',description:'Your prefix, bot responses and branding',view:'identity',icon:Hash},
 {title:'Embed editor',description:'Design command messages and buttons',view:'embeds',icon:Palette},
 {title:'All modules',description:'Find commands and change their settings',view:'categories',icon:Layers3},
 {title:'Activity logs',description:'Review recorded actions in this server',view:'logs',icon:ScrollText}
];
export function ServerOverview({guildId,settings,onOpen}:{guildId:string;settings:any;onOpen:(view:string,category?:string)=>void}){
 const [data,setData]=useState<any>(null),[error,setError]=useState(''),[busy,setBusy]=useState(false);
 const sequence=useRef(0);
 async function refresh(){const n=++sequence.current;setBusy(true);setError('');try{const d=await requestJson('/api/guild-overview/'+guildId);if(n===sequence.current)setData(d);}catch(e){if(n===sequence.current)setError((e as Error).message);}finally{if(n===sequence.current)setBusy(false);}}
 useEffect(()=>{setData(null);if(guildId)void refresh();return()=>{sequence.current++;};},[guildId]);
 if(!guildId)return <p>Select a server you manage to view its overview.</p>;
 const enabled=COMMAND_CATEGORIES.filter(c=>settings.modules[c.id]).length;
 const checklist=[{label:'Server prefix',detail:settings.prefix,done:!!settings.prefix,view:'identity'},{label:'AutoMod filters',detail:settings.modules.automod&&settings.automod?.enabled?'Enabled':'Not enabled',done:!!settings.modules.automod&&!!settings.automod?.enabled,view:'categories',category:'automod'},{label:'Logging channel',detail:settings.community?.logging?.channelId?'Selected':'Not selected',done:!!settings.community?.logging?.channelId,view:'categories',category:'logging'},{label:'Ticket support roles',detail:settings.tickets?.supportRoleIds?.length?`${settings.tickets.supportRoleIds.length} selected`:'Not selected',done:!!settings.tickets?.supportRoleIds?.length,view:'categories',category:'tickets'}];
 const usage=Object.entries(data?.usage?.byCategory??{}).sort((a,b)=>Number(b[1])-Number(a[1])).slice(0,6);
 const max=Math.max(1,...usage.map(([,n])=>Number(n)));
 return <section className="prix-overview prix-overview-public">
  <header className="prix-overview-hero"><div><p className="prix-eyebrow">YOUR SERVER · YOUR CONTROLS</p><h1>What would you like to manage?</h1><p>Open a tool below, make your changes, then save. Prix is free to use.</p><span className="prix-overview-checked">{data?'Last checked '+new Date(data.checkedAt).toLocaleString():'Waiting for a current server snapshot'}</span></div><Button variant="outline" onClick={refresh} disabled={busy}><RefreshCw className={busy?'animate-spin':''}/>{busy?'Refreshing…':'Refresh status'}</Button></header>
  {error&&<p role="alert" className="prix-error">{error} {data&&'The previous snapshot is shown; it may be stale.'}</p>}
  <div className="overview17-cards" aria-busy={busy}>
   <article><small>Discord connection</small><strong className={data?.health?.bot?.state==='online'?'prix-online':''}>{data?.health?.bot?.state??(busy?'Loading…':'Unknown')}</strong><span>{data?.health?.bot?.latencyMs!=null?data.health.bot.latencyMs+' ms Gateway latency':'Awaiting a recent bot heartbeat'}</span></article>
   <article><small>Server prefix</small><strong>{settings.prefix||'—'}</strong><button onClick={()=>onOpen('identity')}>Change prefix →</button></article>
   <article><small>Enabled modules · saved</small><strong>{enabled} / {COMMAND_CATEGORIES.length}</strong><button onClick={()=>onOpen('categories')}>Manage modules →</button></article>
   <article><small>Commands · last 24 hours</small><strong>{data?.usage?.commands24h??'—'}</strong><span>{data?`${data.usage.errors24h} errors · ${data.usage.averageLatencyMs??'—'} ms average`:'No usage snapshot yet'}</span></article>
  </div>
  <section aria-labelledby="prix-quick-heading"><div className="prix-overview-section-title"><h2 id="prix-quick-heading">Quick actions</h2><Link href="/commands">Command library <ArrowUpRight size={16}/></Link></div><div className="prix-quick-actions">{actions.map(({icon:Icon,...a})=><button key={a.title} className="prix-quick-action" onClick={()=>onOpen(a.view,a.category)}><span className="prix-action-icon"><Icon/></span><span><b>{a.title}</b><small>{a.description}</small></span><ArrowUpRight size={18}/></button>)}</div></section>
  <div className="overview17-grid">
   <article><h2>Setup checklist</h2>{checklist.map(c=><button className="overview17-task" key={c.label} onClick={()=>onOpen(c.view,c.category)}><span>{c.done?'✓':'○'} {c.label}<small>{c.detail}</small></span><span>{c.done?'Edit':'Set up'} →</span></button>)}<p className="prix-note">Based on saved settings. Check Prix’s role and channel permissions in Discord too.</p></article>
   <article><h2>Try it in Discord</h2><p>Copy a command and paste it into your server.</p>{[[`${settings.prefix}help`,'Browse commands'],[`${settings.prefix}server`,'Server information'],['/security status','Review server protection']].map(([command,label])=><div className="prix-overview-command" key={command}><span><b>{label}</b><code>{command}</code></span><CopyCommandButton command={command} label="Copy"/></div>)}<p className="prix-note">Security commands require the server owner. Other commands keep their own permission checks.</p></article>
   <article><h2>Most used categories</h2>{usage.length?usage.map(([id,count])=><button className="prix-usage-action" key={id} onClick={()=>onOpen('categories',id)}><span><b>{COMMAND_CATEGORIES.find(c=>c.id===id)?.name??id}</b><span>{String(count)} uses →</span></span><progress value={Number(count)} max={max} aria-label={`${id} usage`}/></button>):<p>No recorded usage in this snapshot. Metrics can take a few seconds to appear.</p>}</article>
   <article><div className="prix-overview-section-title"><h2>Recent activity</h2><Button size="sm" variant="outline" onClick={()=>onOpen('logs')}>View all logs</Button></div>{data?.activity?.length?data.activity.map((e:any)=><div className="overview17-line" key={e.id}><span>{e.action.replaceAll('_',' ')}</span><small>{new Date(e.created_at).toLocaleString()}</small></div>):<p>No recent recorded actions.</p>}</article>
  </div>
  <aside className="prix-overview-help"><div><h2>Need a hand?</h2><p>Find setup instructions or send a report to Prix support.</p></div><Button variant="outline" asChild><Link href="/docs">Setup guide</Link></Button><Button asChild><Link href="/contact">Contact support</Link></Button></aside>
 </section>;
}
