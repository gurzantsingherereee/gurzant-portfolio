import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {createWinterSurface,snowSurfaceKind} from '../assets/drone/winter-surface.js';
import {citySurface} from '../assets/drone/surface-shaders.js';
const shader=()=>({uniforms:{},vertexShader:T.ShaderLib.standard.vertexShader,fragmentShader:T.ShaderLib.standard.fragmentShader});
const surface=(name,material,flags={})=>{const m=new T.Mesh(new T.PlaneGeometry(5,5),material);m.name=name;m.rotation.x=-Math.PI/2;Object.assign(m.userData,flags);return m};

test('winter targets only original travel surface and grass semantics, chains actual mapped PBR, and restores exact source',()=>{
 const scene=new T.Scene(),root=new T.Group();scene.add(root);const terrain=new T.MeshStandardMaterial({vertexColors:true}),road=new T.MeshStandardMaterial({map:new T.Texture(),normalMap:new T.Texture(),roughnessMap:new T.Texture()}),grass=new T.MeshStandardMaterial({vertexColors:true}),building=new T.MeshStandardMaterial(),water=new T.MeshStandardMaterial();
 road.aoMap=road.roughnessMap;citySurface(road,'road',{value:0});const ground=surface('Continental terrain (sampled physical floor)',terrain),pavement=surface('actual asphalt road',road,{trafficRoadSurface:true}),plant=surface('Instanced regional grass blades',grass),tower=surface('building façade',building),ocean=surface('Continental water surface',water);root.add(ground,pavement,plant,tower,ocean);
 assert.equal(snowSurfaceKind(ground),'terrain');assert.equal(snowSurfaceKind(pavement),'road');assert.equal(snowSurfaceKind(plant),'grass');assert.equal(snowSurfaceKind(tower),null);assert.equal(snowSurfaceKind(ocean),null);
 const source=road.onBeforeCompile,key=road.customProgramCacheKey,maps=[road.map,road.normalMap,road.roughnessMap,road.aoMap],initialGrass=grass.onBeforeCompile,initialBuilding=building.onBeforeCompile,initialWater=water.onBeforeCompile;
 const winter=createWinterSurface(scene,{roadMaterials:[road],roots:[root],tier:'low'});assert.deepEqual(winter.stats,{active:false,tier:'low',surfaces:0,scans:0,flakes:0,draws:0});
 winter.setWeather('snow');assert.equal(winter.stats.surfaces,3);assert.equal(road.customProgramCacheKey().endsWith('air-winter-v1-road'),true);const s=shader();road.onBeforeCompile(s);assert.equal(s.uniforms.uAirSnowAmount.value,1);
 assert.match(s.fragmentShader,/uCityWet/);assert.match(s.fragmentShader,/airSnowCover/);assert.match(s.fragmentShader,/snowUp=snowN\.y\*\(gl_FrontFacing\?1\.:-1\.\)/);assert.match(s.fragmentShader,/roughnessFactor=mix\(roughnessFactor,\.76,airSnowCover\)/);assert.match(s.vertexShader,/vAirSnowWorld=\(modelMatrix\*airSnowWorld\)\.xyz/);
 assert.equal(grass.onBeforeCompile===initialGrass,false);assert.equal(building.onBeforeCompile,initialBuilding);assert.equal(water.onBeforeCompile,initialWater);assert.deepEqual([road.map,road.normalMap,road.roughnessMap,road.aoMap],maps);
 // Streamed render-only horizon and a previously unseen pavement material
 // must receive snow while the snow preset stays selected (no future state lag).
 const horizon=new T.MeshStandardMaterial(),otherPave=new T.MeshStandardMaterial();root.add(surface('Continental aerial horizon (render only)',horizon),surface('surveyed sidewalk',otherPave,{trafficSidewalkSurface:true}));winter.update({x:1,y:2,z:3},1.1);assert.equal(winter.stats.surfaces,5);const count=winter.stats.scans;winter.update({x:1,y:2,z:3},1.15);assert.equal(winter.stats.scans,count);winter.setWeather('snow');assert.equal(winter.stats.scans,count);
 winter.setWeather('rain');assert.equal(winter.stats.surfaces,0);assert.equal(s.uniforms.uAirSnowAmount.value,0);assert.equal(road.onBeforeCompile,source);assert.equal(road.customProgramCacheKey,key);assert.equal(grass.onBeforeCompile,initialGrass);assert.deepEqual([road.map,road.normalMap,road.roughnessMap,road.aoMap],maps);winter.dispose();assert.equal(scene.children.length,1);
});

test('small static-buffer snowfall is bounded by quality, render-origin safe and disposable',()=>{
 const scene=new T.Scene(),winter=createWinterSurface(scene,{tier:'low'}),mesh=scene.children.find(o=>o.isPoints);assert(mesh);assert.equal(mesh.visible,false);assert.equal(mesh.geometry.hasAttribute('position'),false);
 winter.setWeather('snow');const attr=mesh.geometry.attributes.position,version=attr.version;assert.equal(attr.count,192);assert.equal(mesh.geometry.drawRange.count,48);winter.update({x:1150000,y:22,z:-511000},11);assert.deepEqual(mesh.position.toArray(),[1150000,22,-511000]);
 for(let i=0;i<120;i++)winter.update({x:1150000+i,y:22,z:-511000},11+i/60);assert.equal(attr.version,version);assert.equal(mesh.geometry.attributes.position,attr);winter.setTier('high');assert.equal(mesh.geometry.drawRange.count,192);winter.setTier('medium');assert.equal(mesh.geometry.drawRange.count,112);winter.setWeather('clear');assert.equal(mesh.visible,false);assert.equal(mesh.geometry.drawRange.count,0);winter.setWeather('snow');assert.equal(mesh.geometry.attributes.position,attr);winter.dispose();assert.equal(scene.children.length,0);
});
