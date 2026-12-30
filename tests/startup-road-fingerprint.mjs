// CPU proof of the real shared AIR scene, not a WebGL hardware benchmark.
// Profile and fingerprint actual core road geometry, colliders and placement stats.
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
 const {createHash}=await import('node:crypto');const h=createHash('sha256'),stats=model.transport.stats;
 model.transport.restoreRenderStreams();
 let verts=0,indices=0;model.transport.group.traverse(o=>{if(!o.isMesh)return;const g=o.geometry;for(const k of Object.keys(g.attributes).sort()){const v=g.attributes[k].array;h.update(k);h.update(Buffer.from(v.buffer,v.byteOffset,v.byteLength));}if(g.index){const v=g.index.array;h.update(Buffer.from(v.buffer,v.byteOffset,v.byteLength));indices+=v.length;}verts+=g.attributes.position.count});
 h.update(JSON.stringify(model.transport.colliders));h.update(JSON.stringify(stats));
 const digest=h.digest("hex"),expected=process.argv.find(a=>a.startsWith("--expect="))?.slice(9);if(expected)assert.equal(digest,expected);console.log(JSON.stringify({digest,verts,indices,colliders:model.transport.colliders.length,curb:stats.junctionCurbJoins.length,walk:stats.junctionWalkJoins.length,triangles:Math.round(verts/3)}));
 model.dispose();
}finally{await server.close()}
