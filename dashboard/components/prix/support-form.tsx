/* support form ki screen aur buttons. Data save/read API routes ke through hota hai. */
"use client";

import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { requestJson } from '@/lib/browser-request';
export default function SupportForm() {
  const [account, setAccount] = useState<any>(null),
    [email, setEmail] = useState(''),
    [kind, setKind] = useState('query'),
    [subject, setSubject] = useState(''),
    [message, setMessage] = useState(''),
    [feedback, setFeedback] = useState(''),
    [reference, setReference] = useState(''),
    [busy, setBusy] = useState(false),
    [login, setLogin] = useState(false),
    [submissionId, setSubmissionId] = useState(''),
    [website, setWebsite] = useState('');
  async function load() {
    try {
      const r: any = await requestJson('/api/email/account');
      setAccount(r);
      setEmail(r.contact?.email ?? '');
      setLogin(false);
    } catch (e: any) {
      if (e.status === 401) setLogin(true);else setFeedback(e.message);
    }
  }
  useEffect(() => {
    setSubmissionId(crypto.randomUUID());
    const type = new URLSearchParams(location.search).get('kind');
    if (['query', 'report', 'feedback', 'privacy', 'billing', 'security'].includes(type ?? '')) setKind(type!);
    void load();
  }, []);
  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (busy) return;
    setBusy(true);
    setFeedback('');
    try {
      const r: any = await requestJson('/api/email/support', {
        method: 'POST',
        body: JSON.stringify({
          submissionId,
          email,
          kind,
          subject,
          message,
          website
        })
      });
      setFeedback(r.message);
      setReference(r.id);
      setSubject('');
      setMessage('');
      setSubmissionId(crypto.randomUUID());
    } catch (e: any) {
      setFeedback(e.message);
    } finally {
      setBusy(false);
    }
  }
  if (login) return <div className="support-form"><h2>Queries, reports & feedback</h2><p>Sign in with Discord to use this form, or choose a direct contact option above. No email verification code is required.</p><Button asChild><a href="/api/auth/login?next=/contact">Continue with Discord</a></Button></div>;
  return <form className="support-form" onSubmit={submit}><h2>Talk to the Prix team</h2><p>Ask a question, report a problem or share an idea. You do not need an email verification code.</p>{!account ? <><p>Connecting to support…</p><Button type="button" onClick={load}>Retry connection</Button></> : <>
 {!account.configured && <p role="status">Email delivery is unavailable. Your request will still be saved in the owner’s Support inbox.</p>}
 <label>Reply email<Input type="email" required autoComplete="email" value={email} onChange={e => setEmail(e.target.value)} maxLength={254} /></label>
 <label>What is this about?<select value={kind} onChange={e => setKind(e.target.value)}><option value="query">Query / help</option><option value="report">Report a problem</option><option value="feedback">Feedback / suggestion</option><option value="privacy">Privacy / data request</option><option value="billing">Billing / refund query</option><option value="security">Security report</option></select></label>
 <label>Subject<Input required minLength={3} maxLength={120} value={subject} onChange={e => setSubject(e.target.value)} /></label>
 <label>Details<textarea required minLength={10} maxLength={4000} value={message} onChange={e => setMessage(e.target.value)} placeholder="Tell us what happened, the command and any error text. Never include passwords, tokens or payment details." /></label>
 <label style={{
        position: 'absolute',
        left: '-10000px'
      }} aria-hidden="true">Website<input tabIndex={-1} autoComplete="off" value={website} onChange={e => setWebsite(e.target.value)} /></label>
 <small>Your Discord ID, reply email and message are shared with Prix support and retained for 90 days. Submitting does not subscribe you to marketing.</small>
 <Button type="submit" disabled={busy || !submissionId}>{busy ? 'Saving request…' : 'Send to Prix support'}</Button></>}
 {feedback && <p role="status" className="support-feedback">{feedback}</p>}{reference && <div className="support-reference"><b>Request reference</b><code>{reference}</code><small>Keep this for follow-up.</small></div>}
 </form>;
}
