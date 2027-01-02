import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {createServer} from 'vite';
import fs from 'node:fs/promises';
import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {createOrganicTerrainProfile} from '../assets/drone/planning/organic-terrain.js';
import {ORGANIC_CITY} from '../assets/drone/planning/organic-plan.js';
import {createContinentalProfile,createContinentalTerrain} from '../assets/drone/planning/continental-terrain.js';
import {planContinentalHighway} from '../assets/drone/continental-highway.js';
import {CONTINENT_DESTINATIONS} from '../assets/drone/continent-zoning.js';
installGLTFTestTransport();
const server=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'});
try{
 const {regionalResidentCandidates,createRegionalResidents,residentFloor}=await server.ssrLoadModule('/assets/drone/regional-residents.js');
 const {createHumanUpgrader}=await server.ssrLoadModule('/assets/drone/rocketbox-human.js');
 const {beginResidentConversation,answerResidentConversation,validateResidentMemory}=await server.ssrLoadModule('/assets/drone/phase4-resident-dialogue.js');
 const a={x:-800000,y:20,z:-250000},profile={heightAt:(x,z)=>20+(x-a.x)*.001,waterAt:()=>null,continentSample:()=>({biome:'forest'})},settings={profile,hasTileAt:()=>true,nearObstacles:()=>[]};
 await test('fixed regional guard survey deterministic and excludes unloaded terrain, water, roads, structures and player',()=>{
  const rows=regionalResidentCandidates(a,'high',settings);assert(rows.length);assert.deepEqual(rows,regionalResidentCandidates(a,'high',settings));assert(rows.every(r=>r.roleKey==='forest-guard'&&Math.hypot(r.x-a.x,r.z-a.z)>3.6));
  const blocked=regionalResidentCandidates(a,'high',{...settings,nearObstacles:(x,z)=>[{minX:x-.5,maxX:x+.5,minZ:z-.5,maxZ:z+.5}]});assert.equal(blocked.length,0);
  for(const extra of [{waterAt:()=>({level:20})},{continentalRoadNear:()=>true},{heightAt:(x,z)=>x}])assert.equal(regionalResidentCandidates(a,'high',{...settings,profile:{...profile,...extra}}).length,0);
  assert.equal(regionalResidentCandidates(a,'high',{...settings,hasTileAt:()=>false}).length,0);
 });
 await test('actual country terrain and real planned agricultural house footprints select farmers only once GLBs have a physical footprint',async()=>{
  const base=createOrganicTerrainProfile(ORGANIC_CITY),extended=planContinentalHighway(createContinentalProfile(base)).profile;
  const scene=new T.Scene(),terrain=createContinentalTerrain(scene,{profile:extended,tier:'low'});
  const {planRegionalFeatures}=await server.ssrLoadModule('/assets/drone/regional-feature-stream.js');
  let total=0;
  for(const id of ['central-basin','west-farms','delta-farms']){
   const p=CONTINENT_DESTINATIONS.find(q=>q.id===id);terrain.update(p);for(let i=0;i<55&&terrain.stats.pending;i++)terrain.update(p);
   const layout=planRegionalFeatures(p,extended,{tier:'high',nearObstacles:terrain.nearObstacles,hasTileAt:terrain.hasTileAt});
   const near=(x,z,r)=>[...terrain.nearObstacles(x,z,r),...layout.settlements.flatMap(s=>s.items.map(i=>i.bounds))];
   const ctx={profile:extended,settlements:layout.settlements,fields:layout.fields,hasTileAt:terrain.hasTileAt,nearObstacles:near};
   const rows=regionalResidentCandidates(p,'high',{...ctx,settlementReady:()=>true});
   assert(rows.some(r=>r.roleKey==='farmer'||r.roleKey==='elder'),id);
   assert.equal(regionalResidentCandidates(p,'high',{...ctx,settlementReady:()=>false}).filter(r=>r.roleKey!=='forest-guard').length,0);
   for(const r of rows){assert.equal(r.y,extended.heightAt(r.x,r.z));assert.equal(residentFloor(r.x,r.z,ctx),r.y);total++;}
  }
  terrain.dispose();console.log('Real regional terrain/settlement candidate count:',total);
 });
 await test('actual agricultural GLB feature stream activates village humans only after solid home mesh loads',async()=>{
  const canvas=()=>({width:512,height:144,getContext:()=>new Proxy({createImageData(w,h){return{data:new Uint8ClampedArray(w*h*4)}},createRadialGradient(){return{addColorStop(){}}},createLinearGradient(){return{addColorStop(){}}}}, {get(t,k){return k in t?t[k]:()=>{}}})});
  globalThis.document={createElement(tag){return tag==='canvas'?canvas():{}},createElementNS(){return{addEventListener(){},removeAttribute(){},removeEventListener(){},set src(v){this._src=v},get src(){return this._src}}}};
  const {createRegionalFeatureStream}=await server.ssrLoadModule('/assets/drone/regional-feature-stream.js');
  const scene=new T.Scene(),base=createOrganicTerrainProfile(ORGANIC_CITY),extended=planContinentalHighway(createContinentalProfile(base)).profile;
  const terrain=createContinentalTerrain(scene,{profile:extended,tier:'low'}),f=createRegionalFeatureStream(scene,{profile:extended,tier:'low',nearObstacles:terrain.nearObstacles,hasTileAt:terrain.hasTileAt});
  const dest=CONTINENT_DESTINATIONS.find(q=>q.id==='central-basin'),p={...dest,y:extended.heightAt(dest.x,dest.z)};
  terrain.update(p);for(let i=0;i<55&&terrain.stats.pending;i++)terrain.update(p);
  f.update(p);assert(await f.ready);assert(f.stats.solid>0);
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder),loads=[];
  const layer=createRegionalResidents(scene,{profile:extended,tier:'high',hasTileAt:terrain.hasTileAt,features:()=>f,nearObstacles:(x,z,r)=>[...terrain.nearObstacles(x,z,r),...f.nearObstacles(x,z,r)],upgraderFactory:options=>createHumanUpgrader({...options,enabled:true,load:async file=>{loads.push(file);const b=await fs.readFile(new URL('../assets/drone/humans/'+file,import.meta.url));return loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')}})});
  layer.update(p,0,{heightAboveGround:0});for(let i=0;i<100&&layer.stats.loading;i++){await new Promise(r=>setTimeout(r,15));layer.update(p,(i+1)*.03,{heightAboveGround:0})}
  assert(layer.stats.residents>0);assert(layer.root.children.some(o=>o.name.startsWith('Farmer')||o.name.startsWith('Elder')));assert(loads.some(x=>x==='Male_Adult_15.glb'||x==='Male_Adult_02.glb'));
  console.log('Actual original farm house solids:',f.stats.solid,'actual loaded country villagers:',layer.stats.residents,'licensed GLB requests:',loads);
  // Dedicated farm worker is a real animated licensed human only near machinery.
  const tractor=f.layout.basin?.tractor;assert(tractor,'farm machinery missing');const approach={x:tractor.x-12,z:tractor.z,y:extended.heightAt(tractor.x-12,tractor.z)};
  for(let i=0;i<55;i++)terrain.update(approach);f.update(approach);layer.update(approach,5,{heightAboveGround:0,force:true});
  for(let i=0;i<100&&layer.stats.loading;i++){await new Promise(r=>setTimeout(r,15));layer.update(approach,5+(i+1)*.03,{heightAboveGround:0});}
  const worker=layer.root.children.find(o=>o.name.startsWith('Farmer')&&Math.abs(layer.root.position.x+o.position.x-tractor.x)<10);assert(worker?.userData.character.realMesh,'farm worker licensed mesh not near machinery');
  const old=worker.position.clone();for(let i=0;i<25;i++)layer.update(approach,8+i/24,{heightAboveGround:0});assert(worker.position.distanceTo(old)>.02,'actual farm worker did not walk');
  layer.dispose();f.dispose();terrain.dispose();delete globalThis.document;
 });
 await test('actual licensed GLB loads, no placeholder or collider while pending, streamed walk/talk and bounded cleanup',async()=>{
  const scene=new T.Scene(),loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder),loads=[];
  const layer=createRegionalResidents(scene,{...settings,tier:'high',upgraderFactory:options=>createHumanUpgrader({...options,enabled:true,load:async file=>{loads.push(file);const b=await fs.readFile(new URL('../assets/drone/humans/'+file,import.meta.url));return loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')}})});
  layer.update(a,0,{heightAboveGround:0});assert(layer.stats.loading>0);assert.equal(layer.obstacles(a).length,0);assert.equal(layer.stats.residents,0);
  for(let i=0;i<100&&layer.stats.loading;i++){await new Promise(r=>setTimeout(r,15));layer.update(a,(i+1)*.03,{heightAboveGround:0})}
  assert(layer.stats.residents>0);assert(layer.stats.residents<=3);assert.equal(layer.stats.loading,0);assert(loads.some(f=>f.endsWith('Wood_Male_01.glb')));assert(loads.some(f=>f==='rocketbox-anims-male.glb'));
  const visibleRangers=layer.root.children.filter(o=>o.userData.character.realMesh&&o.userData.character.roleKey==='forest-guard');assert(visibleRangers.length>1,'multiple visible distinct rangers');assert.equal(new Set(visibleRangers.map(o=>o.userData.character.realModelId)).size,visibleRangers.length);for(const o of visibleRangers){const kit=o.userData.character.realMesh.getObjectByName('Original AIR fictional forest ranger duty vest and radio');assert(kit&&kit.children.length<=5);assert(kit.children.some(p=>p.name.includes('Fitted olive woodland duty vest')));}
  let skinned=0;layer.root.traverse(o=>{if(o.isSkinnedMesh)skinned++});assert(skinned>0);
  const obj=layer.root.children[0],old=obj.position.clone();
  for(let k=0;k<40;k++)layer.update(a,3+k/24,{heightAboveGround:0});assert(obj.position.distanceTo(old)>.02);
  const p={x:layer.root.position.x+obj.position.x+1.5,y:obj.position.y,z:layer.root.position.z+obj.position.z};
  layer.update(p,5,{heightAboveGround:0});const n=layer.nearest(p);assert(n);assert(layer.obstacles(p).length>0);assert(n.obj.userData.character.realMesh);
  const progress={},c=beginResidentConversation(n,progress);assert(c);assert(answerResidentConversation(c,'city',progress).ok);assert.equal(beginResidentConversation(n,progress).visits,2);
  n.obj.userData.character.speak();layer.update(p,5.1,{heightAboveGround:0});assert.equal(n.obj.userData.character.realPose,'talk');
  layer.update(a,6,{heightAboveGround:99});assert.equal(layer.stats.residents,0);assert.equal(layer.root.children.length,0);assert.equal(layer.nearest(p),null);layer.dispose();assert.equal(scene.children.length,0);
  console.log('Real licensed avatar assets requested:',loads,'skinned mesh count:',skinned);
 });
 await test('bounded resident memory can save regional visits but retains original city residents',()=>{
  const progress={};assert(beginResidentConversation({id:'chai'},progress));for(let i=0;i<50;i++)assert(beginResidentConversation({id:'regional-resident:'+i+':-123:0',roleKey:'farmer'},progress));const m=validateResidentMemory(progress.residentmemory);assert(m);assert.equal(Object.keys(m).length,25);assert(m.chai);assert(!m['regional-resident:0:-123:0']);assert(m['regional-resident:49:-123:0']);
 });
}finally{await server.close()}
