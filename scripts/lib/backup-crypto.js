/* Authenticate the entire backup before returning any plaintext for restore. */
import {createCipheriv,createDecipheriv,randomBytes} from 'node:crypto';
import {createReadStream,createWriteStream} from 'node:fs';
import {open,stat,rm,appendFile} from 'node:fs/promises';
import {pipeline} from 'node:stream/promises';
const MAGIC=Buffer.from('PRIXBK17');
function keyOf(value){if(!/^[a-f0-9]{64}$/i.test(value??''))throw new Error('BACKUP_ENCRYPTION_KEY must be 64 hex characters. Run backup init.');return Buffer.from(value,'hex');}
export async function encryptBackup(input,path,value){
 const key=keyOf(value),iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',key,iv);cipher.setAAD(MAGIC);
 const f=await open(path,'wx',0o600);await f.write(Buffer.concat([MAGIC,iv]));await f.close();
 try{await pipeline(input,cipher,createWriteStream(path,{flags:'a',mode:0o600}));await appendFile(path,cipher.getAuthTag());}
 catch(e){await rm(path,{force:true});throw e;}
}
export async function decryptBackup(source,target,value){
 const key=keyOf(value),size=(await stat(source)).size;if(size<37)throw new Error('Invalid backup file.');
 const f=await open(source,'r');const header=Buffer.alloc(20),tag=Buffer.alloc(16);try{await f.read(header,0,20,0);await f.read(tag,0,16,size-16);}finally{await f.close();}
 if(!header.subarray(0,8).equals(MAGIC))throw new Error('Unsupported backup format.');
 const decipher=createDecipheriv('aes-256-gcm',key,header.subarray(8));decipher.setAAD(MAGIC);decipher.setAuthTag(tag);
 // Exclusive private temp file. Authentication errors remove it before any restore command.
 const out=await open(target,'wx',0o600);await out.close();
 try{await pipeline(createReadStream(source,{start:20,end:size-17}),decipher,createWriteStream(target,{flags:'a',mode:0o600}));}
 catch{await rm(target,{force:true});throw new Error('Backup authentication failed. Nothing was restored.');}
}
