'use client';
import {useState} from 'react';
import {Copy,Check} from 'lucide-react';
import {Button} from '@/components/ui/button';
// Copies a command only; running it still requires Discord permissions.
export function CopyCommandButton({command,label='Copy command'}:{command:string;label?:string}) {
 const [state,setState]=useState<'idle'|'copied'|'failed'>('idle');
 return <span className="prix-copy-control"><Button type="button" variant="outline" size="sm" onClick={async()=>{try{await navigator.clipboard.writeText(command);setState('copied');}catch{setState('failed');}}}>{state==='copied'?<Check/>:<Copy/>}{state==='copied'?'Copied':label}</Button><span className="sr-only" role="status">{state==='copied'?'Command copied':''}</span>{state==='failed'&&<code role="status">Copy manually: {command}</code>}</span>;
}
