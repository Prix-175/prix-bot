/* email page ka entry point. UI components folder se aati hai. */
"use client";

import { useEffect, useState } from 'react';
import { requestJson } from '@/lib/browser-request';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
export default function OwnerEmail() {
  const [data, setData] = useState<any>(null),
    [subject, setSubject] = useState(''),
    [message, setMessage] = useState(''),
    [confirm, setConfirm] = useState(false),
    [busy, setBusy] = useState(false),
    [feedback, setFeedback] = useState('');
  const load = () => requestJson('/api/owner/email').then(setData).catch((e: any) => setFeedback(e.message));
  useEffect(() => {
    load();
  }, []);
  return <main className="owner-mail"><a href="/owner">← Plan Maker</a><h1>Prix support & email</h1>{feedback && <p role="status" className="support-feedback">{feedback}</p>}{data ? <><p>{data.configured ? 'Brevo configured' : 'Configure Brevo in .env'} · {data.subscribers} update subscribers</p><div className="support-form"><h2>Send a product update</h2><label>Subject<Input value={subject} maxLength={120} onChange={e => setSubject(e.target.value)} /></label><label>Message<textarea value={message} maxLength={4000} onChange={e => setMessage(e.target.value)} /></label><label className="check-row"><input type="checkbox" checked={confirm} onChange={e => setConfirm(e.target.checked)} />Send this exact message to opted-in verified subscribers.</label><Button disabled={!confirm || busy || !data.configured} onClick={async () => {
          setBusy(true);
          try {
            const r: any = await requestJson('/api/owner/email', {
              method: 'POST',
              body: JSON.stringify({
                subject,
                message,
                confirm: true
              })
            });
            setFeedback(r.message);
            setConfirm(false);
            await load();
          } catch (e: any) {
            setFeedback(e.message);
          } finally {
            setBusy(false);
          }
        }}>Queue update emails</Button></div><h2>Delivery queue</h2><p>{data.queue.map((q: any) => `${q.state}: ${q.total}`).join(' · ') || 'No email jobs yet.'}</p><Button variant="outline" onClick={load}>Refresh inbox & delivery status</Button><p>“Sent” means the email provider accepted the message. It does not guarantee inbox delivery. BREVO_HTTP_401: check the API key and allowed IPs; 400/403: check verified sender and account permissions; 429: provider quota/rate limit.</p>{data.failures?.map((f: any) => <p key={f.id}><code>{f.report_id ?? f.id}</code> · {f.state} · attempts {f.attempts} · {f.last_error ?? "Waiting for delivery"}</p>)}<h2>Recent queries, reports & feedback</h2>{data.reports.map((r: any) => <article className="support-form" key={r.id}><b>{r.subject}</b><small>{r.kind} · {r.id} · {new Date(r.created_at).toLocaleString()}</small><p style={{
          whiteSpace: 'pre-wrap'
        }}>{r.message}</p><a href={`mailto:${r.email}?subject=${encodeURIComponent('Re: ' + r.subject)}`}>Reply to {r.email}</a><small>Discord user: {r.user_id}</small></article>)}</> : <><p>Owner sign-in is required to view support reports.</p><a href="/api/auth/login?next=/owner">Sign in with Discord</a></>}</main>;
}
