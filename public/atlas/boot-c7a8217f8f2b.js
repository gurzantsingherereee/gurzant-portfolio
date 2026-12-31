// Exact offline view body; static chunks only, verified before rendering.
const expected={"schema":1,"offlineSha256":"6e0df203b9d16144db361894c7039c0a8596bb15110fdd49f5e529ba5613632a","bodySha256":"efe864f0bc0193e39b3b38dc6e5ad4af08b11d8c4cf8516f790993ab0ed125ac","bodyBytes":4210235,"viewerSha256":"8d72a95ac9e0749bc4ddcabd29e1f9ddf9c3750cdc5aa80c1822e54a63bd3403","viewerFile":"viewer-8d72a95ac9e0.js","compressedSha256":"90d5e8d7bd68b62456125aaefc369a733d54bddec33fa74122e386be0f49d142","compressedBytes":1454059,"chunks":[{"name":"atlas-body-efe864f0bc01-00.bin","bytes":320000},{"name":"atlas-body-efe864f0bc01-01.bin","bytes":320000},{"name":"atlas-body-efe864f0bc01-02.bin","bytes":320000},{"name":"atlas-body-efe864f0bc01-03.bin","bytes":320000},{"name":"atlas-body-efe864f0bc01-04.bin","bytes":174059}]};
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
