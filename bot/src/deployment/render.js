// One active Discord connection per application, including overlapping deploys.
import pg from 'pg';
import { setTimeout as wait } from 'node:timers/promises';
import { readMigrations, schemaReady } from '../../../shared/src/deployment/schema.js';
import { loadConfig } from '../config/environment.js';
const config = loadConfig();
const client = new pg.Client({connectionString:config.DATABASE_URL,connectionTimeoutMillis:10000});
const migrations = await readMigrations(new URL('../../../database/migrations/', import.meta.url));
// Losing the lock connection must stop the bot, otherwise two copies could run.
client.on('error', () => { console.error('[Prix] Bot lease connection lost; restarting safely.'); process.exit(1); });
const abort = new AbortController();
const onStop = () => abort.abort();
process.once('SIGINT', onStop); process.once('SIGTERM', onStop);
try {
  await client.connect();
  let ready = false;
  for (let n=0;n<180;n++) {
    if (abort.signal.aborted) break;
    if (await schemaReady(client,migrations)) {
      const lock = await client.query('SELECT pg_try_advisory_lock(hashtextextended($1, 0)) AS locked', [`prix:bot:${config.CLIENT_ID}`]);
      if (lock.rows[0]?.locked) {ready=true;break;}
    }
    if (n % 12 === 0) console.log('[Prix] Waiting for database migrations or previous bot to stop...');
    await wait(5000, undefined, {signal:abort.signal});
  }
  if (!ready) throw new Error('Database/previous bot not ready. Check API logs; keep bot at one instance.');
  if (process.env.DEPLOY_SLASH_COMMANDS === 'true') await import('../deploy-commands.js');
  process.removeListener('SIGINT',onStop); process.removeListener('SIGTERM',onStop);
  await import('../index.js');
  // Keep this client open: PostgreSQL owns the lease until this process exits.
} catch (error) {
  await client.end().catch(()=>{});
  if (error.name === 'AbortError') process.exit(0);
  console.error('[Prix] Bot startup failed:', error.message);
  process.exit(1);
}
