/* navigation bar ki screen aur buttons. Data save/read API routes ke through hota hai. */
"use client";
import {FREE_ACCESS_MODE} from "../../../shared/src/access-mode.js";

import {allowNavigation} from '@/lib/hooks/use-unsaved-guard';
import { useEffect, useRef, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { ArrowLeft, Eye } from 'lucide-react';
import { requestJson } from '@/lib/browser-request';
export default function NavigationBar() {
  const path = usePathname(),
    router = useRouter(),
    stack = useRef<string[]>([]),
    [preview, setPreview] = useState<any>(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState('');
  useEffect(() => {
    void requestJson('/api/auth/preview').then(setPreview).catch(() => {});
  }, [path]);
  useEffect(() => {
    try {
      const current = window.location.pathname + window.location.search;
      const saved = JSON.parse(sessionStorage.getItem('prix-navigation') ?? '[]');
      stack.current = Array.isArray(saved) ? saved.filter(x => typeof x === 'string' && /^\/(?!\/|api\/)/.test(x)).slice(-40) : [];
      if (stack.current.at(-2) === current) stack.current.pop();else if (stack.current.at(-1) !== current) stack.current.push(current);
      sessionStorage.setItem('prix-navigation', JSON.stringify(stack.current));
    } catch {
      stack.current = [path];
    }
  }, [path]);
  function back() {
    if(!allowNavigation())return;
    const previous = stack.current.at(-2);
    const parent = path.startsWith('/owner/') ? '/owner' : path === '/dashboard' ? '/servers' : path === '/servers' ? '/' : '/';
    router.push(previous ?? parent);
  }
  async function change(mode: string) {
    if(!allowNavigation())return;
    setBusy(true);
    setError('');
    try {
      await requestJson('/api/auth/preview', {
        method: 'POST',
        body: JSON.stringify({
          mode
        })
      });
      window.location.assign(mode === 'owner' ? '/owner' : mode === 'member' ? '/servers' : '/');
    } catch (e: any) {
      setError(e.message);
      setBusy(false);
    }
  }
  return <div className="prix-navigation-bar">{path !== "/" && <button type="button" className="prix-back" onClick={back} aria-label="Back to previous Prix page"><ArrowLeft size={17} />Back</button>}<a href="/" className="prix-nav-brand">PRIX</a>{!FREE_ACCESS_MODE && <a href="/subscription" className="prix-back">My subscription</a>}{preview?.available && <div className="prix-view-as"><Eye size={16} /><label>View as <select aria-label="Preview website as" disabled={busy} value={preview.mode} onChange={e => void change(e.target.value)}><option value="owner">Owner</option><option value="member">Normal user</option><option value="guest">Visitor</option></select></label>{preview.mode !== 'owner' && <button type="button" disabled={busy} onClick={() => void change('owner')}>Exit preview</button>}</div>}{error && <span role="alert">{error}</span>}</div>;
}
