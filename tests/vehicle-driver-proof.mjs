import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';
import {createPersonalPlayer} from '../assets/drone/personal-player.js';
import {fitVehicleDriver,CAR_DRIVER,BOAT_DRIVER} from '../assets/drone/seated-driver.js';
import {prepareCarCockpit} from '../assets/drone/vehicle-assets.js';
import {renderVehicleDamage,clearVehicleDamage} from '../assets/drone/vehicle-damage.js';
import {SMALL_LAUNCH} from '../assets/drone/boat-navigation.js';
installGLTFTestTransport();
const l=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
async function read(n){const b=await fs.readFile(new URL('../assets/drone/'+n+'.glb',import.meta.url));return l.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')}
const scene=new T.Scene(),walk=new T.Group(),car=new T.Group(),boat=new T.Group();
scene.add(walk,car,boat);let source=(await read('vehicles/mclaren')).scene;source.rotation.y=Math.PI;car.add(source);
const glassBefore=[];source.traverse(o=>{if(o.isMesh&&['_011','_018'].includes(o.material?.name))glassBefore.push(o.material)});
assert.equal(glassBefore.length,2);
const cleanup=prepareCarCockpit(car);
let adapted=0;source.traverse(o=>{if(o.isMesh&&['_011','_018'].includes(o.material?.name)){assert(o.material.transparent&&!o.material.depthWrite);adapted++}});assert.equal(adapted,2);assert(glassBefore.every(m=>!m.transparent));
boat.add((await read('boats/motor-launch-near')).scene);
assert(boat.getObjectByName('DriverSeat'));assert(boat.getObjectByName('SteeringWheelPivot'));
const slot=(base,cfg)=>{const group=new T.Group();group.name='driver-cabin-protected';group.userData.character={};base.add(group);return{group,seat:m=>fitVehicleDriver(m,base,cfg)}};
const slots=[slot(car,CAR_DRIVER),slot(boat,BOAT_DRIVER)],avatar=()=>scene.getObjectByName('AIR-approved-Gurzant-player');
for(const [i,base] of [car,boat].entries()){base.position.set(2+i,3,-5);base.rotation.set(.05,1.1,-.04,'YXZ')}
walk.userData.character={};
const player=createPersonalPlayer({enabled:true,lite:false,loadModel:n=>read('humans/'+n),loadTexture:async n=>{const t=new T.Texture();t.name=n;return t}});
const w={group:walk};const wait=async f=>{for(let j=0;j<200&&!f();j++)await new Promise(r=>setTimeout(r,12));assert(f(),'rig did not mount')};
let t=0;
player.update(w,t);await wait(avatar);
for(const outfit of ['explorer','black','red','olive'])for(const paggColor of ['black','cream']){
 const prev=avatar();if(outfit!=='explorer'||paggColor!=='black'){player.choose({outfit,paggColor});await wait(()=>avatar()&&avatar()!==prev)}
 const rig=avatar();
 for(let i=0;i<2;i++){
  const s=slots[i],base=i?boat:car;player.update(s,++t);scene.updateMatrixWorld(true);assert.equal(avatar(),rig);assert.equal(rig.parent,s.group);
  const fit=s.group.userData.character.riderContact;assert(fit&&fit.pelvisError<.01);assert(fit.errors.every(e=>e.handError<.04&&e.footError<.04&&e.gripError<.035&&e.pegError<.035),JSON.stringify(fit));
  if(i===0){const g=rig.getObjectByName('m112_hipoly_81_bones').geometry;renderVehicleDamage(car,{front:.50,side:.3,left:.4});assert.equal(rig.getObjectByName('m112_hipoly_81_bones').geometry,g);clearVehicleDamage(car)}
  // Preserve seating after vehicle motion, including hidden first-person and re-entry.
  base.position.x+=.8;base.rotation.y+=.4;player.update(s,++t);scene.updateMatrixWorld(true);
  const pelvis=base.worldToLocal(rig.getObjectByName('Bip01_Pelvis').getWorldPosition(new T.Vector3()));assert(pelvis.distanceTo(new T.Vector3(...(i?BOAT_DRIVER:CAR_DRIVER).seat))<.006);
  player.update(null,++t);assert(!avatar());player.update(s,++t);assert.equal(avatar(),rig);
 }
 player.update(w,++t);assert.equal(avatar(),rig);assert.equal(rig.parent,walk);
 console.log('Same approved avatar: both vehicle fits, hidden views, re-entry and walk restored',outfit,paggColor);
}
player.dispose();cleanup();assert(!avatar());console.log('Vehicle driver proof passed');
