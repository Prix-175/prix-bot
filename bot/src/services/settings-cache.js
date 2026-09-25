/* Server settings cache karta hai aur Redis update par fresh data leta hai. */
import { createClient } from "redis";
import { DEFAULT_GUILD_SETTINGS, mergeGuildSettings } from "../../../shared/src/settings.js";
export class GuildSettingsCache {
  #pool;
  #ttlMs;
  #cache = new Map();
  #inflight = new Map();
  #subscriber;
  #publisher;
  constructor({
    pool,
    ttlMs
  }) {
    this.#pool = pool;
    this.#ttlMs = ttlMs;
  }
  async start(redisUrl) {
    if (!redisUrl) return;
    let errorReported = false;
    this.#subscriber = createClient({
      url: redisUrl,
      socket: {
        connectTimeout: 1_500,
        reconnectStrategy: retries => retries >= 1 ? false : 250
      }
    });
    this.#publisher = this.#subscriber.duplicate();
    this.#publisher.on("error", () => {/* Best-effort invalidation; database TTL remains authoritative. */});
    this.#subscriber.on("ready", () => {
      errorReported = false;
    });
    this.#subscriber.on("error", error => {
      if (errorReported) return;
      errorReported = true;
      console.warn(JSON.stringify({
        level: "warn",
        event: "redis_unavailable_using_database_ttl",
        message: error.message
      }));
    });
    try {
      await Promise.all([this.#subscriber.connect(), this.#publisher.connect()]);
      await this.#subscriber.subscribe("prix:guild-settings:updated", message => {
        try {
          const event = JSON.parse(message);
          if (event.guildId) this.invalidate(event.guildId);
        } catch {
          console.warn(JSON.stringify({
            level: "warn",
            event: "invalid_settings_event"
          }));
        }
      });
    } catch {
      if (this.#subscriber.isOpen) this.#subscriber.destroy();
      if (this.#publisher?.isOpen) this.#publisher.destroy();
      this.#subscriber = undefined;
      this.#publisher = undefined;
    }
  }
  async get(guildId) {
    const cached = this.#cache.get(guildId);
    if (cached && cached.expiresAt > Date.now() && (!cached.value.planExpiresAt || Date.parse(cached.value.planExpiresAt) > Date.now() || cached.value.plan === "FREE")) return cached.value;
    if (this.#inflight.has(guildId)) return this.#inflight.get(guildId);
    const load = this.#load(guildId).finally(() => this.#inflight.delete(guildId));
    this.#inflight.set(guildId, load);
    return load;
  }
  async #load(guildId) {
    let result = await this.#pool.query("SELECT version, settings, updated_at FROM guild_effective_settings WHERE guild_id = $1", [guildId]);
    if (!result.rowCount) {
      await this.#pool.query("INSERT INTO guild_settings(guild_id,settings) VALUES($1,$2::jsonb) ON CONFLICT(guild_id) DO NOTHING", [guildId, JSON.stringify(DEFAULT_GUILD_SETTINGS)]);
      result = await this.#pool.query("SELECT version, settings, updated_at FROM guild_effective_settings WHERE guild_id = $1", [guildId]);
    }
    const value = result.rowCount ? {
      guildId,
      version: Number(result.rows[0].version),
      ...mergeGuildSettings(result.rows[0].settings),
      updatedAt: new Date(result.rows[0].updated_at).toISOString()
    } : {
      guildId,
      version: 0,
      ...mergeGuildSettings(DEFAULT_GUILD_SETTINGS),
      updatedAt: new Date(0).toISOString()
    };
    this.#cache.set(guildId, {
      value,
      expiresAt: Date.now() + this.#ttlMs
    });
    return value;
  }
  invalidate(guildId) {
    this.#cache.delete(guildId);
  }
  async publish(guildId, version) {
    if (this.#publisher?.isReady) await this.#publisher.publish("prix:guild-settings:updated", JSON.stringify({
      guildId,
      version,
      at: new Date().toISOString()
    }));
  }
  async close() {
    await Promise.allSettled([this.#subscriber?.isOpen ? this.#subscriber.quit() : undefined, this.#publisher?.isOpen ? this.#publisher.quit() : undefined]);
  }
}
