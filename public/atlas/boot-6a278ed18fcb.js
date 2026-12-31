// Exact offline view body; static chunks only, verified before rendering.
const expected={"schema":1,"offlineSha256":"2f37d759a3fc5b68974357b254cc88e3d40e8bf9a2480b5e50ad92b3510c3717","bodySha256":"74960b1a481f188c8a4d9bed9157f34848f1628fef8162748f51a864873b0283","bodyBytes":4206620,"viewerSha256":"25b2e28bcfbce34f00ec042ac318790b21685ca37aefef55322dada9f0947d93","viewerFile":"viewer-25b2e28bcfbc.js","compressedSha256":"e54dd4ec0cf1ee8ffab4349773900c0089e89cf17e5c7750b682b0f5518cfba8","compressedBytes":1453245,"chunks":[{"name":"atlas-body-74960b1a481f-00.bin","bytes":320000},{"name":"atlas-body-74960b1a481f-01.bin","bytes":320000},{"name":"atlas-body-74960b1a481f-02.bin","bytes":320000},{"name":"atlas-body-74960b1a481f-03.bin","bytes":320000},{"name":"atlas-body-74960b1a481f-04.bin","bytes":173245}]};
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
