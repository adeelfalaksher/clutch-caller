import {readFile,writeFile,readdir} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {build} from 'vite';
execFileSync(process.execPath,['--test','tests/core.test.mjs','tests/combat.test.mjs','tests/booth-engine.test.mjs','tests/booth-analytics.test.mjs'],{stdio:'inherit'});
await build();
async function list(dir){const entries=await readdir(dir,{withFileTypes:true});let out=[];for(const e of entries){const p=dir+'/'+e.name;if(e.isDirectory())out.push(...await list(p));else out.push(p.replace(/^dist\//,''));}return out.sort();}
const paths=await list('dist');
const hash=createHash('sha256');
for(const p of paths)hash.update(await readFile('dist/'+p));
const version=hash.digest('hex').slice(0,14);
const sw=(await readFile('sw.js','utf8')).replace('__CACHE_VERSION__',version).replace('/*__PRECACHE__*/[]',JSON.stringify(['./',...paths.map(p=>'./'+p)]));
await writeFile('dist/sw.js',sw);
console.log('Vite production build and service-worker cache '+version+' ready. Zip dist contents for itch.io.');
