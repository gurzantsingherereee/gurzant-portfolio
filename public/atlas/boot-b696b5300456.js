// Exact offline view body; static chunks only, verified before rendering.
const expected={"schema":1,"offlineSha256":"cfd29d9e4aba3e7aee50614c04b146a912207ab0e186700b5fbc5fbd8ce122e4","bodySha256":"fce145df29bd6609c2a08f9abd4dd269082f95dd9431ef45cdaa0c0f49555260","bodyBytes":4335908,"viewerSha256":"e5594f535aef06670907a487cf60503c5f72e7f9351ea54b0e6d97314e97428a","viewerFile":"viewer-e5594f535aef.js","compressedSha256":"ca23de76bbb531c3807abb38f699f89c76de8f73cc13e85f1b76e9975c427301","compressedBytes":1491178,"chunks":[{"name":"atlas-body-fce145df29bd-00.bin","bytes":320000},{"name":"atlas-body-fce145df29bd-01.bin","bytes":320000},{"name":"atlas-body-fce145df29bd-02.bin","bytes":320000},{"name":"atlas-body-fce145df29bd-03.bin","bytes":320000},{"name":"atlas-body-fce145df29bd-04.bin","bytes":211178}]};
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
