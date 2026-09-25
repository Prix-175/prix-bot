/* JSON body ko size aur timeout limit ke andar read karta hai. */
import { ConnectionError } from './connection-errors';
// Bound bytes while reading, even without Content-Length. Never buffer a giant body first.
export async function readJsonBounded(request: Request, limit = 16_384): Promise<any> {
  const length = request.headers.get('content-length');
  if (length && (!/^\d+$/.test(length) || Number(length) > limit)) throw new ConnectionError('BODY_TOO_LARGE', 'This request is too large.', 413);
  const reader = request.body?.getReader();
  if (!reader) throw new ConnectionError('INVALID_JSON', 'Send a valid JSON object.', 400);
  let bytes = 0;
  const parts: Uint8Array[] = [];
  let timeout: ReturnType<typeof setTimeout> | undefined;
  const expired = new Promise<never>((_, reject) => {
    timeout = setTimeout(() => {
      void reader.cancel().catch(() => {});
      reject(new ConnectionError('BODY_TIMEOUT', 'The request took too long to upload.', 408));
    }, 15_000);
  });
  try {
    while (true) {
      const chunk = await Promise.race([reader.read(), expired]);
      if (chunk.done) break;
      bytes += chunk.value.byteLength;
      if (bytes > limit) {
        void reader.cancel().catch(() => {});
        throw new ConnectionError('BODY_TOO_LARGE', 'This request is too large.', 413);
      }
      parts.push(chunk.value);
    }
    const content = new Uint8Array(bytes);
    let offset = 0;
    for (const part of parts) {
      content.set(part, offset);
      offset += part.byteLength;
    }
    try {
      const value = JSON.parse(new TextDecoder('utf-8', {
        fatal: true
      }).decode(content));
      if (!value || typeof value !== 'object' || Array.isArray(value)) throw new Error();
      return value;
    } catch {
      throw new ConnectionError('INVALID_JSON', 'Send a valid JSON object.', 400);
    }
  } finally {
    clearTimeout(timeout);
    reader.releaseLock();
  }
}
