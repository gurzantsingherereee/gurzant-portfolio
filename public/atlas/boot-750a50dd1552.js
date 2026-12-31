// Exact offline view body; static chunks only, verified before rendering.
const expected={"schema":1,"offlineSha256":"875461a4ce0fc6b6e774d38c52cb0497454a88e10ab91a141e657ed66f4dfbc0","bodySha256":"561761066e34bfb6d202234f298dcc91ec9bafa7ea4e2b5032fa418618b2bc8c","bodyBytes":4170479,"viewerSha256":"bb4516c4fe02edfef36091415dc78d167f84e1b5533092bc2f82cfeff3bf2685","viewerFile":"viewer-bb4516c4fe02.js","compressedSha256":"17e90ab5e1b64a2db109a00a097d35195bd7d2d6db0e4f844724ea210d4c3cfa","compressedBytes":1451471,"chunks":[{"name":"atlas-body-561761066e34-00.bin","bytes":320000},{"name":"atlas-body-561761066e34-01.bin","bytes":320000},{"name":"atlas-body-561761066e34-02.bin","bytes":320000},{"name":"atlas-body-561761066e34-03.bin","bytes":320000},{"name":"atlas-body-561761066e34-04.bin","bytes":171471}]};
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
