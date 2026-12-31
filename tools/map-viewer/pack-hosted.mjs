// Package the exact offline viewer into a CSP-compatible same-origin route.
// The public site already has strict script-src 'self'; no inline script,
// eval, network API, or outside resource is introduced.
import fs from 'node:fs';
import path from 'node:path';
import {gzipSync} from 'node:zlib';
import {createHash} from 'node:crypto';
const input=process.argv[2],output=process.argv[3]||'public/atlas';
if(!input)throw Error('Usage: node tools/map-viewer/pack-hosted.mjs <tested-offline.html> [public/atlas]');
const html=fs.readFileSync(input,'utf8'),head=html.match(/<head>([\s\S]*?)<\/head>/)?.[1],body=html.match(/<body>([\s\S]*?)<script>/)?.[1],js=html.match(/<script>([\s\S]*)<\/script>/)?.[1];
if(!head||!body||!js)throw Error('Unexpected offline viewer format');
const sha=b=>createHash('sha256').update(b).digest('hex'),bodyBytes=Buffer.from(body),compressed=gzipSync(bodyBytes,{level:9,mtime:0}),bodyHash=sha(bodyBytes),scriptHash=sha(js),geoTag=bodyHash.slice(0,12),jsName='viewer-'+scriptHash.slice(0,12)+'.js',chunkLimit=320000;
fs.mkdirSync(output,{recursive:true});
for(const old of fs.readdirSync(output))if(/^atlas-body-[a-f0-9]+-\d+\.bin$/.test(old)||/^viewer-[a-f0-9]+\.js$/.test(old)||/^boot-[a-f0-9]+\.js$/.test(old))fs.unlinkSync(path.join(output,old));
const chunks=[];
for(let i=0,j=0;i<compressed.length;i+=chunkLimit,j++){
 const name='atlas-body-'+geoTag+'-'+String(j).padStart(2,'0')+'.bin',buffer=compressed.subarray(i,i+chunkLimit);fs.writeFileSync(path.join(output,name),buffer);chunks.push({name,bytes:buffer.length});
}
fs.writeFileSync(path.join(output,jsName),js);
const manifest={schema:1,offlineSha256:sha(html),bodySha256:bodyHash,bodyBytes:bodyBytes.length,viewerSha256:scriptHash,viewerFile:jsName,compressedSha256:sha(compressed),compressedBytes:compressed.length,chunks};
const boot=`// Exact offline view body; static chunks only, verified before rendering.
const expected=${JSON.stringify(manifest)};
async function boot(){
 const status=document.getElementById('atlas-loading');
 try{
  if(typeof DecompressionStream==='undefined')throw Error('This map needs a modern Chrome, Edge, Safari or Firefox browser.');
  const parts=await Promise.all(expected.chunks.map(async c=>{const response=await fetch(new URL(c.name,import.meta.url),{cache:'force-cache'});if(!response.ok)throw Error('Missing map data');const bytes=await response.arrayBuffer();if(bytes.byteLength!==c.bytes)throw Error('Incomplete map data');return bytes}));
  const compressed=new Blob(parts).stream().pipeThrough(new DecompressionStream('gzip'));
  const bytes=await new Response(compressed).arrayBuffer();
  if(bytes.byteLength!==expected.bodyBytes)throw Error('Incomplete map geometry');
  if(globalThis.crypto?.subtle){const digest=await crypto.subtle.digest('SHA-256',bytes),hex=[...new Uint8Array(digest)].map(v=>v.toString(16).padStart(2,'0')).join('');if(hex!==expected.bodySha256)throw Error('Map data versions do not match');}
  const template=document.createElement('template');template.innerHTML=new TextDecoder().decode(bytes);
  document.body.replaceChildren(template.content.cloneNode(true));
  await import(new URL(expected.viewerFile,import.meta.url).href);
 }catch(error){const message='Atlas could not load. '+error.message+' Refresh and try again.';if(status){status.textContent=message;status.setAttribute('role','alert')}else{const p=document.createElement('p');p.textContent=message;document.body.prepend(p)}console.error('Atlas viewer:',error);}
}
await boot();
`;
const bootName='boot-'+sha(boot).slice(0,12)+'.js';fs.writeFileSync(path.join(output,bootName),boot);
fs.writeFileSync(path.join(output,'index.html'),`<!doctype html><html lang="en"><head>${head}</head><body><main style="min-height:100vh;display:grid;place-content:center;text-align:center;padding:32px"><h1>DRONE WORLD</h1><p id="atlas-loading" role="status">Loading the interactive national atlas…</p><noscript>Please enable JavaScript to explore the map.</noscript></main><script type="module" src="./${bootName}"></script></body></html>`);
fs.writeFileSync(path.join(output,'manifest.json'),JSON.stringify({...manifest,bootFile:bootName},null,2)+'\n');
console.log(JSON.stringify({...manifest,bootFile:bootName}));
