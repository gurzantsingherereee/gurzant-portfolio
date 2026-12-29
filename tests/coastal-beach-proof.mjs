// Actual built scene, shared survey and GLTF assets (CPU, not hardware FPS).
import fs from 'node:fs';import {gunzipSync} from 'node:zlib';import assert from 'node:assert/strict';import {createServer} from 'vite';import * as T from 'three';
import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';installGLTFTestTransport();
const cv=()=>{const ctx={createRadialGradient:()=>({addColorStop(){}}),createLinearGradient:()=>({addColorStop(){}}),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),measureText:s=>({width:s.length*8})};return{width:512,height:512,getContext:()=>new Proxy(ctx,{get:(o,k)=>k in o?o[k]:()=>{}})}};
globalThis.document={createElement(tag){return tag==='canvas'?cv():{play:async()=>{},pause(){},removeAttribute(){},load(){},addEventListener(){},removeEventListener(){}}},createElementNS(){return {addEventListener(){},removeEventListener(){},set src(v){this._src=v},get src(){return this._src}}}};
const cache=JSON.parse(gunzipSync(fs.readFileSync('assets/drone/planning/organic-lane-cache-data.json.gz')));
const server=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'});
try{
 const load=n=>server.ssrLoadModule('/assets/drone/'+n+'.js');const [{buildScene},{projects},{beachPetBudget}]=await Promise.all(['scene','projects','coastal-beach-layout'].map(load));
 const textures=new Map(projects.filter(p=>p.image).map(p=>[p.id,new T.Texture({width:512,height:512})])),logo=new T.Texture();
 const m=buildScene(null,textures,logo,true,{deferHDR:true,laneCache:cache});
 const b=m.beach,p=b.plan;let time=0;
 // All old house geometry and its solid collision must disappear from the
 // public strip; no primary/campaign frontage or actual road is erased.
 const arch=JSON.parse(fs.readFileSync('assets/drone/planning/organic-architecture-data.json'));
 const removed=arch.clearanceRemoved.filter(q=>q.phase==='coastal-setback-v497'),ids=new Set(removed.map(q=>q.id));
 assert.equal(removed.length,32);assert.equal(removed.filter(q=>q.sandFraction>0).length,27);assert.equal(removed.filter(q=>q.sandFraction===1).length,9);
 assert(removed.every(q=>q.row>0));
 for(const id of ['v3-night-west-north:12.10:1:5','v3-night-west-north:18.40:1:5','v3-night-west-north:24.70:1:5','v3-v3-night-west-north:22.90:1:4-gap--1-0'])assert(ids.has(id),'marked house still retained: '+id);
 assert(m.colliders.every(q=>!ids.has(q.id))&&arch.lots.every(q=>!ids.has(q.id)));
 assert.equal(m.infillPlacements.length,arch.lots.length);assert.equal(m.infillPlacements.length,371);
 const retained=new Set(arch.lots.map(q=>q.id));assert.equal(m.colliders.filter(q=>retained.has(q.id)).length,371);
 const {DISTRICTS,CONTACT,LAUNCH}=await load('flight');
 for(const d of [LAUNCH,...DISTRICTS,CONTACT]){const s={x:d.x,y:8,z:d.z};m.camera.position.set(s.x,12,s.z+6);m.camera.lookAt(s.x,2,s.z);for(let i=0;i<3;i++)m.update(s,time+=.2,m.camera);}
 assert(m.cityDetails.campaignMounts.every(q=>!ids.has(q.lot)));assert.equal(m.cityDetails.campaignMounts.length,15);
 let buildingProbes=0,minimumSetback=Infinity;
 for(const lot of arch.lots){const q=lot.building.bounds??lot.bounds;for(let z=q.minZ;z<=q.maxZ+.21;z+=.2){const d=m.terrainProfile.seaSigned(q.minX,Math.min(q.maxZ,z));minimumSetback=Math.min(d,minimumSetback);buildingProbes++;assert(d>=20-.015,'housing encroaches beach '+lot.id);}for(let x=q.minX;x<=q.maxX+.21;x+=.2){const d=m.terrainProfile.seaSigned(Math.min(q.maxX,x),q.maxZ);minimumSetback=Math.min(d,minimumSetback);buildingProbes++;assert(d>=20-.015,'housing encroaches beach '+lot.id);}}
 assert(await m.infill.ready);
 const exactIndices=new Set();m.infill.forEachPlacementMesh((mesh,indices)=>indices.forEach(i=>exactIndices.add(i)));
 assert.equal(exactIndices.size,371);const proxyIndices=new Set(m.infill.root.children.filter(n=>n.userData.proxyLOD).flatMap(n=>n.userData.allPlacementIndices));
 assert.deepEqual(proxyIndices,exactIndices);
 console.log(JSON.stringify({buildingProbes,minimumSetback,exactGLBIndices:exactIndices.size,proxyIndices:proxyIndices.size,campaigns:15,markedHousesRemoved:true}));

 console.log('placements',JSON.stringify({sites:p.sites.map(s=>({id:s.id,x:s.x,z:s.z,walkers:s.residents.map(r=>({x:r.x,z:r.z,pet:r.pet}))})),palms:p.palms.map(s=>({x:s.x,z:s.z})),loungers:p.loungers.map(s=>({x:s.x,z:s.z}))}));
 assert(p.sites.length===4);assert(p.palms.length>=22);assert(p.loungers.length===8);assert(p.palms.filter(p=>p.id.includes('tall-palm')).every(p=>m.terrainProfile.seaSigned(p.x,p.z)>=12),'rear palm planted on actual sand');
 assert(await b.vegetation.ready,'Shared coastal palms load with actual GLB');
 let groundSamples=0;
 for(const r of p.reserves){
  for(let x=r.minX;x<=r.maxX+1e-5;x=Math.min(x+.5,r.maxX)){
   for(let z=r.minZ;z<=r.maxZ+1e-5;z=Math.min(z+.5,r.maxZ)){
    assert(!m.terrainProfile.waterAt(x,z,.25),'Reserve flooded');assert(!m.terrainProfile.roadAt(x,z,{radius:0}),'Reserve on road');
    groundSamples++;if(z===r.maxZ)break;
   }if(x===r.maxX)break;
  }
 }
 let pairs=0,dogFrames=0;
 for(const site of p.sites){
   const owner=site.residents.find(x=>x.pet);assert(owner,'Contact owner exists');
   const s={x:owner.x-4,y:1.4,z:owner.z+1,yaw:0,walking:false};m.camera.position.set(owner.x-4,2,owner.z+5);m.camera.lookAt(owner.x,1,owner.z);
   for(let i=0;i<5;i++)m.update(s,time+=.2,m.camera);
   const person=m.scene.getObjectByName('Coastal walker '+owner.id);assert(person?.visible,'owner visible '+owner.id);
   assert.equal(m.cityLife.beachPets.stats().active,1);
   let dog=m.cityLife.beachPets.root.children.find(o=>o.userData.beachOwner===owner.id);assert(dog&&dog.visible);
   await dog.userData.character.load();assert.equal(dog.userData.character.status,'realistic');
   for(let i=0;i<34;i++){
    m.cityLife.update(s,time+=.18,{quality:'low',heightAboveGround:1.6,npcBudget:10});
    dog=m.cityLife.beachPets.root.children.find(o=>o.userData.beachOwner===owner.id);
    assert(dog?.visible);const q=person.getWorldPosition(new T.Vector3()),d=dog.position;
    assert(!m.terrainProfile.waterAt(d.x,d.z,.25));assert(!m.terrainProfile.roadAt(d.x,d.z,{radius:0}));
    assert(Math.hypot(d.x-q.x,d.z-q.z)<1.9,'dog follows owner');
    assert(Math.abs(d.y-m.terrainProfile.heightAt(d.x,d.z))<.055);
    assert(m.cityLife.pedestrianStats().visible+m.cityLife.beachPets.stats().active<=10);
    dogFrames++;
   }
   pairs++;
 }
 m.cityLife.update({x:0,y:60,z:0},time+=.3,{quality:'high',heightAboveGround:60,npcBudget:28});
 assert.equal(m.cityLife.beachPets.stats().active,0);assert.equal(m.cityLife.pedestrianStats().visible,0);
 assert(m.cityLife.goldie&&!m.cityLife.goldie.userData.beachOwner);
 console.log(JSON.stringify({groundSamples,walkers:p.sites.reduce((n,s)=>n+s.residents.length,0),palms:p.palms.length,loungers:p.loungers.length,pairs,dogFrames,lowBudget:beachPetBudget('low'),highBudget:beachPetBudget('high'),aerialPetCount:0}));
 m.dispose();textures.forEach(t=>t.dispose());logo.dispose();console.log('Coastal beach layout, actual shared dog model, budgets and aerial retirement passed');
}finally{await server.close()}
