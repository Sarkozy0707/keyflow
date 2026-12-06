import { createServer } from 'node:http';
import { readFile, realpath } from 'node:fs/promises';
import { resolve, dirname, extname, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

const project=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const root=await realpath(process.argv.includes('--dist')?resolve(project,'dist'):project);
const allowed=new Set(['/index.html','/icon.svg','/src/app.js','/src/core.js','/src/data.js','/src/storage.js','/src/learning.js','/src/curriculum.js','/src/course-content.js','/src/extra-content.js','/src/select.js','/src/styles.css']);
const mime={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml'};
const portArg=process.argv.indexOf('--port');
const port=portArg>=0?Number(process.argv[portArg+1]):4173;
if(!Number.isInteger(port)||port<1024||port>65535)throw new Error('Invalid port');
const server=createServer(async(req,res)=>{
  try{
    if(req.method!=='GET'&&req.method!=='HEAD'){res.writeHead(405,{'Allow':'GET, HEAD'});res.end();return;}
    const path=new URL(req.url||'/','http://localhost').pathname;
    const route=path==='/'?'/index.html':decodeURIComponent(path);
    if(!allowed.has(route)){res.writeHead(404);res.end('Not found');return;}
    const file=await realpath(resolve(root,'.'+route));
    if(!file.startsWith(root+sep)){res.writeHead(403);res.end();return;}
    const body=await readFile(file);
    res.writeHead(200,{'Content-Type':mime[extname(file)]||'application/octet-stream','Cache-Control':'no-store','X-Content-Type-Options':'nosniff','Referrer-Policy':'no-referrer'});
    res.end(req.method==='HEAD'?undefined:body);
  }catch{res.writeHead(404);res.end('Not found');}
});
server.listen(port,'127.0.0.1',()=>console.log(`Keyflow ready: http://127.0.0.1:${port}`));
