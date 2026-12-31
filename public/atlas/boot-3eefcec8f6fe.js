// Exact offline view body; static chunks only, verified before rendering.
const expected={"schema":1,"offlineSha256":"34e9121294b5fdd644d4786cc9c1c9672a62932859cd6660a3567050522246c9","bodySha256":"d37ddd63fb4d99b70388943048262272e86639e14017c67479e7e28ed29623a6","bodyBytes":4325778,"viewerSha256":"2f59551ca51bbf72829226c0d626f57b07b08c6a045c45ca8db999cc306afeaf","viewerFile":"viewer-2f59551ca51b.js","compressedSha256":"f7ed23d4a7bd9650f7436908342bef92a6701626f6a2006bee3d6318473fa454","compressedBytes":1482793,"chunks":[{"name":"atlas-body-d37ddd63fb4d-00.bin","bytes":320000},{"name":"atlas-body-d37ddd63fb4d-01.bin","bytes":320000},{"name":"atlas-body-d37ddd63fb4d-02.bin","bytes":320000},{"name":"atlas-body-d37ddd63fb4d-03.bin","bytes":320000},{"name":"atlas-body-d37ddd63fb4d-04.bin","bytes":202793}]};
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
