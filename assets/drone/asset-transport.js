// Lossless transport only: no model/texture/value, LOD or colour alteration.
// Accept HTTP-decoded GLB (correct Content-Encoding response) or stored gzip.
// Three bundles fflate 0.8.2 (MIT) so no remote decoder URL is needed.
export const MAX_GLB_BYTES=64*1024*1024;
function bytes(value){if(value instanceof ArrayBuffer)return new Uint8Array(value);if(ArrayBuffer.isView(value))return new Uint8Array(value.buffer,value.byteOffset,value.byteLength);throw Error('Invalid GLB byte container');}
function exactBuffer(a){return a.byteOffset===0&&a.byteLength===a.buffer.byteLength?a.buffer:a.buffer.slice(a.byteOffset,a.byteOffset+a.byteLength);}
function checkGLB(a){
 if(a.length<20||a.length>MAX_GLB_BYTES)throw Error('GLB length out of range');
 const d=new DataView(a.buffer,a.byteOffset,a.byteLength);
 if(d.getUint32(0,true)!==0x46546c67||d.getUint32(4,true)!==2||d.getUint32(8,true)!==a.length||d.getUint32(16,true)!==0x4e4f534a||d.getUint32(12,true)>a.length-20)throw Error('Invalid GLB header');
 return exactBuffer(a);
}
function trailer(a){
 if(a.length<18||a[2]!==8||a[3]&0xe0)throw Error('Invalid gzip header');
 const d=new DataView(a.buffer,a.byteOffset+a.length-8,8),size=d.getUint32(4,true),crc=d.getUint32(0,true);
 if(size<20||size>MAX_GLB_BYTES)throw Error('Gzip expanded GLB exceeds bounded size');
 return{size,crc};
}
const crcTable=new Uint32Array(256);
for(let n=0;n<256;n++){let c=n;for(let i=0;i<8;i++)c=c&1?0xedb88320^(c>>>1):c>>>1;crcTable[n]=c>>>0;}
function crc32(a){let c=0xffffffff;for(let i=0;i<a.length;i++)c=crcTable[(c^a[i])&255]^(c>>>8);return (c^0xffffffff)>>>0;}
async function nativeGzip(a,size,DS){
 const result=new Uint8Array(size),r=new Blob([a]).stream().pipeThrough(new DS('gzip')).getReader();
 let at=0;
 try{
  for(;;){const {done,value}=await r.read();if(done)break;
   if(!value||at+value.length>size){await r.cancel();throw Error('Gzip exceeded declared GLB size');}
   result.set(value,at);at+=value.length;
  }
 }finally{r.releaseLock();}
 if(at!==size)throw Error('Truncated decompressed GLB');
 return result;
}
export async function decodeGLB(value,{Decompression=globalThis.DecompressionStream}={}){
 const a=bytes(value);if(a.length>MAX_GLB_BYTES)throw Error('GLB transfer exceeds bounded size');
 if(a[0]!==0x1f||a[1]!==0x8b)return checkGLB(a);
 const {size,crc}=trailer(a);
 // Native decode validates gzip CRC/trailer. If the native implementation is
 // absent or rejects the stream, use the original bundled MIT JS decoder,
 // bounded by the declared size and with independent checksum verification.
 if(typeof Decompression==='function')try{return checkGLB(await nativeGzip(a,size,Decompression));}catch{/* bounded local fallback below */}
 const {gunzipSync}=await import('three/addons/libs/fflate.module.js');
 const result=gunzipSync(a,{out:new Uint8Array(size)});
 if(result.length!==size||crc32(result)!==crc)throw Error('Gzip GLB checksum mismatch');
 return checkGLB(result);
}
// Candidate order is chosen by the caller; an absent or broken compressed
// representation may retry the same exact raw asset. No duplicate fetch on
// success and no new network destination. A cancel stops retries.
export async function fetchGLB(urls,{fetchImpl=globalThis.fetch,signal,Decompression=globalThis.DecompressionStream}={}){
 let error;
 for(const url of new Set([].concat(urls).filter(Boolean))){
  if(signal?.aborted)throw signal.reason||Error('Asset load cancelled');
  try{const r=await fetchImpl(url,{signal});if(!r.ok)throw Error('GLB request failed '+r.status);
   const h=r.headers?.get?.('content-length'),len=h==null?0:Number(h);
   if(len>MAX_GLB_BYTES)throw Error('GLB response exceeds bounded size');
   return await decodeGLB(await r.arrayBuffer(),{Decompression});
  }catch(e){if(signal?.aborted)throw signal.reason||e;error=e;}
 }
 throw error||Error('No GLB transport available');
}
