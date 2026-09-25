/* day5 email.test: existing behavior ko check karne wale tests. Production bot is file ko nahi chalata. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { PGlite } from '@electric-sql/pglite';
import { readFile } from 'node:fs/promises';
import Fastify from 'fastify';
import { registerEmailRoutes, deliverMailBatch, sendEmail } from '../backend/src/services/email.js';
import { createDashboardAuth } from '../backend/src/middleware/auth.js';
const owner = '333333333333333333',
  member = '444444444444444444';
test('Brevo protocol sends server-side key without HTML injection', async () => {
  let options;
  await sendEmail({
    BREVO_API_KEY: 'mock-key',
    BREVO_SENDER_EMAIL: 'sender@example.com',
    SUPPORT_EMAIL: 'support@example.com'
  }, {
    recipient: 'user@example.com',
    subject: 'Hello',
    body: '<script>test</script>'
  }, async (url, o) => {
    assert.equal(url, 'https://api.brevo.com/v3/smtp/email');
    options = o;
    return {
      ok: true
    };
  });
  assert.equal(options.headers['api-key'], 'mock-key');
  assert.equal(JSON.parse(options.body).textContent, '<script>test</script>');
  assert.equal(JSON.parse(options.body).htmlContent, undefined);
});
test('Email verification, tenant access, consent, support and durable queue', async t => {
  const db = new PGlite();
  await db.waitReady;
  await db.exec(await readFile(new URL('../database/migrations/006_email_support.sql', import.meta.url), 'utf8'));
  const pool = {
    async query(sql, args) {
      const r = await db.query(sql, args);
      return {
        ...r,
        rowCount: r.rows.length || r.affectedRows || 0
      };
    },
    async connect() {
      return {
        ...pool,
        release() {}
      };
    }
  };
  const config = {
    DASHBOARD_API_KEY: 'a'.repeat(32),
    OWNER_USER_ID: owner,
    BREVO_API_KEY: 'mock',
    BREVO_SENDER_EMAIL: 'sender@example.com',
    SUPPORT_EMAIL: 'support@example.com',
    PUBLIC_WEBSITE_URL: 'https://prix.example.com'
  };
  const sent = [];
  const send = async (c, p) => {
    sent.push(p);
  };
  const app = Fastify();
  registerEmailRoutes(app, {
    config,
    database: {
      pool
    },
    authenticate: createDashboardAuth(config.DASHBOARD_API_KEY),
    send
  });
  const call = (method, url, payload, actor = member) => app.inject({
    method,
    url,
    headers: {
      authorization: 'Bearer ' + config.DASHBOARD_API_KEY,
      'x-prix-actor-id': actor
    },
    payload
  });
  let challenge, code;
  await t.test('Verify codes are hashed, scoped, single-use and expiring', async () => {
    let r = await call('POST', '/v1/email/code', {
      email: 'Member@example.com'
    });
    assert.equal(r.statusCode, 200, r.body);
    challenge = r.json().challengeId;
    code = sent[0].body.match(/\b\d{6}\b/)[0];
    const stored = (await pool.query('SELECT * FROM email_challenges WHERE id=$1', [challenge])).rows[0];
    assert.notEqual(stored.code_hash, code);
    assert.equal(stored.code_hash.length, 64);
    assert.equal((await call('POST', '/v1/email/verify', {
      challengeId: challenge,
      code
    }, owner)).statusCode, 400);
    assert.equal((await call('POST', '/v1/email/code', {
      email: 'member@example.com'
    })).statusCode, 429);
    assert.equal((await call('POST', '/v1/email/verify', {
      challengeId: challenge,
      code: '000000'
    })).statusCode, 400);
    assert.equal((await call('POST', '/v1/email/verify', {
      challengeId: challenge,
      code
    })).statusCode, 200);
    assert.equal((await call('POST', '/v1/email/verify', {
      challengeId: challenge,
      code
    })).statusCode, 400);
  });
  await t.test('Unverified users cannot report; verified report queues both destinations', async () => {
    const payload = {
      kind: 'bug',
      subject: 'Role test',
      message: 'The role test had an error.'
    };
    assert.equal((await call('POST', '/v1/support', payload, owner)).statusCode, 400);
    const r = await call('POST', '/v1/support', payload);
    assert.equal(r.statusCode, 200, r.body);
    const rows = (await pool.query('SELECT * FROM email_outbox')).rows;
    assert.equal(rows.length, 2);
    assert.ok(rows.some(r => r.recipient === config.SUPPORT_EMAIL && r.reply_to === 'member@example.com'));
    assert.equal((await call('GET', '/v1/owner/email')).statusCode, 403);
    await deliverMailBatch(pool, config, send);
    assert.equal((await pool.query("SELECT * FROM email_outbox WHERE state='sent'")).rowCount, 2);
  });
  await t.test('Update broadcast requires owner, confirmation and explicit opt-in', async () => {
    const body = {
      subject: 'Prix update',
      message: 'A new Prix update is available.',
      confirm: true
    };
    assert.equal((await call('POST', '/v1/owner/email', body)).statusCode, 403);
    assert.equal((await call('POST', '/v1/owner/email', {
      ...body,
      confirm: false
    }, owner)).statusCode, 400);
    let r = await call('POST', '/v1/owner/email', body, owner);
    assert.equal(r.statusCode, 200);
    assert.match(r.json().message, /0 opted/);
    assert.equal((await call('POST', '/v1/email/preferences', {
      updates: true
    })).statusCode, 200);
    r = await call('POST', '/v1/owner/email', body, owner);
    assert.equal(r.statusCode, 200, r.body);
    assert.match(r.json().message, /1 opted/);
    const contact = (await pool.query('SELECT * FROM email_contacts WHERE user_id=$1', [member])).rows[0];
    assert.ok(contact.consent_at);
    await call('POST', '/v1/email/unsubscribe', {
      token: contact.unsubscribe_token
    }, 'public-website');
    await deliverMailBatch(pool, config, send);
    assert.equal((await pool.query("SELECT * FROM email_outbox WHERE kind='update' AND state='cancelled'")).rowCount, 1);
  });
  await t.test('Transient provider errors preserve and retry queued reports', async () => {
    await call('POST', '/v1/support', {
      kind: 'help',
      subject: 'Second request',
      message: 'Please help me check the bot.'
    });
    await deliverMailBatch(pool, config, async () => {
      throw new Error('BREVO_HTTP_503');
    });
    assert.ok((await pool.query("SELECT * FROM email_outbox WHERE state='pending'")).rowCount > 0);
    await pool.query("UPDATE email_outbox SET next_attempt=NOW()-INTERVAL '1 second' WHERE state='pending'");
    await deliverMailBatch(pool, config, send);
    assert.equal((await pool.query("SELECT * FROM email_outbox WHERE state='pending'")).rowCount, 0);
  });
  await app.close();
  await db.close();
});
