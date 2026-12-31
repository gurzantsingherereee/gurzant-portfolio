// Exact offline view body; static chunks only, verified before rendering.
const expected={"schema":1,"offlineSha256":"d38522ba3479005484f29cfefb59dc37c9bb2feacfe2ac8f1b83357ab5a4cbb9","bodySha256":"266ff529d033d88de8fa6b84a82f5b26ac2daf3e50d8ee3e7592211876bcb697","bodyBytes":4256067,"viewerSha256":"bd5dcaadb9136c0948f6113400e6808706eda42bf39e7fbafd375c9201871b1e","viewerFile":"viewer-bd5dcaadb913.js","compressedSha256":"aa1c97792989a19f50327f29da27272e366a05ad724be0f94d126bb103fbe510","compressedBytes":1475623,"chunks":[{"name":"atlas-body-266ff529d033-00.bin","bytes":320000},{"name":"atlas-body-266ff529d033-01.bin","bytes":320000},{"name":"atlas-body-266ff529d033-02.bin","bytes":320000},{"name":"atlas-body-266ff529d033-03.bin","bytes":320000},{"name":"atlas-body-266ff529d033-04.bin","bytes":195623}]};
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
