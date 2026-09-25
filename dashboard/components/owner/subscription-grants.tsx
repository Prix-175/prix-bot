"use client";
/* Owner-only complimentary access, separate from checkout and billing. */
import {useEffect,useState} from 'react';
import Link from 'next/link';
import {requestJson} from '@/lib/browser-request';
import type {SubscriptionState} from '@/components/prix/subscription';
export default function SubscriptionGrants(){
 const [userId,setUserId]=useState(''),[loadedId,setLoadedId]=useState(''),[data,setData]=useState<SubscriptionState|null>(null),[tiers,setTiers]=useState<any[]>([]),[tierId,setTierId]=useState(''),[days,setDays]=useState(30),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState('');
 useEffect(()=>{void requestJson('/api/public/catalog').then(c=>setTiers(c.tiers.filter((t:any)=>!t.free))).catch(e=>setError(e.message));},[]);
 async function load(){setBusy(true);setError('');setNotice('');setData(null);setLoadedId('');try{setData(await requestJson('/api/owner/subscriptions/'+userId));setLoadedId(userId);}catch(e:any){setError(e.message);}finally{setBusy(false);}}
 async function save(action:'grant'|'revoke'){
  if(!data||loadedId!==userId)return;
  if(!window.confirm(action==='grant'?`Grant complimentary access to ${userId} for ${days} days from now? This replaces its current tier and end date on every linked server.`:'Revoke access on all servers linked to this account?'))return;
  setBusy(true);setError('');setNotice('');
  try{const body=action==='grant'?{action,userId,tierId,days,version:data.subscription?.version??0}:{action,userId,version:data.subscription?.version};setData(await requestJson('/api/owner/subscriptions',{method:'POST',body:JSON.stringify(body)}));setNotice(action==='grant'?'Complimentary access saved. The user can now link up to 10 servers.':'Access revoked. Saved server settings remain.');}
  catch(e:any){setError(e.message);}finally{setBusy(false);}
 }
 return <main className="sub18-page"><Link href="/owner">← Plan Maker</Link><div className="sub18-heading"><div><span className="sub18-eyebrow">OWNER ONLY</span><h1>Account access</h1><p>Give complimentary tier access without charging money.</p></div></div><p>This is not a payment confirmation tool. Live checkout remains disabled.</p>{error&&<div role="alert" className="sub18-error">{error}</div>}{notice&&<div role="status" className="sub18-notice">{notice}</div>}<section className="sub18-panel"><div className="sub18-form"><label>Discord user ID<input value={userId} onChange={e=>{setUserId(e.target.value.trim());setData(null);}} inputMode="numeric" autoComplete="off" placeholder="17–20 digit Discord user ID" disabled={busy}/></label><button disabled={busy||!/^\d{17,20}$/.test(userId)} onClick={()=>void load()}>Load account</button></div>{data&&loadedId===userId&&<><p>Current: <b>{data.subscription?.tierCode??'None'}</b> · {data.subscription?.status??'No account access'} · {data.used}/10 slots</p>{data.subscription&&<p>Expires: {new Date(data.subscription.expiresAt).toLocaleString()}</p>}<div className="sub18-form"><label>Tier from Plan Maker<select value={tierId} onChange={e=>setTierId(e.target.value)} disabled={busy}><option value="">Select tier</option>{tiers.map(t=><option value={t.id} key={t.id}>{t.name}</option>)}</select></label><label>Days from now<input type="number" min={1} max={366} value={days} onChange={e=>setDays(Number(e.target.value))} disabled={busy}/></label></div><div className="sub18-actions"><button className="sub18-primary" disabled={busy||!tierId||!Number.isInteger(days)||days<1||days>366} onClick={()=>void save('grant')}>Grant complimentary access</button><button disabled={busy||!data.subscription||data.subscription.status==='REVOKED'} onClick={()=>void save('revoke')}>Revoke access</button><Link href="/subscription">My subscription →</Link></div></>}</section></main>;
}
