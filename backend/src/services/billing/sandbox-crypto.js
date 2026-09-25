/* Fake checkout records ke liye encryption/signing helpers. Koi gateway account ya live payment nahi. */
import { createCipheriv, createDecipheriv, createHmac, hkdfSync, randomBytes, timingSafeEqual } from 'node:crypto';
export function sandboxKeys(secret) {
  if (typeof secret !== 'string' || !/^[A-Za-z0-9_-]{43}$/.test(secret) || Buffer.from(secret, 'base64url').length !== 32) throw new Error('Invalid sandbox encryption key.');
  const master = Buffer.from(secret, 'base64url');
  const derive = label => Buffer.from(hkdfSync('sha256', master, 'prix-checkout-sandbox-v1', label, 32));
  return { encryption: derive('encryption'), lookup: derive('lookup'), signing: derive('signing') };
}
export function lookup(keys, kind, value) {
  return createHmac('sha256', keys.lookup).update(`${kind}:${value}`).digest('hex');
}
export function seal(keys, id, details) {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', keys.encryption, iv);
  cipher.setAAD(Buffer.from(`prix:LOCAL_TEST:${id}`));
  const encrypted = Buffer.concat([cipher.update(JSON.stringify(details), 'utf8'), cipher.final()]);
  return ['v1', iv.toString('base64url'), cipher.getAuthTag().toString('base64url'), encrypted.toString('base64url')].join('.');
}
export function unseal(keys, id, value) {
  const [v, iv, tag, ciphertext, extra] = value.split('.');
  if (v !== 'v1' || !iv || !tag || !ciphertext || extra) throw new Error('Invalid encrypted sandbox receipt.');
  const decipher = createDecipheriv('aes-256-gcm', keys.encryption, Buffer.from(iv, 'base64url'));
  decipher.setAAD(Buffer.from(`prix:LOCAL_TEST:${id}`));
  decipher.setAuthTag(Buffer.from(tag, 'base64url'));
  return JSON.parse(Buffer.concat([decipher.update(Buffer.from(ciphertext, 'base64url')), decipher.final()]).toString('utf8'));
}
export function signEvent(keys, raw) { return createHmac('sha256', keys.signing).update(raw).digest('hex'); }
export function validSignature(keys, raw, signature) {
  if (typeof signature !== 'string' || !/^[a-f0-9]{64}$/.test(signature)) return false;
  return timingSafeEqual(Buffer.from(signEvent(keys, raw), 'hex'), Buffer.from(signature, 'hex'));
}
