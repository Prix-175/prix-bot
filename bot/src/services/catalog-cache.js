import {FREE_ACCESS_MODE} from "../../../shared/src/access-mode.js";
import {runtimeCatalog} from "../../../shared/src/free-catalog.js";
/* Plans aur command rules cache karta hai; update par cache refresh hoti hai. */
import { createClient } from "redis";
import { DEFAULT_COMMERCIAL_CATALOG, tierAllowsCommand } from "../../../shared/src/commercial-catalog.js";
export class CommercialCatalogCache {
  #pool;
  #ttlMs;
  #value;
  #expiresAt = 0;
  #inflight;
  #subscriber;
  #warned = false;
  constructor({
    pool,
    ttlMs = 30_000
  }) {
    this.#pool = pool;
    this.#ttlMs = ttlMs;
  }
  async start(redisUrl) {
    if (!redisUrl) return;
    this.#subscriber = createClient({
      url: redisUrl,
      socket: {
        connectTimeout: 1_500,
        reconnectStrategy: retries => retries >= 1 ? false : 250
      }
    });
    this.#subscriber.on("error", error => {
      if (this.#warned) return;
      this.#warned = true;
      console.warn(JSON.stringify({
        level: "warn",
        event: "catalog_redis_unavailable",
        message: error.message
      }));
    });
    try {
      await this.#subscriber.connect();
      await this.#subscriber.subscribe("prix:commercial-catalog:updated", () => this.invalidate());
    } catch {
      if (this.#subscriber.isOpen) this.#subscriber.destroy();
      this.#subscriber = undefined;
    }
  }
  async get() {
    if(FREE_ACCESS_MODE) return this.#value ??= runtimeCatalog(DEFAULT_COMMERCIAL_CATALOG);
    if (this.#value && this.#expiresAt > Date.now()) return this.#value;
    if (this.#inflight) return this.#inflight;
    this.#inflight = this.#load().finally(() => {
      this.#inflight = undefined;
    });
    return this.#inflight;
  }
  async #load() {
    try {
      const result = await this.#pool.query("SELECT version,catalog,updated_at FROM commercial_catalog WHERE id=TRUE");
      this.#value = result.rowCount ? {
        ...result.rows[0].catalog,
        version: Number(result.rows[0].version),
        billingEnabled: false,
        updatedAt: new Date(result.rows[0].updated_at).toISOString()
      } : structuredClone(DEFAULT_COMMERCIAL_CATALOG);
    } catch (error) {
      if (!this.#warned) console.warn(JSON.stringify({
        level: "warn",
        event: "catalog_fallback",
        message: error.message
      }));
      this.#warned = true;
      // Never replace owner restrictions with permissive defaults during an outage.
      throw Object.assign(new Error("Plan settings are temporarily unavailable. Please retry shortly."), {
        code: "USER_ERROR"
      });
    }
    this.#value = runtimeCatalog(this.#value);
    this.#expiresAt = Date.now() + this.#ttlMs;
    return this.#value;
  }
  async allows(tierCode, commandId) {
    return tierAllowsCommand(await this.get(), tierCode, commandId);
  }
  async limit(tierCode, key, fallback = 0) {
    const catalog = await this.get();
    return catalog.tiers.find(tier => tier.code === tierCode)?.limits?.[key] ?? fallback;
  }
  invalidate() {
    this.#expiresAt = 0;
  }
  async close() {
    if (this.#subscriber?.isOpen) await this.#subscriber.quit();
  }
}
