/* website editor ki screen aur buttons. Data save/read API routes ke through hota hai. */
"use client";
import {FREE_ACCESS_MODE} from "../../../shared/src/access-mode.js";

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { WEBSITE_DEFAULTS } from '../../../shared/src/public-site.js';
import type { WebsiteSettings, CommercialCatalog } from '@/lib/commercial-types';
import { requestJson } from '@/lib/browser-request';
export function OwnerWebsiteEditor({
  catalog,
  onChange
}: {
  catalog: CommercialCatalog;
  onChange: (s: WebsiteSettings) => void;
}) {
  const site = {
      ...WEBSITE_DEFAULTS,
      ...catalog.website
    },
    [tier, setTier] = useState(''),
    [message, setMessage] = useState(''),
    [busy, setBusy] = useState(false);
  return <div className="grid gap-5 max-w-4xl"><section className="prix-section"><div className="prix-section-body"><h2>Public website</h2><p className="prix-note">Only you can change this content. Save to publish the landing copy, contact details and server invite.</p>{([['headline', 'Landing headline'], ['description', 'Prix description'], ['discordInvite', 'Prix Discord invite (HTTPS)'], ['contactEmail', 'Support email']] as const).map(([key, label]) => <label className="prix-field" key={key}><span>{label}</span>{key === 'description' ? <Textarea rows={4} maxLength={600} value={site[key]} onChange={e => onChange({
            ...site,
            [key]: e.target.value
          })} /> : <Input value={site[key]} maxLength={key === 'headline' ? 150 : 500} onChange={e => onChange({
            ...site,
            [key]: e.target.value
          })} />}</label>)}<Button asChild variant="outline"><a href="/" target="_blank" rel="noreferrer">Preview public website</a></Button></div></section><section className="prix-section"><div className="prix-section-body"><h2>Legal pages</h2><p className="prix-note">Built-in policy pages are already available. Add optional operator-specific information below. Draft additions stay private until publishing is enabled and saved.</p>{(['terms', 'privacy', 'refunds'] as const).filter(key=>!FREE_ACCESS_MODE||key!=='refunds').map(key => <label className="prix-field" key={key}><span>{key === 'terms' ? 'Terms of service' : key === 'privacy' ? 'Privacy policy' : 'Refund policy'}</span><Textarea rows={8} value={site[key]} maxLength={key === 'refunds' ? 10000 : 20000} onChange={e => onChange({
            ...site,
            [key]: e.target.value
          })} /></label>)}<div className="prix-toggle"><span>Publish additional operator information</span><Switch checked={site.legalPublished} onCheckedChange={legalPublished => onChange({
            ...site,
            legalPublished
          })} /></div></div></section>{!FREE_ACCESS_MODE && <section className="prix-section"><div className="prix-section-body"><h2>Try premium editing on your test server</h2><p className="prix-note">This owner-only tool applies a saved tier to TEST_GUILD_ID for 24 hours. It affects just that server and records an audit entry. You must also have access to the server.</p><select aria-label="Test tier" className="rounded border p-3 bg-[#111322]" value={tier} onChange={e => setTier(e.target.value)}><option value="">Choose a saved active tier</option>{catalog.tiers.filter(t => t.active).map(t => <option key={t.id} value={t.id}>{t.name}</option>)}</select><Button disabled={!tier || busy} onClick={async () => {
          setBusy(true);
          try {
            const result = await requestJson('/api/owner/test-tier', {
              method: 'POST',
              headers: {
                'content-type': 'application/json'
              },
              body: JSON.stringify({
                tierId: tier
              })
            });
            setMessage(result.message + ' Server: ' + result.guildId);
          } catch (e) {
            setMessage((e as Error).message);
          } finally {
            setBusy(false);
          }
        }}>Apply test tier for 24 hours</Button>{message && <p role="status">{message}</p>}</div></section>}</div>;
}
