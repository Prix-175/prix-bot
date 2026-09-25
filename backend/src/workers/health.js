/* Container health: a recent successful worker cycle, without exposing its payload. */
import pg from 'pg';
const pool=new pg.Pool({connectionString:process.env.DATABASE_URL,max:1,connectionTimeoutMillis:3000,statement_timeout:3000});
try{const r=await pool.query("SELECT 1 FROM service_heartbeats WHERE service='worker' AND checked_at>NOW()-INTERVAL '45 seconds' AND details->>'lastSuccess' IS NOT NULL AND COALESCE((details->>'lastError')::boolean,false)=false");process.exitCode=r.rows.length?0:1;}catch{process.exitCode=1;}finally{await pool.end();}
