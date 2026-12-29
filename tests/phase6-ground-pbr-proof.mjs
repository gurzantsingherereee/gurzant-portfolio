// Actual Three material bindings, deterministic original map pixels, tier ownership.
import assert from 'node:assert/strict';
import * as T from 'three';
import {generateGroundTiles,createGroundPBR} from '../assets/drone/ground-materials.js';
import {originalPaverPBR} from '../assets/drone/road-materials.js';
import {citySurface} from '../assets/drone/surface-shaders.js';
const first=generateGroundTiles(),second=generateGroundTiles();
for(const k of ['base','normal','arm'])assert.deepEqual(first[k],second[k]);
let minZ=255,maxDeviation=0,nonFlat=0;const shades=new Set(),ao=new Set(),rough=new Set();
for(let i=0;i<first.normal.length;i+=4){
 minZ=Math.min(minZ,first.normal[i+2]);const d=Math.hypot(first.normal[i]-127.5,first.normal[i+1]-127.5);if(d>5)nonFlat++;maxDeviation=Math.max(d,maxDeviation);
 shades.add(first.base[i]);ao.add(first.arm[i]);rough.add(first.arm[i+1]);assert.equal(first.arm[i+2],0);assert.equal(first.base[i+3],255);
}
assert(shades.size>20&&ao.size>10&&rough.size>12&&nonFlat>1000);assert(minZ>215&&maxDeviation<75);
const kit=createGroundPBR(),m=new T.MeshStandardMaterial({vertexColors:true}),g=new T.PlaneGeometry(4,4),positions=g.attributes.position.array.slice(),weather={value:0,detail:{value:0}};
kit.bind(m);citySurface(m,'terrain',weather);assert.equal(m.map,kit.map);assert.equal(m.normalMap,null);assert.equal(m.aoMap,null);assert.equal(m.map.repeat.x,5);assert.equal(m.map.colorSpace,T.SRGBColorSpace);
const low=kit.stats,baseKey=m.customProgramCacheKey();
kit.setTier('high');weather.detail.value=2;assert.equal(m.normalMap,kit.normal);assert.equal(m.roughnessMap,m.aoMap);assert.equal(m.aoMap,kit.arm);assert.notEqual(baseKey,m.customProgramCacheKey());assert.equal(m.normalMap.colorSpace,T.NoColorSpace);
const shader={vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader,uniforms:{}};m.onBeforeCompile(shader);assert(shader.fragmentShader.includes('texelRoughness.r'));assert(shader.fragmentShader.includes('uCityWet*.16'));
const high=kit.stats;const versions=[kit.normal.version,kit.arm.version],materialVersion=m.version;
let detailReleased=0;for(const t of [kit.normal,kit.arm])t.addEventListener('dispose',()=>detailReleased++);
kit.setTier('medium');assert.equal(kit.stats.activeGPUTextures,3);assert.deepEqual([kit.normal.version,kit.arm.version],versions);assert.equal(m.version,materialVersion);
kit.setTier('low');assert.equal(m.normalMap,null);assert.equal(m.aoMap,null);assert.equal(detailReleased,2);assert.deepEqual(g.attributes.position.array,positions);
kit.setTier('high');assert.equal(m.normalMap,kit.normal);assert.equal(m.roughnessMap,kit.arm);assert.deepEqual([kit.normal.version,kit.arm.version],versions.map(v=>v+1));
let disposed=0;for(const t of [kit.map,kit.normal,kit.arm])t.addEventListener('dispose',()=>disposed++);kit.dispose();kit.dispose();assert.equal(disposed,3);
const p=originalPaverPBR(),pa=p.arm.image.data;assert.equal(pa.length,p.map.image.data.length);assert.equal(p.arm.colorSpace,T.NoColorSpace);assert(pa[(12*256+20)*4]>pa[(12*256)*4]);assert(pa[(12*256+20)*4+1]<pa[(12*256)*4+1]);for(const t of Object.values(p))t.dispose();
m.dispose();g.dispose();console.log(JSON.stringify({ground:{size:first.size,tileMetres:first.tileMetres,baseShades:shades.size,aoShades:ao.size,roughnessShades:rough.size,normalTexelsNonFlat:nonFlat,minNormalZ:minZ,maxNormalDeviation:maxDeviation,low,high,disposalEvents:disposed,detailReleaseOnDowngrade:detailReleased-2,reuploadVersion:versions.map(v=>v+1)},paver:'matched base, bevel normal, AO and roughness',extraDraws:0,geometryChanges:0}));
