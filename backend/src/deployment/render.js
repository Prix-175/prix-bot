// Render entry point: migrate before API starts. No Docker daemon is needed.
import pg from 'pg';
import { readMigrations, applyMigrations } from '../../../shared/src/deployment/schema.js';
import { loadConfig } from '../config/environment.js';
const config = loadConfig();
const client = new pg.Client({connectionString:config.DATABASE_URL,connectionTimeoutMillis:10000});
try {
  await client.connect();
  await applyMigrations(client, await readMigrations(new URL('../../../database/migrations/', import.meta.url)));
} finally { await client.end(); }
if (process.argv[2] !== 'migrate') await import('../index.js');
