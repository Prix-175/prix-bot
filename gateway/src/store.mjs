import {createHash,randomBytes} from 'node:crypto';
export const digest=value=>createHash('sha256').update(value).digest('base64url');
export const newSecret=()=>randomBytes(32).toString('base64url');
export function sessionStore(pool){return {
 async handoff({challenge,cookies,next,expires}){
  const code=newSecret();await pool.query('INSERT INTO prix_login_handoffs(code_hash,challenge,cookies,next_path,session_expires_at,expires_at) VALUES($1,$2,$3,$4,$5,NOW()+INTERVAL \'60 seconds\')',[digest(code),challenge,JSON.stringify(cookies),next,new Date(expires)]);return code;
 },
 async exchange(code,verifier){
  if(!/^[\w-]{43}$/.test(code??'')||! /^[\w-]{43,128}$/.test(verifier??''))return null;
  const db=await pool.connect();try{
   await db.query('BEGIN');
   const {rows}=await db.query('DELETE FROM prix_login_handoffs WHERE code_hash=$1 AND challenge=$2 AND expires_at>NOW() AND session_expires_at>NOW() RETURNING cookies,next_path,session_expires_at',[digest(code),digest(verifier)]);
   if(!rows.length){await db.query('ROLLBACK');return null;}
   const session=newSecret(),data=rows[0];
   await db.query('INSERT INTO prix_web_sessions(token_hash,cookies,expires_at) VALUES($1,$2,$3)',[digest(session),JSON.stringify(data.cookies),data.session_expires_at]);
   await db.query('COMMIT');return {session,next:data.next_path};
  }catch(error){await db.query('ROLLBACK');throw error;}finally{db.release();}
 },
 async get(token){if(!/^[\w-]{43}$/.test(token??''))return null;return (await pool.query('SELECT cookies FROM prix_web_sessions WHERE token_hash=$1 AND expires_at>NOW()',[digest(token)])).rows[0]?.cookies??null;},
 async patch(token,patch){if(Object.keys(patch).length)await pool.query('UPDATE prix_web_sessions SET cookies=cookies || $2::jsonb WHERE token_hash=$1 AND expires_at>NOW()',[digest(token),JSON.stringify(patch)]);},
 async revoke(token){await pool.query('DELETE FROM prix_web_sessions WHERE token_hash=$1',[digest(token)]);},
 async clean(){await pool.query('DELETE FROM prix_web_sessions WHERE expires_at<=NOW()');await pool.query('DELETE FROM prix_login_handoffs WHERE expires_at<=NOW()');}
};}
