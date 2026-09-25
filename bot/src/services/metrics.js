/* Command count aur timing ko chhote batches me database me save karta hai. */
export class MetricsBuffer {
  #pool;
  #items = new Map();
  #timer;
  constructor(pool) {
    this.#pool = pool;
  }
  start() {
    this.#timer = setInterval(() => void this.flush(), 10_000);
    this.#timer.unref();
  }
  record({
    guildId,
    commandName,
    ok,
    latencyMs
  }) {
    const key = `${guildId}:${commandName}`;
    const item = this.#items.get(key) ?? {
      guildId,
      commandName,
      success: 0,
      errors: 0,
      latency: 0
    };
    if (ok) item.success += 1;else item.errors += 1;
    item.latency += Math.max(0, Math.round(latencyMs));
    this.#items.set(key, item);
  }
  async flush() {
    if (!this.#items.size) return;
    const batch = [...this.#items.values()];
    this.#items.clear();
    try {
      for (const item of batch) {
        await this.#pool.query(`INSERT INTO command_metrics_hourly
             (bucket_start, guild_id, command_name, success_count, error_count, total_latency_ms)
           VALUES (date_trunc('hour', NOW()), $1, $2, $3, $4, $5)
           ON CONFLICT (bucket_start, guild_id, command_name)
           DO UPDATE SET success_count = command_metrics_hourly.success_count + EXCLUDED.success_count,
                         error_count = command_metrics_hourly.error_count + EXCLUDED.error_count,
                         total_latency_ms = command_metrics_hourly.total_latency_ms + EXCLUDED.total_latency_ms`, [item.guildId, item.commandName, item.success, item.errors, item.latency]);
      }
    } catch (error) {
      console.error(JSON.stringify({
        level: "warn",
        event: "metrics_flush_failed",
        message: error.message
      }));
    }
  }
  async close() {
    if (this.#timer) clearInterval(this.#timer);
    await this.flush();
  }
}
