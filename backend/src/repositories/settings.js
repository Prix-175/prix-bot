/* Server settings database se read/save karta hai. */
import { randomUUID } from "node:crypto";
import { ConflictError } from "../../../shared/src/errors.js";
import { DEFAULT_GUILD_SETTINGS, toPublicGuildSettings } from "../../../shared/src/settings.js";
export function createSettingsRepository(pool) {
  return {
    async getOrCreate(guildId) {
      await pool.query(`INSERT INTO guild_settings (guild_id, settings)
         VALUES ($1, $2::jsonb)
         ON CONFLICT (guild_id) DO NOTHING`, [guildId, JSON.stringify(DEFAULT_GUILD_SETTINGS)]);
      const result = await pool.query("SELECT guild_id, version, settings, updated_at FROM guild_effective_settings WHERE guild_id = $1", [guildId]);
      return toPublicGuildSettings(result.rows[0]);
    },
    async update(guildId, input, actorId, requestId) {
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        const current = await client.query("SELECT version, settings FROM guild_settings WHERE guild_id = $1 FOR UPDATE", [guildId]);
        let persistedPlan = DEFAULT_GUILD_SETTINGS.plan;
        if (current.rowCount === 0) {
          await client.query("INSERT INTO guild_settings (guild_id, settings) VALUES ($1, $2::jsonb)", [guildId, JSON.stringify(DEFAULT_GUILD_SETTINGS)]);
        } else if (Number(current.rows[0].version) !== input.version) {
          throw new ConflictError();
        } else {
          persistedPlan = current.rows[0].settings?.plan ?? DEFAULT_GUILD_SETTINGS.plan;
        }
        const settings = structuredClone(input);
        delete settings.guildId;
        delete settings.version;
        delete settings.updatedAt;
        // The settings editor can display a plan but cannot grant one. Billing/admin
        // code updates entitlements through a separate trusted transaction.
        settings.plan = persistedPlan;
        settings.planExpiresAt = current.rows[0]?.settings?.planExpiresAt ?? null;
        const result = await client.query(`UPDATE guild_settings
           SET settings = $2::jsonb, version = version + 1, updated_at = NOW()
           WHERE guild_id = $1
           RETURNING guild_id, version, settings, updated_at`, [guildId, JSON.stringify(settings)]);
        await client.query(`INSERT INTO audit_events
             (guild_id, actor_id, action, target_type, target_id, request_id, metadata)
           VALUES ($1, $2, 'GUILD_SETTINGS_UPDATED', 'GUILD', $1, $3, $4::jsonb)`, [guildId, actorId, requestId || randomUUID(), JSON.stringify({
          fromVersion: input.version,
          toVersion: Number(result.rows[0].version)
        })]);
        await client.query("COMMIT");
        return this.getOrCreate(guildId);
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      } finally {
        client.release();
      }
    }
  };
}
