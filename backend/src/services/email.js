/* Support requests save karta hai aur Brevo se queued emails bhejta hai. */
import { randomUUID, randomInt, randomBytes, createHmac, timingSafeEqual } from 'node:crypto';
import { z } from 'zod';
const email = z.string().trim().toLowerCase().email().max(254);
const digest = (config, id, code) => createHmac('sha256', config.DASHBOARD_API_KEY).update(`${id}:${code}`).digest('hex');
const safeEqual = (a, b) => a.length === b.length && timingSafeEqual(Buffer.from(a), Buffer.from(b));
export function emailReady(config) {
  return !!(config.BREVO_API_KEY && email.safeParse(config.BREVO_SENDER_EMAIL).success && email.safeParse(config.SUPPORT_EMAIL).success);
}
export async function sendEmail(config, {
  recipient,
  subject,
  body,
  replyTo
}, fetchImpl = fetch) {
  if (!emailReady(config)) throw new Error('EMAIL_NOT_CONFIGURED');
  const response = await fetchImpl('https://api.brevo.com/v3/smtp/email', {
    method: 'POST',
    redirect: 'error',
    signal: AbortSignal.timeout(5000),
    headers: {
      'api-key': config.BREVO_API_KEY,
      'content-type': 'application/json',
      'accept': 'application/json'
    },
    body: JSON.stringify({
      sender: {
        email: config.BREVO_SENDER_EMAIL,
        name: config.BREVO_SENDER_NAME || 'Prix'
      },
      to: [{
        email: recipient
      }],
      subject,
      textContent: body,
      ...(replyTo ? {
        replyTo: {
          email: replyTo
        }
      } : {})
    })
  });
  if (!response.ok) throw new Error(`BREVO_HTTP_${response.status}`);
  return true;
}
async function tx(pool, lock, fn) {
  const db = await pool.connect();
  try {
    await db.query('BEGIN');
    await db.query('SELECT pg_advisory_xact_lock(hashtext($1))', [lock]);
    const result = await fn(db);
    await db.query('COMMIT');
    return result;
  } catch (e) {
    await db.query('ROLLBACK');
    throw e;
  } finally {
    db.release();
  }
}
const enqueue = async (db, {
  recipient,
  subject,
  body,
  replyTo = null,
  kind = 'support',
  userId = null,
  reportId = null
}) => {
  const id = randomUUID();
  if (!reportId) return db.query('INSERT INTO email_outbox(id,recipient,subject,body,reply_to,kind,user_id) VALUES($1,$2,$3,$4,$5,$6,$7)', [id, recipient, subject, body, replyTo, kind, userId]);
  // Day10 links support mail to its durable report. The savepoint keeps older
  // installations (before migration 013) compatible while they are upgraded.
  await db.query('SAVEPOINT email_report_link');
  try {
    const result = await db.query('INSERT INTO email_outbox(id,recipient,subject,body,reply_to,kind,user_id,report_id) VALUES($1,$2,$3,$4,$5,$6,$7,$8)', [id, recipient, subject, body, replyTo, kind, userId, reportId]);
    await db.query('RELEASE SAVEPOINT email_report_link');
    return result;
  } catch (error) {
    if (error?.code !== '42703') throw error;
    await db.query('ROLLBACK TO SAVEPOINT email_report_link');
    const result = await db.query('INSERT INTO email_outbox(id,recipient,subject,body,reply_to,kind,user_id) VALUES($1,$2,$3,$4,$5,$6,$7)', [id, recipient, subject, body, replyTo, kind, userId]);
    await db.query('RELEASE SAVEPOINT email_report_link');
    return result;
  }
};
export function registerEmailRoutes(app, {
  config,
  database,
  authenticate,
  send = sendEmail
}) {
  const pool = database.pool;
  const userAuth = async (req, reply) => {
    await authenticate(req, reply);
    if (reply.sent) return;
    if (!/^\d{17,20}$/.test(req.actor.id)) return reply.code(401).send({
      error: 'Sign in with Discord.',
      code: 'LOGIN_REQUIRED'
    });
  };
  const ownerAuth = async (req, reply) => {
    await userAuth(req, reply);
    if (reply.sent) return;
    if (!config.OWNER_USER_ID || req.actor.id !== config.OWNER_USER_ID) return reply.code(403).send({
      error: 'Owner access required.'
    });
  };
  const available = reply => {
    if (!emailReady(config)) {
      reply.code(503).send({
        error: 'Email support is not configured yet.',
        code: 'EMAIL_NOT_CONFIGURED'
      });
      return false;
    }
    return true;
  };
  app.get('/v1/email/account', {
    preHandler: userAuth
  }, async req => {
    const result = await pool.query('SELECT email,verified_at,updates FROM email_contacts WHERE user_id=$1', [req.actor.id]);
    return {
      configured: emailReady(config),
      contact: result.rows[0] ?? null
    };
  });
  app.post('/v1/email/code', {
    preHandler: userAuth
  }, async (req, reply) => {
    if (!available(reply)) return;
    const parsed = email.safeParse(req.body?.email);
    if (!parsed.success) return reply.code(400).send({
      error: 'Enter a valid email address.'
    });
    const id = randomUUID(),
      code = String(randomInt(100000, 1000000));
    const allowed = await tx(pool, 'email-code-global', async db => {
      const count = await db.query("SELECT COUNT(*) FILTER(WHERE user_id=$1)::int AS personal,COUNT(*) FILTER(WHERE email=$2)::int AS recipient,COUNT(*)::int AS total,COUNT(*) FILTER(WHERE user_id=$1 AND created_at>NOW()-INTERVAL '1 minute')::int AS recent FROM email_challenges WHERE created_at>NOW()-INTERVAL '1 hour'", [req.actor.id, parsed.data]);
      const r = count.rows[0];
      if (r.personal >= 5 || r.recipient >= 5 || r.total >= 100 || r.recent) return false;
      await db.query('INSERT INTO email_challenges(id,user_id,email,code_hash,expires_at) VALUES($1,$2,$3,$4,NOW()+INTERVAL \'10 minutes\')', [id, req.actor.id, parsed.data, digest(config, id, code)]);
      return true;
    });
    if (!allowed) return reply.code(429).send({
      error: 'Wait before requesting another code. Maximum five per hour.'
    });
    try {
      await send(config, {
        recipient: parsed.data,
        subject: 'Your Prix verification code',
        body: `Your Prix code is ${code}. It expires in 10 minutes. Do not share it. If you did not request this, ignore this email.`
      });
    } catch (error) {
      req.log.warn({
        code: error.message
      }, 'Email delivery request failed');
      return reply.code(502).send({
        error: 'Email provider could not confirm sending. Wait a minute before retrying.'
      });
    }
    return {
      challengeId: id,
      message: 'Code sent. Check your inbox and spam folder.'
    };
  });
  app.post('/v1/email/verify', {
    preHandler: userAuth
  }, async (req, reply) => {
    const p = z.object({
      challengeId: z.string().uuid(),
      code: z.string().regex(/^\d{6}$/)
    }).safeParse(req.body);
    if (!p.success) return reply.code(400).send({
      error: 'Enter the six-digit code.'
    });
    const ok = await tx(pool, 'email-user:' + req.actor.id, async db => {
      const result = await db.query('SELECT * FROM email_challenges WHERE id=$1 AND user_id=$2 FOR UPDATE', [p.data.challengeId, req.actor.id]),
        r = result.rows[0];
      if (!r || new Date(r.expires_at) <= new Date() || r.attempts >= 5) return false;
      await db.query('UPDATE email_challenges SET attempts=attempts+1 WHERE id=$1', [r.id]);
      if (!safeEqual(digest(config, r.id, p.data.code), r.code_hash)) return false;
      await db.query('INSERT INTO email_contacts(user_id,email,verified_at,unsubscribe_token) VALUES($1,$2,NOW(),$3) ON CONFLICT(user_id) DO UPDATE SET email=$2,verified_at=NOW(),updates=false,consent_at=NULL,unsubscribe_token=$3,updated_at=NOW()', [req.actor.id, r.email, randomBytes(32).toString('hex')]);
      await db.query('UPDATE email_challenges SET expires_at=NOW() WHERE user_id=$1', [req.actor.id]);
      return true;
    });
    return ok ? {
      message: 'Email verified.'
    } : reply.code(400).send({
      error: 'Code invalid, expired or attempts exhausted.'
    });
  });
  app.post('/v1/email/preferences', {
    preHandler: userAuth
  }, async (req, reply) => {
    if (typeof req.body?.updates !== 'boolean') return reply.code(400).send({
      error: 'Choose a notification preference.'
    });
    const r = await pool.query('UPDATE email_contacts SET updates=$2,consent_at=CASE WHEN $2 THEN NOW() ELSE NULL END,updated_at=NOW() WHERE user_id=$1 AND verified_at IS NOT NULL', [req.actor.id, req.body.updates]);
    return r.rowCount ? {
      message: 'Notification preference saved.'
    } : reply.code(400).send({
      error: 'Verify your email first.'
    });
  });
  app.post('/v1/email/unsubscribe', {
    preHandler: authenticate
  }, async (req, reply) => {
    if (!/^[a-f0-9]{64}$/.test(req.body?.token ?? '')) return reply.code(400).send({
      error: 'Invalid unsubscribe link.'
    });
    await pool.query('UPDATE email_contacts SET updates=false,consent_at=NULL WHERE unsubscribe_token=$1', [req.body.token]);
    return {
      message: 'Update emails have been stopped.'
    };
  });
  app.post('/v1/support', {
    preHandler: userAuth
  }, async (req, reply) => {
    const p = z.object({
      submissionId: z.string().uuid().optional(),
      email: email.optional(),
      kind: z.enum(['query', 'report', 'feedback', 'help', 'bug', 'privacy', 'billing', 'security']),
      subject: z.string().trim().min(3).max(120).refine(v => !/[\r\n]/.test(v)),
      message: z.string().trim().min(10).max(4000),
      website: z.string().max(0).optional()
    }).safeParse(req.body);
    if (!p.success) return reply.code(400).send({
      error: 'Enter a valid reply email, subject (3–120 characters) and message (10–4,000 characters).'
    });
    return tx(pool, 'support-global', async db => {
      const id = p.data.submissionId ?? randomUUID(),
        subject = p.data.subject,
        message = p.data.message,
        kind = {
          query: 'help',
          report: 'bug'
        }[p.data.kind] ?? p.data.kind;
      let replyEmail = p.data.email;
      if (!replyEmail) {
        const contact = (await db.query('SELECT email FROM email_contacts WHERE user_id=$1 AND verified_at IS NOT NULL', [req.actor.id])).rows[0];
        replyEmail = contact?.email;
      }
      if (!replyEmail) return reply.code(400).send({
        error: 'Enter a valid reply email, subject (3–120 characters) and message (10–4,000 characters).'
      });
      const prior = (await db.query('SELECT user_id FROM support_requests WHERE id=$1', [id])).rows[0];
      if (prior) {
        if (prior.user_id !== req.actor.id) return reply.code(409).send({
          error: 'Please refresh and submit again.'
        });
        return {
          id,
          message: 'This request was already saved. The owner can view it in Support inbox.'
        };
      }
      const count = (await db.query("SELECT COUNT(*) FILTER(WHERE user_id=$1)::int AS personal,COUNT(*)::int AS total FROM support_requests WHERE created_at>NOW()-INTERVAL '24 hours'", [req.actor.id])).rows[0];
      if (count.personal >= 5 || count.total >= 500) return reply.code(429).send({
        error: 'Support submission limit reached. Please try later.'
      });
      await db.query('INSERT INTO support_requests(id,user_id,email,kind,subject,message) VALUES($1,$2,$3,$4,$5,$6)', [id, req.actor.id, replyEmail, kind, subject, message]);
      if (emailReady(config)) {
        await enqueue(db, {
          recipient: config.SUPPORT_EMAIL,
          subject: `[Prix ${kind}] ${subject}`,
          body: `Reference: ${id}\nDiscord user: ${req.actor.id}\nReply email: ${replyEmail}\n\n${message}`,
          replyTo: replyEmail,
          reportId: id
        });
        // Do not send unsolicited acknowledgement emails to arbitrary, unverified addresses.
        const verified = (await db.query('SELECT 1 FROM email_contacts WHERE user_id=$1 AND email=$2 AND verified_at IS NOT NULL', [req.actor.id, replyEmail])).rowCount;
        if (verified) await enqueue(db, {
          recipient: replyEmail,
          subject: 'Prix received your request',
          body: `Reference: ${id}\nYour ${kind} request was saved. The Prix team will review it.`,
          replyTo: config.SUPPORT_EMAIL,
          reportId: id
        });
      }
      return {
        id,
        emailQueued: emailReady(config),
        message: emailReady(config) ? 'Request saved. Owner notification queued; keep your reference number.' : 'Request saved in the owner Support inbox. Email delivery is currently unavailable.'
      };
    });
  });
  app.get('/v1/owner/email', {
    preHandler: ownerAuth
  }, async () => {
    const reports = await pool.query('SELECT * FROM support_requests ORDER BY created_at DESC LIMIT 50'),
      queue = await pool.query('SELECT state,COUNT(*)::int AS total FROM email_outbox GROUP BY state'),
      subscribers = await pool.query('SELECT COUNT(*)::int AS n FROM email_contacts WHERE updates AND verified_at IS NOT NULL');
    const failures = await pool.query("SELECT id,report_id,state,attempts,last_error,created_at FROM email_outbox WHERE state IN ('failed','pending','sending') ORDER BY created_at DESC LIMIT 30");
    return {
      configured: emailReady(config),
      reports: reports.rows,
      queue: queue.rows,
      failures: failures.rows,
      subscribers: subscribers.rows[0].n
    };
  });
  app.post('/v1/owner/email', {
    preHandler: ownerAuth
  }, async (req, reply) => {
    if (!available(reply)) return;
    const p = z.object({
      subject: z.string().trim().min(3).max(120),
      message: z.string().trim().min(10).max(4000),
      confirm: z.literal(true)
    }).safeParse(req.body);
    if (!p.success) return reply.code(400).send({
      error: 'Enter the update and confirm sending.'
    });
    let origin;
    try {
      const u = new URL(config.PUBLIC_WEBSITE_URL);
      if (!['http:', 'https:'].includes(u.protocol) || u.username || u.password) throw Error();
      origin = u.origin;
    } catch {
      return reply.code(400).send({
        error: 'Set PUBLIC_WEBSITE_URL before sending updates.'
      });
    }
    return tx(pool, 'email-broadcast', async db => {
      const recent = await db.query("SELECT 1 FROM email_outbox WHERE kind='update' AND created_at>NOW()-INTERVAL '1 hour' LIMIT 1");
      if (recent.rowCount) return reply.code(429).send({
        error: 'One update broadcast per hour.'
      });
      const contacts = await db.query('SELECT * FROM email_contacts WHERE updates AND verified_at IS NOT NULL LIMIT 1001');
      if (contacts.rowCount > 1000) return reply.code(400).send({
        error: 'This installation supports up to 1,000 subscribers per update.'
      });
      for (const c of contacts.rows) await enqueue(db, {
        recipient: c.email,
        userId: c.user_id,
        kind: 'update',
        subject: p.data.subject,
        body: p.data.message + `\n\nYou opted into Prix updates. Unsubscribe: ${origin}/unsubscribe?token=${c.unsubscribe_token}`,
        replyTo: config.SUPPORT_EMAIL
      });
      return {
        message: `Update queued for ${contacts.rowCount} opted-in subscriber(s).`
      };
    });
  });
}
export async function cleanupEmailData(pool) {
  await pool.query("DELETE FROM email_challenges WHERE created_at<NOW()-INTERVAL '2 days'");
  await pool.query("DELETE FROM email_outbox WHERE created_at<NOW()-INTERVAL '30 days'");
  await pool.query("DELETE FROM support_requests WHERE created_at<NOW()-INTERVAL '90 days'");
}
export async function deliverMailBatch(pool, config, send = sendEmail) {
  await cleanupEmailData(pool);
  if (!emailReady(config)) return;
  for (let n = 0; n < 5; n++) {
    const row = (await pool.query("UPDATE email_outbox SET state='sending',attempts=attempts+1,next_attempt=NOW()+INTERVAL '2 minutes' WHERE id=(SELECT id FROM email_outbox WHERE (state='pending' OR state='sending') AND attempts<4 AND next_attempt<=NOW() ORDER BY created_at FOR UPDATE SKIP LOCKED LIMIT 1) RETURNING *")).rows[0];
    if (!row) break;
    if (row.kind === 'update') {
      const c = await pool.query('SELECT 1 FROM email_contacts WHERE user_id=$1 AND email=$2 AND updates AND verified_at IS NOT NULL', [row.user_id, row.recipient]);
      if (!c.rowCount) {
        await pool.query("UPDATE email_outbox SET state='cancelled' WHERE id=$1", [row.id]);
        continue;
      }
    }
    try {
      await send(config, {
        recipient: row.recipient,
        subject: row.subject,
        body: row.body,
        replyTo: row.reply_to
      });
      await pool.query("UPDATE email_outbox SET state='sent',last_error=NULL WHERE id=$1", [row.id]);
    } catch (error) {
      const retry = !/BREVO_HTTP_4\d\d/.test(error.message) || error.message === 'BREVO_HTTP_429';
      await pool.query("UPDATE email_outbox SET state=$2,last_error=$3,next_attempt=NOW()+INTERVAL '5 minutes' WHERE id=$1", [row.id, retry && row.attempts < 4 ? 'pending' : 'failed', String(error.message).slice(0, 80)]);
    }
  }
  await pool.query("UPDATE email_outbox SET state='failed',last_error='Delivery unconfirmed after retries' WHERE state='sending' AND attempts>=4 AND next_attempt<NOW()");
}
