import {defineConfig} from 'vite';
import react from '@vitejs/plugin-react';
import {fileURLToPath} from 'node:url';
const path=(p:string)=>fileURLToPath(new URL(p,import.meta.url));
export default defineConfig({
 root:path('.'), publicDir:path('./public'),
 resolve:{alias:{'next/link':path('./src/link.tsx'),'next/navigation':path('./src/navigation.ts'),'@':path('../dashboard')},dedupe:['react','react-dom']},
 plugins:[react(),{name:'prix-no-server-in-browser',enforce:'pre',resolveId(id){
   if(id==='next/server'||id==='next/headers'||id==='server-only'||id.includes('/server/')&&id.startsWith('@/'))throw new Error(`Server-only module cannot be bundled in frontend: ${id}`);
   return null;
 }}],
 css:{postcss:path('../dashboard')},
 build:{outDir:path('./dist'),emptyOutDir:true,sourcemap:false},
 server:{host:'127.0.0.1',port:5173,strictPort:true}
});
