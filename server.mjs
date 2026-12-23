import {createServer} from 'node:http';
import {readFile,stat} from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
const root=path.join(path.dirname(fileURLToPath(import.meta.url)),'dist');
const types={'.html':'text/html; charset=utf-8','.css':'text/css; charset=utf-8','.svg':'image/svg+xml','.png':'image/png','.jpg':'image/jpeg','.mp4':'video/mp4','.woff2':'font/woff2','.ttf':'font/ttf','.txt':'text/plain; charset=utf-8'};
createServer(async(req,res)=>{
 try{
  const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
  let file=path.resolve(root,'.'+pathname);
  if(file!==root&&!file.startsWith(root+path.sep)){res.writeHead(403);return res.end('Forbidden');}
  const s=await stat(file);
  if(s.isDirectory()){
   if(!pathname.endsWith('/')){res.writeHead(302,{Location:pathname+'/'});return res.end();}
   file=path.join(file,'index.html');
  }
  const data=await readFile(file);
  // Safari plays a video only if the server can send parts of it.
  const range=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range||''),start=range?Number(range[1]):0,end=Math.min(range?.[2]?Number(range[2]):Infinity,data.length-1);
  if(range&&start>end){res.writeHead(416,{'Content-Range':`bytes */${data.length}`});return res.end();}
  res.writeHead(range?206:200,{'Accept-Ranges':'bytes','Content-Length':end-start+1,...(range&&{'Content-Range':`bytes ${start}-${end}/${data.length}`}),'Content-Type':types[path.extname(file)]||'application/octet-stream','X-Content-Type-Options':'nosniff','Referrer-Policy':'strict-origin-when-cross-origin','Content-Security-Policy':"default-src 'self'; img-src 'self'; style-src 'self'; font-src 'self'; base-uri 'self'; frame-ancestors 'none'; form-action 'none'",'Cache-Control':'no-store'});res.end(data.subarray(start,end+1));
 }catch{res.writeHead(404,{'Content-Type':'text/html; charset=utf-8'});res.end('<h1>Page not found</h1><a href="/en/">Back to Knistertap</a>');}
}).listen(Number(process.env.PORT||5188),'127.0.0.1',()=>console.log(`Knistertap preview: http://127.0.0.1:${process.env.PORT||5188}`));
