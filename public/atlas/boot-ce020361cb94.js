// Exact offline view body; static chunks only, verified before rendering.
const expected={"schema":1,"offlineSha256":"089b3398bc65c7468e1ad7472a4cf6f19f8c24ef22ccadd67bb7de205a4307c6","bodySha256":"f97259d84213dda6e9f9ccbffd08e6a7c023b02ec61fc7497746278a8d9003f8","bodyBytes":4396688,"viewerSha256":"b4d9e6dcf305d39e7e60fa441e48125cde9f0d5b0346ea1131a6e942d0b8a1f3","viewerFile":"viewer-b4d9e6dcf305.js","compressedSha256":"562afd63781b98b35a547ca54b055d0fb6cefa3cf31a4065dc2a8a90e05f7ac9","compressedBytes":1495678,"chunks":[{"name":"atlas-body-f97259d84213-00.bin","bytes":320000},{"name":"atlas-body-f97259d84213-01.bin","bytes":320000},{"name":"atlas-body-f97259d84213-02.bin","bytes":320000},{"name":"atlas-body-f97259d84213-03.bin","bytes":320000},{"name":"atlas-body-f97259d84213-04.bin","bytes":215678}]};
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
