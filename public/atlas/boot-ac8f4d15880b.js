// Exact offline view body; static chunks only, verified before rendering.
const expected={"schema":1,"offlineSha256":"2937a05d2c29fbc45fe6ddf312bb3c92486296de61109f2444d9a20ff85a13c7","bodySha256":"b6d4aa33506c3b34185db534f80441f309de9ff602fdc5ce764073b334aeb8b0","bodyBytes":4236347,"viewerSha256":"2ca1d8175ab0458e3c58a9ac8ae9c5244e4b1b03f4270e78740eec8ba9cc2436","viewerFile":"viewer-2ca1d8175ab0.js","compressedSha256":"4b666a14c4486a83d91a0b38f01b21a866d8aa0986251807ee1088455963d365","compressedBytes":1467483,"chunks":[{"name":"atlas-body-b6d4aa33506c-00.bin","bytes":320000},{"name":"atlas-body-b6d4aa33506c-01.bin","bytes":320000},{"name":"atlas-body-b6d4aa33506c-02.bin","bytes":320000},{"name":"atlas-body-b6d4aa33506c-03.bin","bytes":320000},{"name":"atlas-body-b6d4aa33506c-04.bin","bytes":187483}]};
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
