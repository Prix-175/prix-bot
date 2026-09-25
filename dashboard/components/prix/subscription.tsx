"use client";
/* One account, ten server slots. No payment details are collected on this page. */
import {useEffect,useState} from 'react';
import Link from 'next/link';
import {Layers3,Plus,Trash2,RefreshCw,ShieldCheck} from 'lucide-react';
import {PublicHeader,PublicFooter} from './public-site';
import {requestJson} from '@/lib/browser-request';
export type SubscriptionState={subscription:null|{tierCode:string;status:string;source:string;expiresAt:string;version:number};servers:{guildId:string;slot:number;linkedAt:string}[];used:number;maxServers:number};
type Guild={id:string;name:string;icon:string|null;manager:boolean};
export default function Subscription(){
 const [data,setData]=useState<SubscriptionState|null>(null),[session,setSession]=useState<any>(null),[guild,setGuild]=useState(''),[error,setError]=useState(''),[notice,setNotice]=useState(''),[busy,setBusy]=useState(false),[loading,setLoading]=useState(true);
 async function load(){
  setLoading(true);setError('');
  try{const s=await requestJson('/api/auth/session');setSession(s);if(s.authenticated)setData(await requestJson('/api/account/subscription'));else setData(null);}
  catch(e:any){setError(e.message);}finally{setLoading(false);}
 }
 useEffect(()=>{void load();},[]);
 async function change(action:'link'|'unlink',guildId:string){
  if(action==='unlink'&&!window.confirm('Remove premium access from this server? Its saved settings will remain.'))return;
  setBusy(true);setNotice('');setError('');
  try{setData(await requestJson('/api/account/subscription',{method:'POST',body:JSON.stringify({action,guildId})}));setGuild('');setNotice(action==='link'?'Server linked. Its commands now use your account tier.':'Server unlinked. The slot is available again.');}
  catch(e:any){setError(e.message);}finally{setBusy(false);}
 }
 const available:Guild[]=(session?.guilds??[]).filter((g:Guild)=>g.manager&&!data?.servers.some(s=>s.guildId===g.id));
 const active=data?.subscription?.status==='ACTIVE'&&Date.parse(data.subscription.expiresAt)>Date.now();
 return <><PublicHeader/><main className="sub18-page"><div className="sub18-heading"><div><span className="sub18-eyebrow">ACCOUNT ACCESS</span><h1>My subscription</h1><p>Use your account tier on up to ten servers you manage.</p></div><button disabled={loading||busy} onClick={()=>void load()}><RefreshCw size={17}/>Refresh</button></div>
 {error&&<div role="alert" className="sub18-error">{error}</div>}{notice&&<div role="status" className="sub18-notice">{notice}</div>}
 {loading?<p role="status">Loading your subscription…</p>:!session?.authenticated?<section className="sub18-panel"><h2>Sign in to manage your servers</h2><a className="sub18-primary" href="/api/auth/login?next=/subscription">Continue with Discord</a></section>:data&&<>
 <section className="sub18-summary"><div><Layers3/><h2>{data.subscription?.tierCode??'Free account'}</h2><span className="sub18-badge">{data.subscription?.status??'NO SUBSCRIPTION'}</span><p>{data.subscription?`Access ends ${new Date(data.subscription.expiresAt).toLocaleString()}`:'You do not have an account subscription yet.'}</p>{data.subscription?.source==='COMPLIMENTARY'&&<small>Complimentary access · no payment collected</small>}<p>No automatic renewal.</p></div><div><strong>{data.used}<span> / {data.maxServers}</span></strong><p>Server slots used</p><progress aria-label="Server slots used" value={data.used} max={data.maxServers}/></div></section>
 <section className="sub18-panel"><h2>Link a server</h2><p>Prix must be installed. Your current Discord permissions are checked when you link a server.</p><div className="sub18-form"><label>Server<select value={guild} onChange={e=>setGuild(e.target.value)} disabled={busy||!active||data.used>=data.maxServers}><option value="">Choose a server</option>{available.map(g=><option key={g.id} value={g.id}>{g.name}</option>)}</select></label><button className="sub18-primary" disabled={busy||!active||!guild||data.used>=data.maxServers} onClick={()=>void change('link',guild)}><Plus size={17}/>Link server</button></div>{data.used>=data.maxServers&&<p>All ten slots are used. Unlink a server to add another.</p>}{!active&&<p>An active account subscription is required. Live checkout is not enabled in this release.</p>}<Link href="/servers">Manage or add Prix to a server →</Link></section>
 <section className="sub18-panel"><h2>Linked servers</h2>{!data.servers.length?<p>No servers linked yet.</p>:<ul className="sub18-servers">{data.servers.map(s=>{const g:Guild|undefined=session.guilds?.find((g:Guild)=>g.id===s.guildId);return <li key={s.guildId}><div className="sub18-server-icon">{g?.icon?<img alt="" src={`https://cdn.discordapp.com/icons/${g.id}/${g.icon}.png?size=80`}/>:<Layers3/>}</div><div className="sub18-server-name"><b>{g?.name??'Linked server'}</b><small>{s.guildId} · Slot {s.slot} · {active?'Access active':'Premium inactive'}</small></div>{g?.manager&&<Link href={'/dashboard?guild='+s.guildId}>Manage</Link>}<button disabled={busy} onClick={()=>void change('unlink',s.guildId)} aria-label={'Unlink '+(g?.name??s.guildId)}><Trash2 size={16}/>Unlink</button></li>;})}</ul>}</section>
 <p className="sub18-footnote"><ShieldCheck size={16}/>Removing a server or reaching expiry keeps its saved settings. Command and customization permissions still follow Plan Maker.</p></>}
 </main><PublicFooter/></>;
}
