import { mkdir, copyFile, lstat, writeFile, readFile, readdir } from 'node:fs/promises';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createHash } from 'node:crypto';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
export const files = ['index.html','icon.svg','src/app.js','src/core.js','src/data.js','src/storage.js','src/learning.js','src/curriculum.js','src/course-content.js','src/extra-content.js','src/select.js','src/styles.css'];
// No recursive deletion, globs, installs, shell commands or network requests.
async function assertNoLinks(path) {
  let current = path;
  while (true) {
    try { if ((await lstat(current)).isSymbolicLink()) throw new Error(`Linked path refused: ${current}`); }
    catch (e) { if (e.code !== 'ENOENT') throw e; }
    const parent=dirname(current); if(parent===current)break;current=parent;
  }
}
async function checkOutput(directory, prefix = '') {
  try {
    await assertNoLinks(directory);
    for (const entry of await readdir(directory, {withFileTypes: true})) {
      const rel = prefix + entry.name;
      if (entry.isSymbolicLink()) throw new Error(`Linked build entry refused: ${rel}`);
      if (entry.isDirectory()) {
        if (!files.some(f => f.startsWith(rel + '/'))) throw new Error(`Unexpected build directory: ${rel}`);
        await checkOutput(resolve(directory,entry.name),rel + '/');
      } else if (!entry.isFile() || !files.includes(rel)) throw new Error(`Unexpected build file: ${rel}. Inspect and remove it manually before building.`);
    }
  } catch(e) { if(e.code !== 'ENOENT')throw e; }
}
await checkOutput(resolve(root,'dist'));
const records=[];
for (const file of files) {
  const source=resolve(root,file), destination=resolve(root,'dist',file);
  await assertNoLinks(source);await assertNoLinks(destination);
  await mkdir(dirname(destination),{recursive:true});
  await copyFile(source,destination);
  const data=await readFile(destination);
  records.push({file,bytes:data.length,sha256:createHash('sha256').update(data).digest('hex')});
}
await mkdir(resolve(root,'local-audits'),{recursive:true});
await writeFile(resolve(root,'local-audits/build.json'),JSON.stringify({builtAt:new Date().toISOString(),files:records},null,2));
console.log(`Built ${records.length} public files to dist (${records.reduce((n,r)=>n+r.bytes,0)} bytes). No runtime dependencies.`);
