// CPU proof of the real shared AIR scene, not a WebGL hardware benchmark.
// Fingerprint actual terrain and its dependent scene colliders, plus sample physical floors.
// Optional --expect=<sha256> checks against an earlier source on the same runtime.
import fs from 'node:fs';
import {gunzipSync} from 'node:zlib';
import assert from 'node:assert/strict';
import {createServer} from 'vite';
import * as T from 'three';
import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';
installGLTFTestTransport();
function canvas(){const ctx={createRadialGradient:()=>({addColorStop(){}}),createLinearGradient:()=>({addColorStop(){}}),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),measureText:s=>({width:s.length*8})};return{width:512,height:512,getContext:()=>new Proxy(ctx,{get:(o,k)=>k in o?o[k]:()=>{}})}}
globalThis.document={createElement(tag){return tag==='canvas'?canvas():{play:async()=>{},pause(){},removeAttribute(){},load(){},addEventListener(){},removeEventListener(){}}},createElementNS(){return{addEventListener(){},removeEventListener(){},set src(v){this._src=v},get src(){return this._src}}}};
const laneCache=JSON.parse(gunzipSync(fs.readFileSync(new URL('../assets/drone/planning/organic-lane-cache-data.json.gz',import.meta.url))));
const server=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'});
try{
 const [{buildScene},{projects},{LAUNCH}]=await Promise.all(['scene','projects','flight'].map(n=>server.ssrLoadModule('/assets/drone/'+n+'.js')));
 const textures=new Map(projects.filter(p=>p.image).map(p=>[p.id,new T.Texture({width:512,height:512})]));
 const t=performance.now(),model=buildScene(null,textures,new T.Texture(),true,{deferHDR:true,laneCache});console.log('core build ms',performance.now()-t);

 const {createHash}=await import('node:crypto');const h=createHash('sha256');
 model.restoreRenderStreams();
 let vertices=0,indices=0,meshes=0;
 model.organicTerrain.root.traverse(o=>{if(!o.isMesh)return;meshes++; const g=o.geometry;h.update(o.name);for(const k of Object.keys(g.attributes).sort()){const v=g.attributes[k].array;h.update(k);h.update(Buffer.from(v.buffer,v.byteOffset,v.byteLength));}if(g.index){const v=g.index.array;h.update(Buffer.from(v.buffer,v.byteOffset,v.byteLength));indices+=v.length;}if(o.isInstancedMesh){const v=o.instanceMatrix.array;h.update(Buffer.from(v.buffer,v.byteOffset,v.byteLength));}vertices+=g.attributes.position.count});
 h.update(JSON.stringify(model.organicTerrain.stats));h.update(JSON.stringify(model.colliders));h.update(JSON.stringify(model.transport.colliders));h.update(JSON.stringify(model.transport.stats));h.update(JSON.stringify(model.forestTrees));
 // Exact IEEE-754 heights and signed distances including the road/shore edge,
 // the actual mountain grade, and the existing railway underpass.
 const profile=model.terrainProfile,vals=new Float64Array(4);let samples=0;let seed=0x481241df;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2**32);
 const start=performance.now();
 for(let i=0;i<20000;i++){
  const region=i%4,x=region===0?-165+rnd()*55:region===1?125+rnd()*130:region===2?-235+rnd()*270:-350+rnd()*800,z=region===0?-100+rnd()*65:region===1?-330+rnd()*580:region===2?-580+rnd()*340:-700+rnd()*1020;
  vals.set([profile.heightAt(x,z),profile.lakeSigned(x,z),profile.riverSigned(x,z),profile.seaSigned(x,z)]);h.update(Buffer.from(vals.buffer));h.update(JSON.stringify([profile.waterAt(x,z),profile.waterAt(x,z,.34),profile.groundMaterialAt(x,z),profile.roadAt(x,z),profile.surfaceAt(x,z)]));samples++;
 }
 const ms=performance.now()-start,digest=h.digest('hex'),expected=process.argv.find(a=>a.startsWith('--expect='))?.slice(9);if(expected)assert.equal(digest,expected);
 console.log(JSON.stringify({digest,vertices,indices,meshes,colliders:model.colliders.length,transport:model.transport.colliders.length,samples,sampleMs:ms,terrainStats:model.organicTerrain.stats}));
 model.dispose();
}finally{await server.close()}
