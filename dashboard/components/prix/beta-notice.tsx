/* beta notice ki screen aur buttons. Data save/read API routes ke through hota hai. */
"use client";

import { createContext, useContext, useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import Link from 'next/link';
import { ArrowUpRight, FlaskConical, AtSign, Mail, MessageCircle, X } from 'lucide-react';
import { requestJson } from '@/lib/browser-request';
import { publicRuntime } from '../../../shared/src/public-contact.js';
type Runtime = ReturnType<typeof publicRuntime>;
const RuntimeContext = createContext<Runtime>(publicRuntime());
export function PublicRuntimeProvider({
  children,
  initialConfig = publicRuntime()
}: {
  children: React.ReactNode;
  initialConfig?: Runtime;
}) {
  const [config, setConfig] = useState<Runtime>(initialConfig);
  useEffect(() => {
    let active = true;
    requestJson('/api/public/config').then(value => {
      if (active) setConfig(value);
    }).catch(() => {});
    return () => {
      active = false;
    };
  }, []);
  return <RuntimeContext.Provider value={config}>{children}</RuntimeContext.Provider>;
}
export const usePublicRuntime = () => useContext(RuntimeContext);
export function ContactOptions({
  compact = false
}: {
  compact?: boolean;
}) {
  const {
    contacts
  } = usePublicRuntime();
  const icons = {
    discord: MessageCircle,
    instagram: AtSign,
    email: Mail
  };
  return <div className={`prix-contact-options${compact ? ' compact' : ''}`} aria-label="Contact Prix">
    {contacts.map(contact => {
      const Icon = icons[contact.id as keyof typeof icons];
      return <a key={contact.id} href={contact.href} target={contact.id === 'email' ? undefined : '_blank'} rel="noopener noreferrer"><Icon size={20} /><span><strong>{contact.label}</strong><small>{contact.detail}</small></span><ArrowUpRight size={16} /></a>;
    })}
    <Link href="/contact?kind=report"><MessageCircle size={20} /><span><strong>Contact form</strong><small>Report a bug, ask or share feedback</small></span><ArrowUpRight size={16} /></Link>
  </div>;
}
export function BetaNotice({
  setup = false
}: {
  setup?: boolean;
}) {
  const {
    beta
  } = usePublicRuntime();
  const path = usePathname();
  const [ignored, setIgnored] = useState(false),
    [contactOpen, setContactOpen] = useState(false);
  useEffect(() => {
    // Ignore sirf is visit ke liye hai. Reload/new visit par notice phir dikhega.
    // Browser Back se cached page restore ho to bhi notice wapas dikhate hain.
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) { setIgnored(false); setContactOpen(false); }
    };
    window.addEventListener('pageshow', onPageShow);
    return () => window.removeEventListener('pageshow', onPageShow);
  }, []);
  if (!beta.enabled || ignored || !setup && path === '/setup') return null;
  function ignore() {
    setIgnored(true);
    setContactOpen(false);
  }
  return <aside className={`prix-beta-notice${setup ? ' setup-beta' : ''}`} aria-label="Prix beta notice">
    <div className="prix-beta-main"><span className="prix-beta-icon"><FlaskConical size={20} /></span><div className="prix-beta-copy"><strong>{setup ? 'Prix bot and dashboard beta' : 'Prix website beta'}<span>BETA</span></strong><p>{setup ? 'This bot and dashboard are in their beta version. Glitches or errors may occur.' : 'This website is in its beta version. Glitches or errors may occur.'} If you encounter a problem, please contact us.</p></div><div className="prix-beta-actions"><button type="button" onClick={() => setContactOpen(value => !value)} aria-expanded={contactOpen} aria-controls={setup ? 'setup-beta-contact' : 'site-beta-contact'}>Contact us <ArrowUpRight size={15} /></button><button type="button" className="beta-ignore" onClick={ignore}>Ignore <X size={14} /></button></div></div>
    {contactOpen && <div id={setup ? 'setup-beta-contact' : 'site-beta-contact'} className="prix-beta-contact"><ContactOptions compact /><small>Discord opens a profile; sending a DM depends on Discord privacy settings. Please keep passwords and tokens out of reports.</small></div>}
  </aside>;
}
