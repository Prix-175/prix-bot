/* unsubscribe page ka entry point. UI components folder se aati hai. */
"use client";

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { requestJson } from '@/lib/browser-request';
export default function Unsubscribe() {
  const [message, setMessage] = useState(''),
    [busy, setBusy] = useState(false);
  return <main className="public-page reading"><h1>Unsubscribe from Prix updates</h1><p>This stops product updates. Support acknowledgements can still be sent when you submit a request.</p><Button disabled={busy} onClick={async () => {
      setBusy(true);
      try {
        const r: any = await requestJson('/api/email/unsubscribe', {
          method: 'POST',
          body: JSON.stringify({
            token: new URLSearchParams(location.search).get('token')
          })
        });
        setMessage(r.message);
      } catch (e: any) {
        setMessage(e.message);
      } finally {
        setBusy(false);
      }
    }}>Stop update emails</Button><p role="status">{message}</p></main>;
}
