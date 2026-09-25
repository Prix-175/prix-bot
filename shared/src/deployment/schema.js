// SQL files stay unchanged. A ledger prevents accidental repeat/edited migrations.
import { createHash } from 'node:crypto';
import { readFile, readdir } from 'node:fs/promises';
export async function readMigrations(directory) {
  const names = (await readdir(directory)).filter(n => /^\d+_[\w-]+\.sql$/.test(n)).sort();
  if (!names.length) throw new Error('No database migrations found in this release.');
  return Promise.all(names.map(async name => {
    const sql = await readFile(new URL(name, directory), 'utf8');
    // Existing files use one outer transaction. DO $$ blocks are left intact.
    const body = sql.replace(/^((?:\s|--[^\n]*(?:\n|$))*)BEGIN\s*;/i, '$1').replace(/COMMIT\s*;\s*$/i, '');
    if (body === sql || !/COMMIT\s*;\s*$/i.test(sql)) throw new Error(`Migration must have an outer transaction: ${name}`);
    return {name, body, checksum:createHash('sha256').update(sql).digest('hex')};
  }));
}
export async function applyMigrations(client, migrations, log = console.log) {
  await client.query('SELECT pg_advisory_lock(728194, 1)');
  try {
    await client.query('CREATE TABLE IF NOT EXISTS prix_schema_migrations (name TEXT PRIMARY KEY, checksum TEXT NOT NULL, applied_at TIMESTAMPTZ NOT NULL DEFAULT NOW())');
    for (const m of migrations) {
      const existing = await client.query('SELECT checksum FROM prix_schema_migrations WHERE name=$1', [m.name]);
      if (existing.rows.length) {
        if (existing.rows[0].checksum !== m.checksum) throw new Error(`Applied migration changed: ${m.name}. Restore its original file; use a new migration for changes.`);
        continue;
      }
      await client.query('BEGIN');
      try {
        await client.query(m.body);
        await client.query('INSERT INTO prix_schema_migrations(name,checksum) VALUES($1,$2)',[m.name,m.checksum]);
        await client.query('COMMIT');
        log(`[Prix] Applied ${m.name}`);
      } catch (error) {
        await client.query('ROLLBACK');
        throw error;
      }
    }
  } finally { await client.query('SELECT pg_advisory_unlock(728194, 1)'); }
}
export async function schemaReady(client, migrations) {
  const exists = await client.query("SELECT to_regclass('public.prix_schema_migrations') AS ledger");
  if (!exists.rows[0]?.ledger) return false;
  const applied = new Map((await client.query('SELECT name,checksum FROM prix_schema_migrations')).rows.map(r => [r.name,r.checksum]));
  return migrations.every(m => applied.get(m.name) === m.checksum);
}
