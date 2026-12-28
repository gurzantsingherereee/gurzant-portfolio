// Actual shipped original compressed GLB. A material audit, not a screenshot
// or promise that specular glare is resolved on every GPU/viewing angle.
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {gunzipSync} from 'node:zlib';
import {createServer} from 'vite';
import * as T from 'three';
import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';

installGLTFTestTransport();
const bytes=gunzipSync(readFileSync(new URL('../assets/drone/downtown/downtown.glb.bin',import.meta.url)));
const before=new Map(JSON.parse(bytes.subarray(20,20+bytes.readUInt32LE(12)).toString()).materials.map(m=>[m.name,m]));
const server=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'});
try{
 const {createDowntown}=await server.ssrLoadModule('/assets/drone/downtown.js');
 for(const lite of [true,false]){
  const scene=new T.Scene(),model=createDowntown(scene,new Map(),lite,{x:113,z:-90},null,{value:0});
  assert(await model.ready);const materials=new Map();
  model.root.traverse(o=>{if(o.isMesh&&before.has(o.material.name))materials.set(o.material.name,o.material)});
  const glass=[...materials.values()].filter(m=>/^glass [0-3]$/.test(m.name));assert.equal(glass.length,4);
  const check=(actual,original)=>assert(Math.abs(actual-original)<1e-6);
  for(const [name,m] of materials){
   const source=before.get(name),p=source.pbrMetallicRoughness,rough=p.roughnessFactor??1;
   check(m.roughness,/^glass [0-3]$/.test(name)?Math.max(.30,rough):rough);
   check(m.metalness,p.metallicFactor??1);
   if(p.baseColorFactor)for(const [i,c] of ['r','g','b'].entries())check(m.color[c],p.baseColorFactor[i]);
   if(source.emissiveFactor)for(const [i,c] of ['r','g','b'].entries())check(m.emissive[c],source.emissiveFactor[i]);
  }
  assert(materials.has('occupied warm window'));
  model.dispose();assert(!model.root.parent);console.log(lite?'Low-start':'High-start','actual Downtown source: all four glass roughness values .21 → .30; source colour, metallicity and emissions unchanged.');
 }
}finally{await server.close()}
