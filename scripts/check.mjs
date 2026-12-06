import { readFile, readdir } from 'node:fs/promises';
import { spawnSync } from 'node:child_process';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
let count=0;
for(const directory of ['src','scripts','tests']){
  for(const name of await readdir(resolve(root,directory))){
    if(!/\.(m?js)$/.test(name))continue;
    const result=spawnSync(process.execPath,['--check',resolve(root,directory,name)],{encoding:'utf8'});
    if(result.status!==0)throw new Error(result.stderr);
    const text=await readFile(resolve(root,directory,name),'utf8');
    if(/[\u202a-\u202e\u2066-\u2069]/u.test(text))throw new Error(`Bidi control in ${name}`);
    count++;
  }
}
const html=await readFile(resolve(root,'index.html'),'utf8');
if(/(?:src|href)=["']https?:/i.test(html))throw new Error('Unexpected remote asset');
const css=await readFile(resolve(root,'src/styles.css'),'utf8');
if(/@import\s/.test(css))throw new Error('Unexpected CSS import');
console.log(`PASS: ${count} JavaScript files parse; no bidi controls or external page assets. This is a focused syntax/hygiene check, not a full ESLint analysis.`);
