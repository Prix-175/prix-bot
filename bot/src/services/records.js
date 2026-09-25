/* Record save/update se pehle database lock aur limits check karta hai. */
import { randomUUID } from "node:crypto";
import { userError } from "../utils/discord.js";

// Serialize writes by guild/category. Limits, ownership and votes share a transaction.
export async function withRecords(pool, guild, category, task) {
  const db = await pool.connect();
  try {
    await db.query("BEGIN");
    await db.query("SELECT pg_advisory_xact_lock(hashtext($1))", [guild + ":" + category]);
    const result = await task(db);
    await db.query("COMMIT");
    return result;
  } catch (error) {
    await db.query("ROLLBACK");
    if (error.code === "23505") throw userError("That name already exists. Choose another name.");
    throw error;
  } finally {
    db.release();
  }
}
export async function createRecord(db, {
  guild,
  category,
  owner,
  title = "",
  body = "",
  data = {},
  due = null,
  limit = 1000
}) {
  const count = await db.query("SELECT COUNT(*)::int AS total FROM community_records WHERE guild_id=$1 AND category=$2 AND ($3::text IS NULL OR owner_id=$3)", [guild, category, ["notes", "reminders"].includes(category) ? owner : null]);
  if (count.rows[0].total >= limit) throw userError("Record limit reached. Remove unused entries before adding more.");
  const result = await db.query("INSERT INTO community_records (id,guild_id,category,owner_id,title,body,data,due_at) VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *", [randomUUID(), guild, category, owner, title.slice(0, 200), body.slice(0, 3500), JSON.stringify(data), due]);
  return result.rows[0];
}
// Short references are for people; UUIDs remain the internal keys and still work.
export const recordRef = row => row.short_id != null ? `#${row.short_id}` : row.id;
export async function findRecord(db, guild, category, value, user) {
  const byName = category === "tags";
  const short = /^#?[1-9][0-9]{0,14}$/.test(value ?? "");
  if (!byName && !short && !/^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(value ?? "")) throw userError("Use the short number from the list, for example #1.");
  const result = await db.query(`SELECT * FROM community_records WHERE guild_id=$1 AND category=$2 AND ${byName ? "LOWER(title)=LOWER($3)" : short ? "short_id=$3::bigint" : "id=$3::uuid"} FOR UPDATE`, [guild, category, !byName && short ? String(value).replace(/^#/, "") : value]);
  const row = result.rows[0];
  if (!row || ["notes", "reminders"].includes(category) && row.owner_id !== user) throw userError("Entry not found.");
  return row;
}
export async function updateRecord(db, row, changes) {
  const value = {
    ...row,
    ...changes,
    data: {
      ...row.data,
      ...(changes.data ?? {})
    }
  };
  await db.query("UPDATE community_records SET title=$2,body=$3,state=$4,data=$5,due_at=$6,owner_id=$7,updated_at=NOW() WHERE id=$1", [row.id, value.title, value.body, value.state, JSON.stringify(value.data), value.due_at, value.owner_id]);
  return value;
}

// Column names below come only from this fixed allowlist; the value stays parameterized.
export function referenceLookup(value){
 if(/^#?[1-9][0-9]{0,14}$/.test(value??''))return {column:'short_id',value:String(value).replace(/^#/,'')};
 if(/^[0-9a-f]{8}-[0-9a-f-]{27}$/i.test(value??''))return {column:'id',value};
 throw userError('Use the entry number from the list, for example #1.');
}
