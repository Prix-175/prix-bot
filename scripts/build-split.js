// Build the static website and the API-only route bundle separately.
import {build} from 'vite';
import {build as bundle} from 'esbuild';
import {readdir,writeFile,mkdir} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
const root=fileURLToPath(new URL('../',import.meta.url));
async function walk(dir){const out=[];for(const e of await readdir(dir,{withFileTypes:true})){const p=dir+'/'+e.name;if(e.isDirectory())out.push(...await walk(p));else if(e.name==='route.ts')out.push(p);}return out;}
await mkdir(root+'gateway/dist',{recursive:true});
const files=await walk(root+'dashboard/app/api');
const imports=[],routes=[];
for(const [i,file] of files.entries()){
 const path=file.slice((root+'dashboard/app').length).replace(/\/route\.ts$/,'');
 imports.push(`import * as r${i} from ${JSON.stringify(file)};`);
 routes.push(`{path:${JSON.stringify(path)},handlers:r${i}}`);
}
const source=imports.join('\n')+'\nexport const routes=['+routes.join(',')+'];\n'+
 `export {seal,unseal,STATE_COOKIE,SESSION_COOKIE,sessionCookieOptions} from ${JSON.stringify(root+'dashboard/server/discord-auth.ts')};\nexport {NextRequest} from 'next/server';\n`;
await bundle({stdin:{contents:source,resolveDir:root,sourcefile:'prix-routes.ts',loader:'ts'},outfile:root+'gateway/dist/routes.mjs',bundle:true,platform:'node',format:'esm',packages:'external',alias:{'@':root+'dashboard','next/server':'next/server.js'},tsconfig:root+'dashboard/tsconfig.json',logLevel:'warning'});
if(process.argv[2]!=='api-only')await build({configFile:root+'frontend/vite.config.ts'});
console.log('[Prix] Split build ready: frontend/dist and gateway/dist.');
