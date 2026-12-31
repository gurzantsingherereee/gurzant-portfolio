// Exact offline view body; static chunks only, verified before rendering.
const expected={"schema":1,"offlineSha256":"91c544ff691fb85467dc83d860c34aad34db1901850b5b93fabfee307710b612","bodySha256":"df4acabdbaef0d6d2ff7b805f6c853bf21edb4051a842301612a857a019b963a","bodyBytes":4181360,"viewerSha256":"ba1767f4b505221581127b65c97bc1f819d6a86735fecdaed648ad4336ca3b06","viewerFile":"viewer-ba1767f4b505.js","compressedSha256":"b504aa666a685a24243de10bf306505620829b01ba9748745dd7f24ffe90d478","compressedBytes":1451931,"chunks":[{"name":"atlas-body-df4acabdbaef-00.bin","bytes":320000},{"name":"atlas-body-df4acabdbaef-01.bin","bytes":320000},{"name":"atlas-body-df4acabdbaef-02.bin","bytes":320000},{"name":"atlas-body-df4acabdbaef-03.bin","bytes":320000},{"name":"atlas-body-df4acabdbaef-04.bin","bytes":171931}]};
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
