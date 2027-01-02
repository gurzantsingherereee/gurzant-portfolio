// Exact offline view body; static chunks only, verified before rendering.
const expected={"schema":1,"offlineSha256":"62fdba55d84f8c9b9dc43fb927501b22921aa373b6eb0b255d472c07b13dc8c5","bodySha256":"10a8e2f7060f720c2e6507153526b1b96b2bacd2339186d15a5fcf371c6d50d6","bodyBytes":4406818,"viewerSha256":"8a8a26ea3a57e71db60b2d870c2ce21337024a35e4dff89bd076163db168c1c1","viewerFile":"viewer-8a8a26ea3a57.js","compressedSha256":"702046fd883db171783cda2ff589e74a1b9906287eb0be6660418ddc0da490d5","compressedBytes":1496298,"chunks":[{"name":"atlas-body-10a8e2f7060f-00.bin","bytes":320000},{"name":"atlas-body-10a8e2f7060f-01.bin","bytes":320000},{"name":"atlas-body-10a8e2f7060f-02.bin","bytes":320000},{"name":"atlas-body-10a8e2f7060f-03.bin","bytes":320000},{"name":"atlas-body-10a8e2f7060f-04.bin","bytes":216298}]};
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
