import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';
installGLTFTestTransport();
const gltfLoader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder),calls=[],textures=[];
async function loadModel(id){
 calls.push(id);const b=await fs.readFile(new URL('../assets/drone/humans/'+id+'.glb',import.meta.url));return gltfLoader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')
}
async function loadTexture(name){
 const b=await fs.readFile(new URL('../assets/drone/player-wardrobe/'+name,import.meta.url));
 assert.equal(b.toString('ascii',0,4),'RIFF');assert.equal(b.toString('ascii',8,12),'WEBP');assert(b.length<90000);
 const t=new T.Texture();t.name=name;t.addEventListener('dispose',()=>t.userData.released=true);textures.push(t);return t
}
const delay=()=>new Promise(r=>setTimeout(r,12));
const avatar=root=>root.getObjectByName('AIR-approved-Gurzant-player');
const wait=async f=>{for(let i=0;i<150&&!f();i++)await delay();assert(f(),'actual player rig failed to arrive')};
const state={x:4.2,y:.025,z:-3.1,yaw:1.2,vx:0,vz:0,pitch:0,roll:0,groundSpeed:0};
try{
 const {createRides}=await import('../assets/drone/cinematic.js');
 const {normalizeWardrobe}=await import('../assets/drone/personal-player.js');
 assert.deepEqual(normalizeWardrobe({outfit:'__proto__',paggColor:'invalid'}),{outfit:'explorer',paggColor:'black'});
 for(const lite of [true,false]){
  console.log('Testing graphics:',lite);const scene=new T.Scene(),first=calls.length;
  const rides=createRides(scene,lite,{playerOptions:{enabled:true,loadModel,loadTexture}});
  let clock=0;const update=(mode,s=state,hide=false)=>{rides.update(s,mode,clock+=1/24,hide);scene.updateMatrixWorld(true)};
  for(let i=0;i<60;i++)update('drone');assert.equal(calls.length,first,'no player asset requested in flight');
  console.log('flight lazy pass');update('walk');await wait(()=>avatar(scene));let rig=avatar(scene);console.log('walk mounted');assert.equal(rig.parent.name,'player-walk');
  const walk=scene.getObjectByName('player-walk');assert(!walk.userData.character.mesh.visible);
  assert.equal(rig.getObjectByName('Personal Sikh pagg / dark rectangular frames').parent.name,'Bip01_Head');
  assert(rig.getObjectByName('Explorer jacket hood cargo seam and hiking detail'));
  assert.equal(rig.getObjectByName('m112_hipoly_81_bones_static').material.map.name,'explorer-leather.webp');
  const face=rig.getObjectByName('m112_hipoly_81_bones');assert.equal(face.material.map.name,'explorer-face.webp');assert.equal(face.material.normalMap.name,'explorer-face-normal.webp');assert(face.geometry.index.count/3>=8500,'actual refined head surface');assert(rig.getObjectByName('Original sculptural Sikh beard and moustache groom'));
  let meshes=0,triangles=0;rig.traverse(o=>{if(o.isMesh){meshes++;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;assert.equal(o.castShadow,!lite)}});
  const grounds=[];for(let i=0;i<60;i++){update('walk',{...state,vx:1.2});if(i>10)grounds.push(new T.Box3().setFromObject(rig,true).min.y)}
  assert(Math.min(...grounds)>-.008&&Math.max(...grounds)<.018,JSON.stringify([Math.min(...grounds),Math.max(...grounds)]));
  // Both game update paths (24 Hz Low and 30 Hz High) must select real running
  // from actual ground velocity, then return to idle, not a sped-up walk.
  for(let i=0;i<35;i++)update('walk',{...state,vx:4.5});assert.equal(walk.userData.character.realPose,'run');
  assert.equal(avatar(scene),rig);for(let i=0;i<20;i++)update('walk');assert.equal(walk.userData.character.realPose,'idle');
  assert(meshes<=8&&triangles<37000);assert.equal(walk.position.x,state.x);assert.equal(walk.position.z,state.z);
  console.log('walk ground pass',Math.min(...grounds),Math.max(...grounds));const bikeState={...state,y:.10,pitch:.08,roll:-.15,groundSpeed:4.5};
  update('bike',bikeState);assert(avatar(scene)===rig,'same live player, no duplicate skin');const seat=rig.parent.userData.character;assert.equal(seat.realPose,'riding');
  const checkSeat=ctx=>{const c=ctx.riderContact;assert(c);for(const e of c.errors){assert(e.gripError<.035&&e.pegError<.035,JSON.stringify(c));assert.equal(e.fingerCurl?.length,4,'each existing finger chain curls around the grip');for(const f of e.fingerCurl)assert(f.closed<f.open*.96,JSON.stringify(f));}return c};
  const bikeProof=checkSeat(seat);console.log('bike mounted',bikeProof);const q=rig.getObjectByName('Bip01_L_Forearm').quaternion.clone(),curl=rig.getObjectByName('Bip01_L_Finger2').quaternion.clone();
  for(let i=0;i<24;i++)update('bike',{...bikeState,yaw:i*.08});assert(q.equals(rig.getObjectByName('Bip01_L_Forearm').quaternion),'no per-frame ride IK');
  update('walk');assert(rig.parent===walk);assert(curl.angleTo(rig.getObjectByName('Bip01_L_Finger2').quaternion)>.01,'finger grip restored to walking rig');for(let i=0;i<24;i++)update('walk');assert(Math.abs(new T.Box3().setFromObject(rig,true).min.y)<.018,'pose returns to feet');
  update('cycle',bikeState);assert(avatar(scene)===rig,'cycle uses same player');console.log('cycle mounted');const cycleProof=checkSeat(rig.parent.userData.character);
  update('walk',state,true);assert(!avatar(scene),'hidden camera does not submit player');update('walk');assert(avatar(scene)===rig);
  for(const outfit of ['red','black','olive','explorer'])for(const paggColor of ['black','cream']){
   console.log('wardrobe',outfit,paggColor);const prev=rig;rides.setWardrobe({outfit,paggColor});await wait(()=>avatar(scene)&&avatar(scene)!==prev);
   rig=avatar(scene);const model=rig.getObjectByName(outfit==='olive'?'Real licensed crew-neck knit body':'m112_hipoly_81_bones_static');assert.equal(model.material.map.name,outfit==='olive'?'olive-knit.webp':outfit==='explorer'?'explorer-leather.webp':outfit+'-jacket.webp');
   const colour=rig.getObjectByName('Original layered diagonal wrapped cloth').geometry.attributes.color.array[0];assert(paggColor==='cream'?colour>.55:colour<.08);
   if(outfit==='explorer'){const detail=rig.getObjectByName('Explorer jacket hood cargo seam and hiking detail');assert(detail?.isSkinnedMesh);assert(detail.geometry.attributes.skinWeight.count===detail.geometry.attributes.position.count);assert(detail.geometry.index.count>3000);assert.equal(rig.getObjectByName('m112_hipoly_81_bones').material.map.name,'explorer-face.webp')}
   assert(!prev.parent,'retired skin detached');update('bike',bikeState);checkSeat(rig.parent.userData.character);update('walk');
  }
  assert.deepEqual(calls.slice(first).sort(),['Delivery_Male_01','Male_Adult_02','rocketbox-anims-male'].sort(),'one decoded source per asset per AIR session');
  update('drone');assert(!avatar(scene));update('walk');assert(avatar(scene)===rig);
  console.log({lite,meshes,triangles,groundRange:[Math.min(...grounds),Math.max(...grounds)],bikeProof,cycleProof});
  rides.dispose();assert.equal(scene.children.length,0);assert(textures.every(t=>t.userData.released),'all owned wardrobe textures released on swap/Exit');
 }
 // Exit while actual assets decode: closed controller must never attach a late
 // model to a dead scene nor keep unowned sources alive.
 const scene=new T.Scene(),rides=createRides(scene,true,{playerOptions:{enabled:true,loadModel,loadTexture}});
 rides.update(state,'walk',0);rides.dispose();await delay();await delay();assert.equal(scene.children.length,0);
 console.log('Actual rig, walk & idle floor, motorcycle and cycle palm/peg contact, both graphics tiers, all eight wardrobe pairings and real articulated grip/restoration, single decoded source, hidden camera, Exit + reopen: PASS.');
}finally{}
