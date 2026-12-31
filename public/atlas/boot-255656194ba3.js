// Exact offline view body; static chunks only, verified before rendering.
const expected={"schema":1,"offlineSha256":"89179d02751a2a67b6ef0d9a59b88a539d1cc4617a77ff08f22a61b1e96f4e59","bodySha256":"fac130334207ca75059f1ba597d9238eab5d8430193f69ed754e41320d97146b","bodyBytes":4170430,"viewerSha256":"169c8f0655ca81ca276bda0c2848d8f925cda42097fc3736c9fe655d22aaf996","viewerFile":"viewer-169c8f0655ca.js","compressedSha256":"15ed2d15e8e7c7bcf01d57560e1bdef695d78521dc0634bdbe1b86b7a282b139","compressedBytes":1451442,"chunks":[{"name":"atlas-body-fac130334207-00.bin","bytes":320000},{"name":"atlas-body-fac130334207-01.bin","bytes":320000},{"name":"atlas-body-fac130334207-02.bin","bytes":320000},{"name":"atlas-body-fac130334207-03.bin","bytes":320000},{"name":"atlas-body-fac130334207-04.bin","bytes":171442}]};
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
