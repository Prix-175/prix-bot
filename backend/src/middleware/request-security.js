/* API credentials, rate-limit key aur safe errors ke helpers. */
import { timingSafeEqual } from 'node:crypto';
export function hasServiceCredential(request, expected) {
  const auth = request.headers.authorization;
  if (typeof auth !== 'string' || !auth.startsWith('Bearer ') || typeof expected !== 'string' || expected.length < 32) return false;
  const a = Buffer.from(auth.slice(7)),
    b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}
export function requestRateKey(request, apiKey) {
  // An untrusted actor header never grants a separate allowance without service auth.
  if (!hasServiceCredential(request, apiKey)) return `anonymous:${request.ip}`;
  const actor = request.headers['x-prix-actor-id'];
  return typeof actor === 'string' && /^\d{17,20}$/.test(actor) ? `user:${actor}` : 'service:public';
}
export function clientFailure(error, requestId) {
  const messages = {
    400: 'Invalid request.',
    403: 'Request limit exceeded. Retry later.',
    404: 'Not found.',
    408: 'Request timed out.',
    413: 'Request body is too large.',
    415: 'Send JSON with Content-Type: application/json.',
    429: 'Too many requests. Please retry shortly.'
  };
  const status = Number(error?.statusCode);
  return messages[status] ? {
    statusCode: status,
    body: {
      error: messages[status],
      code: status === 429 || status === 403 ? 'RATE_LIMITED' : `HTTP_${status}`,
      requestId
    }
  } : null;
}
