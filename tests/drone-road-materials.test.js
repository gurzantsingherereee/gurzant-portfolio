import test from 'node:test';import assert from 'node:assert/strict';import * as T from 'three';import {projectWorldUV,cityRoadPBR} from '../assets/drone/road-materials.js';
test('World projection gives each road and junction identical tiled UV at the same actual coordinate',()=>{const a=new T.BufferGeometry(),b=new T.BufferGeometry();a.setAttribute('position',new T.Float32BufferAttribute([8,0,12,12,0,16],3));b.setAttribute('position',new T.Float32BufferAttribute([8,6,12,12,2,16],3));projectWorldUV(a,4);projectWorldUV(b,4);assert.deepEqual([...a.attributes.uv.array],[2,3,3,4]);assert.deepEqual([...a.attributes.uv.array],[...b.attributes.uv.array]);});
test('Actual mapped asphalt material clones texture transforms without stretching or changing original Palm Avenue',async()=>{const m=new T.MeshStandardMaterial();m.map=new T.Texture();m.normalMap=new T.Texture();m.roughnessMap=new T.Texture();m.map.repeat.set(7,15);const out=new T.MeshStandardMaterial(),p=cityRoadPBR({material:m,ready:Promise.resolve(true)},out,true);assert(await p.ready);assert.equal(out.map.repeat.x,1);assert.equal(m.map.repeat.x,7);assert.notEqual(out.map,m.map);assert(out.aoMap&&out.normalMap);assert.equal(out.map.anisotropy,2);p.dispose();});

import {citySurface} from '../assets/drone/surface-shaders.js';
const shaderFor=m=>{const shader={uniforms:{},vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader};m.onBeforeCompile(shader);return shader.fragmentShader};
test('asphalt async load preserves active rain roughness and a shared packed ARM costs one lookup',async()=>{
 const storage=new T.MeshStandardMaterial({map:new T.Texture(),normalMap:new T.Texture(),roughnessMap:new T.Texture()}),m=new T.MeshStandardMaterial({roughness:.32});
 const wet={value:1,detail:{value:2}};citySurface(m,'road',wet);
 const baseKey=m.customProgramCacheKey();const r=cityRoadPBR({material:storage,ready:Promise.resolve(true)},m);
 assert(await r.ready);assert.equal(m.roughness,.32);assert.equal(m.metalness,0);assert.equal(m.metalnessMap,null);assert.notEqual(m.customProgramCacheKey(),baseKey);
 let shader=shaderFor(m);assert(!shader.includes('texture2D( aoMap, vAoMapUv )'));assert(shader.includes('texelRoughness.r'));assert(shader.includes('nonPerturbedNormal,cityPuddle'));
 assert(shader.includes('cityPuddle*=smoothstep(.66,.93,uphill)'));
 // Unrelated artwork or AO with a different UV transform must not use packed substitution.
 m.aoMap=m.roughnessMap.clone();shader=shaderFor(m);assert(shader.includes('#include <aomap_fragment>'));r.dispose();
});
