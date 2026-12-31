// Native browser diagnostics from actual source terrain geometry and shaders.
// Run with an available Chromium executable: CHROMIUM_PATH=/tmp/chromium node tests/high-aerial-native-browser-proof.mjs /tmp/air-high-native
import assert from 'node:assert/strict';import fs from 'node:fs/promises';import {existsSync} from 'node:fs';import {resolve,basename} from 'node:path';import {createServer as http} from 'node:http';import {spawn,spawnSync} from 'node:child_process';import {createServer as vite} from 'vite';
const dir=resolve(process.argv[2]||'/tmp/air-high-native'),exe=process.env.CHROMIUM_PATH||'/tmp/chromium';assert(existsSync(exe),'provide authorized Chromium executable');await fs.mkdir(dir,{recursive:true});
const save=async (name,data)=>fs.writeFile(resolve(dir,name),data);
async function chrome(url,label){
 const args=['--headless','--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--disable-setuid-sandbox','--disable-background-networking','--disable-default-apps','--no-first-run','--remote-debugging-port=0','--user-data-dir='+resolve(dir,'chrome-'+label+'-'+Date.now()),url];
 const p=spawn(exe,args,{stdio:['ignore','ignore','pipe']});let stderr='',port=null,failure=null;p.stderr.on('data',b=>{stderr+=b.toString();const m=stderr.match(/DevTools listening on ws:\/\/127\.0\.0\.1:(\d+)\//);if(m)port=Number(m[1]);});p.on('error',e=>failure=e);const wait=ms=>new Promise(r=>setTimeout(r,ms));let ws;
 try{const deadline=Date.now()+80000;while(!port&&Date.now()<deadline&&!failure)await wait(100);assert(port,String(failure||'CDP discovery timeout'));
 let page;while(!page&&Date.now()<deadline){try{page=(await fetch('http://127.0.0.1:'+port+'/json/list').then(r=>r.json())).find(t=>t.type==='page'&&t.webSocketDebuggerUrl)}catch{}if(!page)await wait(100)}assert(page,'CDP page absent');
 ws=new WebSocket(page.webSocketDebuggerUrl);await new Promise((r,j)=>{ws.addEventListener('open',r,{once:true});ws.addEventListener('error',j,{once:true})});
 let id=0;const pending=new Map();ws.addEventListener('message',e=>{const m=JSON.parse(e.data);if(m.id&&pending.has(m.id)){const {resolve,reject}=pending.get(m.id);pending.delete(m.id);m.error?reject(Error(JSON.stringify(m.error))):resolve(m.result)}});
 const call=(method,params={})=>new Promise((resolve,reject)=>{const n=++id;pending.set(n,{resolve,reject});ws.send(JSON.stringify({id:n,method,params}))});
 let result;while(Date.now()<deadline){const x=await call('Runtime.evaluate',{expression:"({title:document.title,text:document.querySelector('#result')?.textContent})",returnByValue:true});const y=x.result?.value;if(y?.title==='PASS'||y?.title==='FAIL'){result=y;break}await wait(250)}assert(result,'native page did not report PASS or FAIL');
 const report=JSON.parse(result.text);const imgs=report.images||report.pictures||{};for(const [key,url] of Object.entries(imgs)){assert(url.startsWith('data:image/png;base64,'));await save(label+'-'+key+'.png',Buffer.from(url.split(',')[1],'base64'))}delete report.images;delete report.pictures;await save(label+'.json',JSON.stringify(report,null,2));assert(!report.error,label+' '+report.error);assert.equal(result.title,'PASS',label+' title');console.log(JSON.stringify({label,...report}));return report;
 }finally{ws?.close();p.kill('SIGTERM');await save(label+'.stderr.log',stderr)}
}
if(!process.argv.includes('--materials-only')){
 if(!process.argv.includes('--reuse-geometry')){const g=spawnSync(process.execPath,['tests/coastal-depth-ab-fixture.mjs',dir],{stdio:'inherit',timeout:120000});assert.equal(g.status,0,'actual source geometry fixture');}else assert(existsSync(resolve(dir,'fixture.json')),'existing exact geometry fixture');
 await fs.copyFile('tests/high-aerial-native-owner.html',resolve(dir,'index.html'));
 const server=http(async(req,res)=>{try{const path=basename(new URL(req.url,'http://localhost').pathname)||'index.html';const bytes=await fs.readFile(resolve(dir,path));res.setHeader('content-type',path.endsWith('.html')?'text/html':path.endsWith('.json')?'application/json':'application/octet-stream');res.end(bytes)}catch(e){res.statusCode=404;res.end(String(e))}});
 await new Promise(r=>server.listen(0,'127.0.0.1',r));try{await chrome('http://127.0.0.1:'+server.address().port+'/index.html','owner')}finally{await new Promise(r=>server.close(r))}
}
if(process.argv.includes('--materials-only')||process.argv.includes('--with-materials')){
 const server=await vite({configFile:false,logLevel:'error',server:{host:'127.0.0.1',port:0,strictPort:false},appType:'custom'});await server.listen();try{const addr=server.httpServer.address();await chrome('http://127.0.0.1:'+addr.port+'/tests/high-aerial-native-materials.html','materials')}finally{await server.close()}
}

