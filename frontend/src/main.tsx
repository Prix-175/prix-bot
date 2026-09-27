import React,{useEffect,useState} from 'react';
import {createRoot} from 'react-dom/client';
import {pages} from './pages';
import {installTransport,finishLogin,beginLogin,apiOrigin} from './transport';
import {PublicRuntimeProvider,BetaNotice} from '../../dashboard/components/prix/beta-notice';
import NavigationBar from '../../dashboard/components/prix/navigation-bar';
import '../../dashboard/styles/day12.css';import '../../dashboard/styles/day16.css';
import '../../dashboard/styles/globals.css';import '../../dashboard/styles/prix-control.css';
import '../../dashboard/styles/public-site.css';import '../../dashboard/styles/prix-orbit.css';
import '../../dashboard/styles/day17.css';import '../../dashboard/styles/day18.css';
function OwnerGuard({children}:{children:React.ReactNode}){
 const [allowed,setAllowed]=useState<boolean|null>(null);
 useEffect(()=>{fetch('/api/owner/session').then(r=>r.json()).then(j=>setAllowed(j.authenticated===true)).catch(()=>setAllowed(false));},[]);
 if(allowed===null)return <main className="public-page">Checking access…</main>;
 if(!allowed)return <main className="public-page"><h1>Owner access required</h1><a href="/owner">Open owner sign-in</a></main>;
 return <>{children}</>;
}
async function start(){
 installTransport();
 window.addEventListener('prix-login',(e)=>void beginLogin((e as CustomEvent).detail).catch(error=>alert(error.message)));
 const root=createRoot(document.getElementById('root')!);
 try{apiOrigin();await finishLogin();}catch(e:any){root.render(<main className="public-page"><h1>Prix connection setup</h1><p>{e.message}</p><a href="/">Return home</a></main>);return;}
 const path=location.pathname.replace(/\/$/,'')||'/';
 const Page=pages[path]??(()=> <main className="public-page"><h1>Page not found</h1><a href="/">Return home</a></main>);
 const content=path.startsWith('/owner/')?<OwnerGuard><Page/></OwnerGuard>:<Page/>;
 root.render(<PublicRuntimeProvider><NavigationBar/><BetaNotice/>{content}</PublicRuntimeProvider>);
}
void start();

import "../../dashboard/styles/public-update.css";
