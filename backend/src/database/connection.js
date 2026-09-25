/* Backend ka PostgreSQL connection pool aur health check. */
import pg from "pg";
const {
  Pool
} = pg;
export function createDatabase(databaseUrl) {
  const pool = new Pool({
    connectionString: databaseUrl,
    max: 10,
    statement_timeout: 15000,
    idle_in_transaction_session_timeout: 30000,
    idleTimeoutMillis: 30_000,
    connectionTimeoutMillis: 5_000,
    allowExitOnIdle: false
  });
  pool.on("error", error => {
    console.error(JSON.stringify({
      level: "error",
      event: "postgres_pool_error",
      message: error.message
    }));
  });
  return {
    pool,
    async health() {
      const startedAt = performance.now();
      await pool.query("SELECT 1");
      return {
        ok: true,
        latencyMs: Math.round(performance.now() - startedAt)
      };
    },
    async close() {
      await pool.end();
    }
  };
}
