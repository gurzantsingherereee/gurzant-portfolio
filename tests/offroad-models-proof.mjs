// CPU proof: actual authored vehicle geometry and existing decoded player GLBs.
// The texture transport stub is the project's established CPU test helper;
// browser frame rate and live shader appearance are separate native QA.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';
import {makeOffroadSUV,makeDirtBike,JEEP_DRIVER,DIRTBIKE_RIDER,JEEP_DIMENSIONS,DIRTBIKE_DIMENSIONS} from '../assets/drone/offroad-models.js';
import {buildPersonalPlayer} from '../assets/drone/personal-player.js';
import {fitVehicleDriver} from '../assets/drone/seated-driver.js';
import {seatRealPlayer} from '../assets/drone/seated-rider.js';
installGLTFTestTransport();
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),bounds=o=>new T.Box3().setFromObject(o,true),close=(a,b,eps=1e-5)=>Math.abs(a-b)<=eps;
const geoProof=[],rigProof=[];
for(const lite of [true,false])for(const [make,spec,mode] of [[makeOffroadSUV,JEEP_DIMENSIONS,'jeep'],[makeDirtBike,DIRTBIKE_DIMENSIONS,'dirtbike']]){
 const t=performance.now(),g=make(lite);g.updateMatrixWorld(true);const box=bounds(g),size=box.getSize(V()),wheels=g.userData.wheels,steering=g.userData.steeringPivots;
 assert.ok(size.x<=spec.width+.002&&size.y<=spec.height+.002&&size.z<=spec.length+.002,JSON.stringify(size));
 assert.ok(box.min.y>=-.0001&&box.min.y<.005,JSON.stringify(box));
 let meshes=0,triangles=0;const allGeometries=new Set(),allMaterials=new Set();
 g.traverse(o=>{if(!o.isMesh)return;meshes++;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;allGeometries.add(o.geometry);allMaterials.add(o.material);for(const a of [o.geometry.attributes.position,o.geometry.attributes.normal,o.geometry.attributes.uv])assert.ok(a.array.every(Number.isFinite),o.name);});
 assert.ok(triangles<=(mode==='jeep'?(lite?16000:23500):(lite?9500:14500)));assert.ok(meshes<=(mode==='jeep'?38:26));
 assert.equal(wheels.length,mode==='jeep'?4:2);assert.equal(steering.length,mode==='jeep'?2:1);
 const centers=wheels.map(w=>w.getWorldPosition(V()));
 for(let i=0;i<wheels.length;i++){const w=wheels[i],p=centers[i];assert.ok(close(p.y,w.userData.radius));assert.ok(close(Math.abs(p.z),i<(mode==='jeep'?2:1)?spec.front:spec.rear));assert.ok(close(Math.abs(p.x),mode==='jeep'?spec.axleX:0));assert.ok(bounds(w).min.y>=-.0001&&bounds(w).min.y<.006);}
 const rearPivot=wheels.at(-1),before=rearPivot.getWorldPosition(V()),fBefore=centers[0],turn={groundSpeed:6,rideSteer:1};
 for(let i=0;i<18;i++)g.userData.updateMotion(turn,1/60);
 g.updateMatrixWorld(true);assert.ok(steering.every(p=>p.rotation.y>.20));assert.ok(Math.abs(rearPivot.rotation.x)>1);assert.ok(rearPivot.getWorldPosition(V()).distanceTo(before)<1e-9);assert.ok(wheels[0].getWorldPosition(V()).distanceTo(fBefore)<(mode==='jeep'?1e-8:.13));
 if(mode==='dirtbike'){assert.equal(wheels[0].parent,steering[0]);assert.ok(wheels[0].getWorldPosition(V()).distanceTo(fBefore)>.01)}
 g.userData.updateMotion(turn,0,true);assert.ok(steering.every(p=>p.rotation.y===0));
 const released=new Set();for(const o of [...allGeometries,...allMaterials])o.addEventListener('dispose',()=>released.add(o));
 g.userData.dispose();assert.equal(released.size,allGeometries.size+allMaterials.size);
 geoProof.push({mode,tier:lite?'low':'high',triangles,meshes,size:size.toArray(),minY:box.min.y,cpuMs:performance.now()-t});
}
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder),load=async name=>{
 const b=await fs.readFile(new URL('../assets/drone/humans/'+name+'.glb',import.meta.url));return loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');
};
const [source,knit,animation]=await Promise.all(['Delivery_Male_01','Male_Adult_02','rocketbox-anims-male'].map(load));
for(const outfit of ['explorer','black','red','olive'])for(const paggColor of ['black','cream']){
 const player=await buildPersonalPlayer(source,animation.animations,{wardrobe:{outfit,paggColor},bodySource:knit,textureLoad:async()=>new T.Texture(),lite:true});
 for(const [make,fit,cfg,mode] of [[makeOffroadSUV,fitVehicleDriver,JEEP_DRIVER,'jeep'],[makeDirtBike,seatRealPlayer,DIRTBIKE_RIDER,'dirtbike']]){
  const root=make(true),scene=new T.Scene(),seat=new T.Group();scene.add(root);root.add(seat);seat.add(player.root);
  const contact=player.seat(model=>fit(model,root,cfg));assert.ok(contact&&contact.pelvisError<.001);
  for(const e of contact.errors)assert.ok(e.gripError<.035&&e.pegError<.035&&e.handError<.04&&e.footError<.04,mode+' '+outfit+' '+JSON.stringify(contact));
  let maxSteered=0;
  if(mode==='dirtbike'){
   root.userData.updateMotion({groundSpeed:0,rideSteer:0},0);
   for(const steer of [-1,0,1,0]){
    for(let i=0;i<24;i++){root.userData.updateMotion({groundSpeed:5,rideSteer:steer},1/30);
     const errors=root.userData.steeredGripErrors;
     assert.equal(errors.length,2);
     maxSteered=Math.max(maxSteered,...errors);
     assert.ok(errors.every(e=>e<.035),outfit+' '+steer+' grip '+JSON.stringify(errors));
    }
   }
   assert.ok(bounds(player.root).max.y<2.18);
  }else{
   const bb=bounds(player.root);
   assert.ok(bb.max.y<1.855&&bb.max.x<.87&&bb.min.x>-.87,mode+' seated skin outside cabin '+JSON.stringify(bb));
  }
  rigProof.push({mode,outfit,paggColor,hand:Math.max(...contact.errors.map(e=>e.handError)),foot:Math.max(...contact.errors.map(e=>e.footError)),grip:Math.max(...contact.errors.map(e=>e.gripError)),peg:Math.max(...contact.errors.map(e=>e.pegError)),maxSteered});
  player.root.removeFromParent();root.userData.dispose();root.removeFromParent();
 }
 player.dispose();
}
console.log(JSON.stringify({status:'PASS',geometry:geoProof,rig:rigProof,liveWeatherGPU:'not tested by this CPU proof'},null,2));
