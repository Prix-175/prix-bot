/* day12 security.test: existing behavior ko check karne wale tests. Production bot is file ko nahi chalata. */
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildServer } from '../src/server.js';
import { requestRateKey } from '../src/middleware/request-security.js';
import { deliverMailBatch } from '../src/services/email.js';
const key = 'a'.repeat(48),
  owner = '123456789012345678';
const make = async (extra = {}) => buildServer({
  config: {
    LOG_LEVEL: 'silent',
    DASHBOARD_API_KEY: key,
    ...extra
  },
  database: {
    health: async () => ({
      ok: true
    }),
    pool: {}
  },
  repository: {
    getOrCreate: async () => ({
      prefix: '!'
    })
  },
  commercialRepository: {
    getOrCreate: async () => ({
      tiers: []
    })
  },
  publisher: {
    connected: false
  }
});
test('owner routes fail closed when owner ID missing, mismatched or unauthenticated', async () => {
  const app = await make();
  assert.equal((await app.inject({
    url: '/v1/owner/commands',
    headers: {
      authorization: `Bearer ${key}`,
      'x-prix-actor-id': owner
    }
  })).statusCode, 403);
  await app.close();
  const configured = await make({
    OWNER_USER_ID: owner
  });
  assert.equal((await configured.inject({
    url: '/v1/owner/commands',
    headers: {
      authorization: `Bearer ${key}`,
      'x-prix-actor-id': '223456789012345678'
    }
  })).statusCode, 403);
  assert.equal((await configured.inject({
    url: '/v1/owner/commands',
    headers: {
      'x-prix-actor-id': owner
    }
  })).statusCode, 401);
  assert.equal((await configured.inject({
    url: '/v1/owner/commands',
    headers: {
      authorization: `Bearer ${key}`,
      'x-prix-actor-id': owner
    }
  })).statusCode, 200);
  await configured.close();
});
test('users behind a Docker bridge receive separate limits; forged actor headers do not', () => {
  const req = {
    headers: {
      authorization: `Bearer ${key}`,
      'x-prix-actor-id': owner
    },
    ip: '172.18.0.1'
  };
  assert.notEqual(requestRateKey(req, key), requestRateKey({
    ...req,
    headers: {
      ...req.headers,
      'x-prix-actor-id': '223456789012345678'
    }
  }, key));
  assert.equal(requestRateKey({
    ...req,
    headers: {
      'x-prix-actor-id': owner
    }
  }, key), 'anonymous:172.18.0.1');
});
test('malformed JSON, oversized requests and rate limits stay 4xx, not generic 500', async () => {
  const app = await make();
  const bad = await app.inject({
    url: '/v1/email/support',
    method: 'POST',
    headers: {
      'content-type': 'application/json'
    },
    payload: '{bad'
  });
  assert.equal(bad.statusCode, 400);
  const large = await app.inject({
    url: '/v1/email/support',
    method: 'POST',
    headers: {
      'content-type': 'application/json'
    },
    payload: JSON.stringify({
      text: 'x'.repeat(300000)
    })
  });
  assert.equal(large.statusCode, 413);
  let response;
  for (let n = 0; n < 65; n++) response = await app.inject({
    url: '/health',
    remoteAddress: '10.1.1.1'
  });
  assert.equal(response.statusCode, 429);
  assert.equal(response.json().code, 'RATE_LIMITED');
  assert.ok(response.headers['retry-after']);
  await app.close();
});
test('support retention runs with Brevo disabled and also removes expired pending emails', async () => {
  const queries = [];
  await deliverMailBatch({
    query: async q => {
      queries.push(q);
      return {
        rows: []
      };
    }
  }, {});
  assert.equal(queries.length, 3);
  assert.ok(queries.some(q => q.includes('support_requests') && q.includes('90 days')));
  assert.ok(queries.some(q => q.includes('email_outbox') && q.includes('30 days') && !q.includes("state IN")));
});
