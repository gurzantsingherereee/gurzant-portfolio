// Actual movement controller and licensed skinned avatars; CPU scene, not GPU FPS.
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';
import {buildPersonalPlayer} from '../assets/drone/personal-player.js';
import {makePerson} from '../assets/drone/npc-characters.js';
import {createHumanUpgrader} from '../assets/drone/rocketbox-human.js';
import {advanceWalk,WALK_SPEED} from '../assets/drone/pedestrian.js';
import {walkBodyFacing,animateResidentTravel} from '../assets/drone/character-motion.js';
installGLTFTestTransport();
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
async function load(name){const b=await fs.readFile(new URL('../assets/drone/humans/'+name,import.meta.url));return loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')}
const [source,anims]=await Promise.all(['Delivery_Male_01.glb','rocketbox-anims-male.glb'].map(load));
const rig=await buildPersonalPlayer(source,anims.animations,{textureLoad:async()=>new T.Texture(),wardrobe:{outfit:'red',paggColor:'black'}}),parent=new T.Group();
parent.add(rig.root);const s={x:0,y:.025,z:0,yaw:0,vx:0,vz:0};let time=0,facing=null;
try{
 for(const [input,expected] of [[{forward:1},'walk'],[{forward:1,sprint:true},'run'],[{forward:-1},'walk'],[{},'idle']]){
  const feet=[];for(let i=0;i<120;i++){
   advanceWalk(s,input,1/60,[],()=>({y:0,kind:'ground'}));facing=walkBodyFacing(s,facing,1/60);
   parent.position.set(s.x,s.y,s.z);parent.rotation.y=facing.yaw;rig.walk(time+=1/60,Math.hypot(s.vx,s.vz));parent.updateMatrixWorld(true);
   if(i>90){assert.equal(rig.pose,expected);feet.push(new T.Box3().setFromObject(rig.root,true).min.y)}
  }
  assert(Math.min(...feet)>-.012&&Math.max(...feet)<.071);
  if(expected==='walk')assert(Math.abs(Math.hypot(s.vx,s.vz)-WALK_SPEED)<1e-4);
  if(input.forward===-1)assert(Math.cos(facing.yaw)<-.99&&s.yaw===0);
  if(expected==='idle')assert(Math.cos(facing.yaw)<-.99,'stop retains movement-facing');
  console.log('actual player',expected,{speed:Math.hypot(s.vx,s.vz),feet:[Math.min(...feet),Math.max(...feet)],facing:facing.yaw});
 }
}finally{rig.dispose()}
const root=new T.Group(),g=makePerson('chai');root.add(g);const ch=g.userData.character,up=createHumanUpgrader({lite:true,enabled:true,load});
try{
 up.setActive([g]);for(let i=0;i<150&&!ch.realMesh;i++)await new Promise(r=>setTimeout(r,10));assert(ch.realMesh);
 const feet=['L','R'].map(n=>ch.realMesh.getObjectByName('Bip01_'+n+'_Foot')),point=b=>b.getWorldPosition(new T.Vector3());let previous=feet.map(point);
 for(const dt of [1/60,.2]){
  const samples=[],soles=[];let pace;
  for(let i=0;i<160;i++){
   g.position.z-=.83*Math.min(dt,.12);time+=dt;pace=animateResidentTravel(g,time,.83);animateResidentTravel(g,time,0);root.updateMatrixWorld(true);
   const now=feet.map(point);if(i>=30){for(let j=0;j<2;j++)samples.push({y:now[j].y,velocity:(now[j].z-previous[j].z)/dt});soles.push(new T.Box3().setFromObject(ch.realMesh,true).min.y)}previous=now;
  }
  const low=Math.min(...samples.map(q=>q.y)),stance=samples.filter(q=>q.y<low+.02),drift=stance.reduce((a,b)=>a+b.velocity,0)/stance.length;
  assert.equal(ch.realPose,'walk','duplicate zero timestamp update must not reset actual gait');
  assert(Math.abs(pace-.83*Math.min(dt,.12)/dt)<1e-4&&Math.abs(drift)<.10);
  assert(Math.min(...soles)>-.003&&Math.max(...soles)<.008);
  console.log('actual NPC',{dt,pace,stanceDrift:drift,sole:[Math.min(...soles),Math.max(...soles)]});
 }
}finally{up.dispose()}
console.log('Accepted player movement and actual resident gait at normal/slow render cadence PASS.');
