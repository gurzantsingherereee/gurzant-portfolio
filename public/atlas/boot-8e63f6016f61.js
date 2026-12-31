// Exact offline view body; static chunks only, verified before rendering.
const expected={"schema":1,"offlineSha256":"239e46d46cda7eb2c611da14e97c35e52d1fc83fcc2bebd86cf120f0e3d64e4e","bodySha256":"561761066e34bfb6d202234f298dcc91ec9bafa7ea4e2b5032fa418618b2bc8c","bodyBytes":4170479,"viewerSha256":"d20052f794b2a472223d05aee5ed711eb6d47143f14f0bbd2285b83d7ccd8c46","viewerFile":"viewer-d20052f794b2.js","compressedSha256":"17e90ab5e1b64a2db109a00a097d35195bd7d2d6db0e4f844724ea210d4c3cfa","compressedBytes":1451471,"chunks":[{"name":"atlas-body-561761066e34-00.bin","bytes":320000},{"name":"atlas-body-561761066e34-01.bin","bytes":320000},{"name":"atlas-body-561761066e34-02.bin","bytes":320000},{"name":"atlas-body-561761066e34-03.bin","bytes":320000},{"name":"atlas-body-561761066e34-04.bin","bytes":171471}]};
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
