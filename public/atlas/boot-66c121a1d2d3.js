// Exact offline view body; static chunks only, verified before rendering.
const expected={"schema":1,"offlineSha256":"5bc187753602fd3601f31666c4bc8d1a651190c6c15c84c67e94bdaa34006746","bodySha256":"fc417d2adf011a078c765523a84373fd08ec847af8eac37977a614881fde93c8","bodyBytes":4156757,"viewerSha256":"b06ce85bc6d2772bb36b9add3a57cd83489f7480472a9043534f3b6dd6c941c9","viewerFile":"viewer-b06ce85bc6d2.js","compressedSha256":"e177b499484421fc87bdc113f9bb3116146e65dfa4628055005cc8f29b359365","compressedBytes":1450716,"chunks":[{"name":"atlas-body-fc417d2adf01-00.bin","bytes":320000},{"name":"atlas-body-fc417d2adf01-01.bin","bytes":320000},{"name":"atlas-body-fc417d2adf01-02.bin","bytes":320000},{"name":"atlas-body-fc417d2adf01-03.bin","bytes":320000},{"name":"atlas-body-fc417d2adf01-04.bin","bytes":170716}]};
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
