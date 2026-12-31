// Native browser diagnostics from actual source terrain geometry and shaders.
// Run with an available Chromium executable: CHROMIUM_PATH=/tmp/chromium node tests/high-aerial-native-browser-proof.mjs /tmp/air-high-native
import assert from 'node:assert/strict';import fs from 'node:fs/promises';import {existsSync} from 'node:fs';import {resolve,basename} from 'node:path';import {createServer as http} from 'node:http';import {execFile,spawnSync} from 'node:child_process';import {promisify} from 'node:util';import {createServer as vite} from 'vite';
const run=promisify(execFile),dir=resolve(process.argv[2]||'/tmp/air-high-native'),exe=process.env.CHROMIUM_PATH||'/tmp/chromium';assert(existsSync(exe),'provide authorized Chromium executable');await fs.mkdir(dir,{recursive:true});
const save=async (name,data)=>fs.writeFile(resolve(dir,name),data);
async function chrome(url,label){
 const args=['--headless','--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-setuid-sandbox','--disable-background-networking','--disable-default-apps','--no-first-run','--dump-dom','--virtual-time-budget=45000','--user-data-dir='+resolve(dir,'chrome-'+label),url];
 const {stdout,stderr}=await run(exe,args,{timeout:120000,maxBuffer:80*1024*1024});
 await save(label+'.stderr.log',stderr);const m=stdout.match(/<pre id="result">([\s\S]*?)<\/pre>/);assert(m,label+' result DOM missing');
 const decoded=m[1].replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&amp;/g,'&').replace(/&quot;/g,'"').replace(/&#39;/g,"'");
 const report=JSON.parse(decoded);const imgs=report.images||report.pictures||{};for(const [key,url] of Object.entries(imgs)){assert(url.startsWith('data:image/png;base64,'));await save(label+'-'+key+'.png',Buffer.from(url.split(',')[1],'base64'))}delete report.images;delete report.pictures;await save(label+'.json',JSON.stringify(report,null,2));assert(!report.error,label+' '+report.error);assert(stdout.includes('<title>PASS</title>'),label+' title');console.log(JSON.stringify({label,...report}));return report;
}
if(!process.argv.includes('--materials-only')){
 const g=spawnSync(process.execPath,['tests/coastal-depth-ab-fixture.mjs',dir],{stdio:'inherit',timeout:120000});assert.equal(g.status,0,'actual source geometry fixture');
 await fs.copyFile('tests/high-aerial-native-owner.html',resolve(dir,'index.html'));
 const server=http(async(req,res)=>{try{const path=basename(new URL(req.url,'http://localhost').pathname)||'index.html';const bytes=await fs.readFile(resolve(dir,path));res.setHeader('content-type',path.endsWith('.html')?'text/html':path.endsWith('.json')?'application/json':'application/octet-stream');res.end(bytes)}catch(e){res.statusCode=404;res.end(String(e))}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));try{await chrome('http://127.0.0.1:'+server.address().port+'/index.html','owner')}finally{await new Promise(r=>server.close(r))}
}
if(!process.argv.includes('--owner-only')){
 const server=await vite({configFile:false,logLevel:'error',server:{host:'127.0.0.1',port:0,strictPort:false},appType:'custom'});await server.listen();try{const addr=server.httpServer.address();await chrome('http://127.0.0.1:'+addr.port+'/tests/high-aerial-native-materials.html','materials')}finally{await server.close()}
}

