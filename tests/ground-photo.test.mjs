import test from 'node:test';import assert from 'node:assert/strict';import * as T from 'three';
import {createGroundPBR} from '../assets/drone/ground-materials.js';
import {decoratePhotographicGround} from '../assets/drone/ground-photo.js';
const shader=()=>({vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader,uniforms:{}});
test('regional photo opt-in binds only after all three textures; tier, fallback and coast hooks coexist',async()=>{
 const m=new T.MeshStandardMaterial({vertexColors:true});m.customProgramCacheKey=()=> 'coast';
 m.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <map_fragment>','vec4 sampledDiffuseColor=texture2D(map,vMapUv); diffuseColor*=sampledDiffuseColor;')};
 const textures=[],g=createGroundPBR({photo:true,photoLoad:async()=>{const t=new T.Texture();textures.push(t);return t}});
 g.bind(m);assert.equal(m.map,g.map);assert.equal(await g.photoReady,true);
 assert.equal(m.map,textures[0]);assert.equal(m.map.colorSpace,T.SRGBColorSpace);assert.equal(g.stats.activeGPUTextures,1);assert.equal(m.normalMap,null);assert.equal(textures[1].colorSpace,T.NoColorSpace);
 assert(m.customProgramCacheKey().includes('coast'));const s=shader();m.onBeforeCompile(s);assert(s.fragmentShader.includes('airGroundSample(map,vMapUv'));assert(s.fragmentShader.includes('texelRoughness.r'));
 g.setTier('high');assert.equal(m.normalMap,textures[1]);assert.equal(m.aoMap,m.roughnessMap);assert.equal(g.stats.activeGPUTextures,3);
 g.setTier('low');assert.equal(m.normalMap,null);g.dispose();m.dispose();
 const fail=createGroundPBR({photo:true,photoLoad:async()=>{throw Error('offline')}}),fallback=new T.MeshStandardMaterial();fail.bind(fallback);assert.equal(await fail.photoReady,false);assert.equal(fallback.map,fail.map);assert.equal(fail.stats.photoStatus,'fallback');fail.dispose();fallback.dispose();
});
test('photographic sampler keeps derivatives and three physical material channels',()=>{
 const s=shader();decoratePhotographicGround(s);assert(s.fragmentShader.includes('textureGrad'));assert(s.fragmentShader.includes('airGroundSample(normalMap,vNormalMapUv'));assert(s.fragmentShader.includes('airGroundSample(roughnessMap,vRoughnessMapUv'));assert(s.fragmentShader.includes('texelRoughness.r'));assert.equal(s.vertexShader,T.ShaderLib.standard.vertexShader);
});
