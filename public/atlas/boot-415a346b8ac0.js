// Exact offline view body; static chunks only, verified before rendering.
const expected={"schema":1,"offlineSha256":"cdd0c34a0aee22ae5644c4c41e62aa5604cdc218fd0a960f49a3a0bdbb040ce7","bodySha256":"31d9df4c937b657f79a9009b6f79b5f0aa3c4ff9215b19ce42142b1744a96081","bodyBytes":4196523,"viewerSha256":"297b69b0f3e15298aa245aa2584c25825cd6a1a086008aa52d7fba6d61d39111","viewerFile":"viewer-297b69b0f3e1.js","compressedSha256":"9c6a288fb78e6afe15af589f9241a9d397d248701e804fd3c4cc864aba6d8ca5","compressedBytes":1452602,"chunks":[{"name":"atlas-body-31d9df4c937b-00.bin","bytes":320000},{"name":"atlas-body-31d9df4c937b-01.bin","bytes":320000},{"name":"atlas-body-31d9df4c937b-02.bin","bytes":320000},{"name":"atlas-body-31d9df4c937b-03.bin","bytes":320000},{"name":"atlas-body-31d9df4c937b-04.bin","bytes":172602}]};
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
