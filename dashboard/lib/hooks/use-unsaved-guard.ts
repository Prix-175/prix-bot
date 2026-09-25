'use client';
import {useEffect} from 'react';
// Handles ordinary links and shared navigation; in-workspace tabs retain their draft.
export function useUnsavedGuard(dirty:boolean){useEffect(()=>{
 if(!dirty)return;
 const ask=()=>window.confirm('Discard unsaved changes? Choose Cancel to keep editing.');
 const link=(e:MouseEvent)=>{if(e.defaultPrevented||e.button!==0)return;const a=(e.target as Element)?.closest?.('a[href]') as HTMLAnchorElement|null;if(!a||a.target==='_blank'||a.download||e.ctrlKey||e.metaKey)return;if(a.href!==location.href&&!ask()){e.preventDefault();e.stopPropagation();}};
 const nav=(e:Event)=>{if(!ask())e.preventDefault();};
 document.addEventListener('click',link,true);window.addEventListener('prix:before-navigation',nav);
 return()=>{document.removeEventListener('click',link,true);window.removeEventListener('prix:before-navigation',nav);};
 },[dirty]);}
export function allowNavigation(){return window.dispatchEvent(new Event('prix:before-navigation',{cancelable:true}));}
