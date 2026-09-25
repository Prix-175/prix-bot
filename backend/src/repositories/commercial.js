/* Owner ke plans aur command rules database me read/save karta hai. */
import { FREE_ACCESS_MODE } from "../../../shared/src/access-mode.js";
import { cleanRetiredCatalogEntries } from "../../../shared/src/catalog-compatibility.js";
import { WEBSITE_DEFAULTS } from "../../../shared/src/public-site.js";
import { randomUUID } from "node:crypto";
import { DEFAULT_COMMERCIAL_CATALOG } from "../../../shared/src/commercial-catalog.js";
import { ConflictError } from "../../../shared/src/errors.js";
const cleanSeed = () => {
  const seed = structuredClone(DEFAULT_COMMERCIAL_CATALOG);
  delete seed.version;
  delete seed.updatedAt;
  return seed;
};
const publicRow = row => ({
  ...cleanRetiredCatalogEntries(row.catalog),
  website: {
    ...WEBSITE_DEFAULTS,
    ...row.catalog.website
  },
  version: Number(row.version),
  billingEnabled: false,
  updatedAt: new Date(row.updated_at).toISOString()
});
export function createCommercialRepository(pool) {
  return {
    async getOrCreate() {
      await pool.query("INSERT INTO commercial_catalog (id, catalog) VALUES (TRUE, $1::jsonb) ON CONFLICT (id) DO NOTHING", [JSON.stringify(cleanSeed())]);
      const result = await pool.query("SELECT version, catalog, updated_at FROM commercial_catalog WHERE id = TRUE");
      return publicRow(result.rows[0]);
    },
    async update(input, actorId, requestId) {
      const client = await pool.connect();
      try {
        await client.query("BEGIN");
        const current = await client.query("SELECT version, catalog FROM commercial_catalog WHERE id = TRUE FOR UPDATE");
        if (!current.rowCount) await client.query("INSERT INTO commercial_catalog (id, catalog) VALUES (TRUE, $1::jsonb)", [JSON.stringify(cleanSeed())]);else if (Number(current.rows[0].version) !== input.version) throw new ConflictError("Plan catalog changed elsewhere. Refresh and retry.");
        const catalog = structuredClone(input);
        // Website saves must leave the paused commercial configuration exactly as stored.
        if (FREE_ACCESS_MODE && current.rows[0]?.catalog) {
          catalog.tiers = current.rows[0].catalog.tiers;
          catalog.promos = current.rows[0].catalog.promos;
        }
        delete catalog.version;
        delete catalog.updatedAt;
        catalog.billingEnabled = false;
        const saved = await client.query("UPDATE commercial_catalog SET catalog=$1::jsonb, version=version+1, updated_at=NOW() WHERE id=TRUE RETURNING version,catalog,updated_at", [JSON.stringify(catalog)]);
        await client.query("INSERT INTO audit_events (guild_id,actor_id,action,target_type,target_id,request_id,metadata) VALUES ('GLOBAL',$1,'COMMERCIAL_CATALOG_UPDATED','COMMERCIAL_CATALOG','default',$2,$3::jsonb)", [actorId, requestId || randomUUID(), JSON.stringify({
          fromVersion: input.version,
          toVersion: Number(saved.rows[0].version)
        })]);
        await client.query("COMMIT");
        return publicRow(saved.rows[0]);
      } catch (error) {
        await client.query("ROLLBACK");
        throw error;
      } finally {
        client.release();
      }
    }
  };
}
