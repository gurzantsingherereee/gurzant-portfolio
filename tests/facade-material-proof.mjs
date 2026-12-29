// Original asset + shared material/UV regression, CPU only. No external images.
// Native WebGL proof separately executes the final shader and screenshots.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {gunzipSync} from 'node:zlib';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';
import {createFacadeMaterialKit,facadeAtlasStats,facadeFamily,generateFacadeTile} from '../assets/drone/facade-materials.js';
installGLTFTestTransport();
for(const n of ['brick','brick-dark','plaster','stone','wood']){
 const start=performance.now(),a=generateFacadeTile(n),b=generateFacadeTile(n);assert.deepEqual(a.color,b.color);assert.deepEqual(a.normal,b.normal);assert.deepEqual(a.packed,b.packed);
 assert(a.size<=256);const rgb=new Set(),rr=new Set(),z=new Set();for(let k=0;k<a.color.length;k+=4){rgb.add(a.color[k]);rr.add(a.packed[k+1]);z.add(a.normal[k+2]);assert.equal(a.packed[k+3],255);}
 assert(rgb.size>10&&rr.size>7&&z.size>1,n+' has real albedo, roughness and normal variation');console.log(n,JSON.stringify({size:a.size,bytes:a.color.length*3,albedoValues:rgb.size,roughnessValues:rr.size,generationAndDeterminismMs:Math.round(performance.now()-start)}));
}
assert.equal(facadeFamily('sign-studio'),null);assert.equal(facadeFamily('occupied warm window'),null);assert.equal(facadeFamily('warm-window'),null);assert.equal(facadeFamily('weathered asphalt'),null);assert.equal(facadeFamily('river water'),null);assert.equal(facadeFamily('palm leaves 1'),null);
const paths=['assets/drone/infill/infill.glb','assets/drone/infill/east-bank-towers.glb.bin','assets/drone/bazaar/architecture.glb','assets/drone/downtown/downtown.glb.bin'];
const roots=[],kits=[],byFamily=new Map(),signs=new Set(),records=[];
for(const p of paths){
 const raw=await fs.readFile(p),b=p.endsWith('.bin')?gunzipSync(raw):raw,scene=(await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')).scene,kit=createFacadeMaterialKit({tier:'low'});
 const original=new Map();scene.traverse(o=>{if(!o.isMesh)return;original.set(o,{position:o.geometry.getAttribute('position'),normal:o.geometry.getAttribute('normal'),index:o.geometry.index,material:o.material,uv:o.geometry.getAttribute('uv'),map:o.material.map});if(o.material.name.startsWith('sign-'))signs.add(o.material);});
 const start=performance.now(),stats=kit.apply(scene);assert(stats.materials>3);assert.equal(stats.detail,0);
 scene.traverse(o=>{if(!o.isMesh)return;const a=original.get(o);assert.equal(o.geometry.getAttribute('position'),a.position);assert.equal(o.geometry.getAttribute('normal'),a.normal);assert.equal(o.geometry.index,a.index);assert.equal(o.material,a.material);if(a.uv)assert.equal(o.geometry.getAttribute('uv'),a.uv);const k=facadeFamily(o.material.name);if(!k){assert.equal(o.material.map,a.map);assert.equal(o.material.userData.airFacadeFamily,undefined);return}
  assert.equal(o.material.userData.airFacadeFamily,k);
  if(k==='glass'){assert(o.material.roughness>=.32&&o.material.metalness<.05);assert.equal(o.material.map,a.map);return}
  if(k==='metal'){assert.equal(o.material.map,a.map);return}
  assert(o.geometry.hasAttribute('uv'));assert(o.material.map?.isDataTexture&&o.material.normalMap?.isDataTexture&&o.material.aoMap===o.material.roughnessMap);if(byFamily.has(k))assert.equal(o.material.map,byFamily.get(k),'same texture reference across all asset sources');else byFamily.set(k,o.material.map);
 });
 kit.setTier('high');assert.equal(kit.stats().detail,2);kit.setTier('medium');assert.equal(kit.stats().detail,1);kit.setTier('low');assert.equal(kit.stats().detail,0);
 roots.push(scene);kits.push(kit);records.push({asset:p,...stats,applyMs:Math.round(performance.now()-start)});
}
assert.equal(signs.size,5);const atlas=facadeAtlasStats();assert.equal(atlas.families,5);assert.equal(atlas.textures,15);assert(atlas.cpuBytes<=2200000);assert(atlas.estimatedMipmappedGPUBytes<=3000000);console.log(JSON.stringify({records,atlas,protectedSigns:signs.size},null,2));
// Releasing one owner doesn't dispose a shared atlas still leased by remaining kits.
let disposed=0;const stone=byFamily.get('stone');stone.addEventListener('dispose',()=>disposed++);kits[0].dispose();assert.equal(disposed,0);assert(facadeAtlasStats().leases.stone>=1);for(const k of kits.slice(1))k.dispose();assert.equal(disposed,1);assert.equal(facadeAtlasStats().textures,0);
