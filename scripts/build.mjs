import {mkdir,cp,rm,stat} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
execFileSync(process.execPath,['--test','tests/core.test.mjs'],{stdio:'inherit'});
await rm('dist',{recursive:true,force:true});await mkdir('dist',{recursive:true});
for(const file of ['index.html','style.css','src','sw.js'])await cp(file,'dist/'+file,{recursive:true});
console.log('Static build ready in dist/. Zip its contents for itch.io.');
