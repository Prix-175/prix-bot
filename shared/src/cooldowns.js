/* cooldowns: bot aur dashboard dono me use hone wala common code. */
export class CooldownManager {
  #entries = new Map();
  consume(key, durationMs, now = Date.now()) {
    const expiresAt = this.#entries.get(key) ?? 0;
    if (expiresAt > now) return {
      allowed: false,
      retryAfterMs: expiresAt - now
    };
    this.#entries.set(key, now + durationMs);
    if (this.#entries.size > 50_000) this.sweep(now);
    return {
      allowed: true,
      retryAfterMs: 0
    };
  }
  sweep(now = Date.now()) {
    for (const [key, expiresAt] of this.#entries) {
      if (expiresAt <= now) this.#entries.delete(key);
    }
  }
}
