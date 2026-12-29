import assert from 'node:assert/strict';
import test from 'node:test';
import fs from 'node:fs';
import {gzipSync,gunzipSync} from 'node:zlib';
import {decodeGLB,fetchGLB,MAX_GLB_BYTES} from '../assets/drone/asset-transport.js';
const src=name=>fs.readFileSync(new URL('../assets/drone/'+name,import.meta.url));
const models=['downtown/downtown.glb.bin','infill/east-bank-towers.glb.bin','vehicles/generic-fleet.glb.gz'];
test('actual gzip, already HTTP-decoded GLB, native and bundled JS paths are byte exact',async()=>{
 for(const name of models){const b=src(name),raw=gunzipSync(b);
  for(const Decompression of [null,globalThis.DecompressionStream,class{constructor(){throw Error('simulated decoder unavailable')}}]){
   assert.deepEqual(Buffer.from(await decodeGLB(b,{Decompression})),raw,name);
   // Content-Encoding already decoded by fetch: no second inflate.
   assert.deepEqual(Buffer.from(await decodeGLB(raw,{Decompression})),raw,name);
  }
 }
 assert.deepEqual(gunzipSync(src('vehicles/generic-fleet.glb.gz')),src('vehicles/generic-fleet.glb'),'shipped raw fallback exactly matches gzip');
});
test('bounded isolated decoder rejects truncated/unsupported/bad checksum and header',async()=>{
 const stored=src('infill/east-bank-towers.glb.bin'),bad=Buffer.from(stored);bad[bad.length-8]^=127;
 for(const Decompression of [null,globalThis.DecompressionStream])await assert.rejects(decodeGLB(bad,{Decompression}));
 const oversize=Buffer.from(stored);oversize.writeUInt32LE(MAX_GLB_BYTES+1,oversize.length-4);
 await assert.rejects(decodeGLB(oversize,{Decompression:null}),/bounded size/);
 await assert.rejects(decodeGLB(stored.subarray(0,12),{Decompression:null}));
 await assert.rejects(decodeGLB(new TextEncoder().encode('<html>missing</html>')));
 const raw=gunzipSync(stored);raw.writeUInt32LE(1,8);await assert.rejects(decodeGLB(raw),/GLB header/);
});
test('network or invalid compressed body retries one exact raw asset; successful response fetches once; abort does not retry',async()=>{
 const raw=src('vehicles/generic-fleet.glb'),stored=src('vehicles/generic-fleet.glb.gz');
 for(const failure of ['http','body','throw',null]){
  const calls=[],fetchImpl=async url=>{calls.push(url);
   if(url==='raw')return new Response(raw);
   if(failure==='http')return new Response('missing',{status:404});
   if(failure==='body')return new Response('<html>wrong</html>');
   if(failure==='throw')throw Error('request failed');
   return new Response(stored);
  };
  const got=await fetchGLB(['gz','raw'],{fetchImpl,Decompression:null});assert.deepEqual(Buffer.from(got),raw);
  assert.deepEqual(calls,failure?['gz','raw']:['gz']);
 }
 const abort=new AbortController(),calls=[];await assert.rejects(fetchGLB(['gz','raw'],{signal:abort.signal,fetchImpl:async url=>{calls.push(url);abort.abort();throw Error('stop')}}));
 assert.deepEqual(calls,['gz']);
});
test('new infill candidate lossless static compression shrinks stored bytes significantly',async()=>{
 const raw=src('infill/infill.glb'),zip=gzipSync(raw,{level:6,mtime:0});
 assert(zip.length<raw.length*.6);assert.deepEqual(Buffer.from(await decodeGLB(zip,{Decompression:null})),raw);
 console.log(JSON.stringify({infillRaw:raw.length,infillGzip:zip.length,savingBytes:raw.length-zip.length,ratio:zip.length/raw.length}));
});
