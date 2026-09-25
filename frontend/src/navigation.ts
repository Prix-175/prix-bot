import {useSyncExternalStore} from 'react';
const subscribe=(fn:()=>void)=>{window.addEventListener('popstate',fn);return()=>window.removeEventListener('popstate',fn);};
export const usePathname=()=>useSyncExternalStore(subscribe,()=>location.pathname,()=>'/');
export const useSearchParams=()=>new URLSearchParams(location.search);
export function useRouter(){return {push:(url:string)=>location.assign(url),replace:(url:string)=>location.replace(url),back:()=>history.back(),forward:()=>history.forward(),refresh:()=>location.reload(),prefetch:()=>Promise.resolve()};}
