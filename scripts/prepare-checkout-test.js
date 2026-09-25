/* Local fake checkout ka dedicated encryption key banata hai. Existing key rotate nahi hoti. */
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { randomBytes } from 'node:crypto';
const file=fileURLToPath(new URL('../.env',import.meta.url));
if (!existsSync(file)) throw new Error('Copy your working .env beside server.js first.');
let text=readFileSync(file,'utf8');
const found=text.match(/^CHECKOUT_SANDBOX_KEY=(.*)$/m);
if(found && found[1].trim() && !/^[A-Za-z0-9_-]{43}$/.test(found[1].trim())) throw new Error('Existing CHECKOUT_SANDBOX_KEY is invalid. It was not changed.');
if(!found || !found[1].trim()) {
  const line=`CHECKOUT_SANDBOX_KEY=${randomBytes(32).toString('base64url')}`;
  text=found ? text.replace(/^CHECKOUT_SANDBOX_KEY=.*$/m,line) : text.trimEnd()+'\n'+line+'\n';
}
text=/^ENABLE_CHECKOUT_SANDBOX=/m.test(text) ? text.replace(/^ENABLE_CHECKOUT_SANDBOX=.*$/m,'ENABLE_CHECKOUT_SANDBOX=true') : text.trimEnd()+'\nENABLE_CHECKOUT_SANDBOX=true\n';
writeFileSync(file,text,{mode:0o600});
console.log('Local no-money checkout testing enabled. Restart Prix, then open Owner → Checkout tests.');
console.log('No gateway account or payment key is needed. Back up .env; do not regenerate its test ledger key.');
