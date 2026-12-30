import assert from 'node:assert/strict';import fs from 'node:fs/promises';import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';
import {buildPersonalPlayer} from '../assets/drone/personal-player.js';
import {advanceWalk} from '../assets/drone/pedestrian.js';
import {beginBodyAction,tickBodyAction} from '../assets/drone/player-body-actions.js';
installGLTFTestTransport();
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
async function loadModel(id){const b=await fs.readFile(new URL('../assets/drone/humans/'+id+'.glb',import.meta.url));return loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')}
const [gltf,bodySource,anims]=await Promise.all(['Delivery_Male_01','Male_Adult_02','rocketbox-anims-male'].map(loadModel));
const textureLoad=async name=>{const tex=new T.Texture();tex.name=name;return tex};
for(const outfit of ['explorer','olive','red','black']){
 const rig=await buildPersonalPlayer(gltf,anims.animations,{textureLoad,bodySource,wardrobe:{outfit,paggColor:'black'}}),root=rig.root,parent=new T.Group();parent.position.set(4,.025,-3);parent.rotation.y=1.7;parent.add(root);parent.updateMatrixWorld(true);
 const bounds=()=>new T.Box3().setFromObject(root,true),pelvis=()=>root.getObjectByName('Bip01_Pelvis').getWorldPosition(new T.Vector3()),ground=bounds().min.y,stance=pelvis().y;
 for(const kind of ['sit','crouch','jump']){
  let peak=0,min=Infinity;
  for(let i=0;i<=40;i++){rig.perform({kind,progress:i/40});const floor=bounds().min.y;peak=Math.max(peak,floor-ground);min=Math.min(min,floor-ground)}
  assert(min>-.012,`${outfit} ${kind} sink ${min}`);assert(Math.abs(bounds().min.y-ground)<.012);assert(kind==='jump'?peak>.29&&peak<.35:peak<.012);
  if(kind==='sit'){
   assert(pelvis().y<stance-.55);
   // Surface at the back of the actual seated pelvis (not shoe contact).
   const hip=pelvis(),back=new T.Vector3(0,0,1).applyQuaternion(parent.quaternion),mesh=root.getObjectByName(outfit==='olive'?'Real licensed crew-neck knit body':'m112_hipoly_81_bones_static');let low=Infinity;
   for(let i=0;i<mesh.geometry.attributes.position.count;i++){const a=mesh.getVertexPosition(i,new T.Vector3()).applyMatrix4(mesh.matrixWorld),d=a.clone().sub(hip);if( d.dot(back)>-.04&&Math.hypot(d.x,d.z)<.23&&a.y<hip.y+.10)low=Math.min(low,a.y)}
   assert(low-ground<.035,`${outfit} seated hips clearance ${low-ground}`);const ankles=['L','R'].map(n=>root.getObjectByName('Bip01_'+n+'_Foot').getWorldPosition(new T.Vector3()).y-ground);assert(ankles.every(y=>y>.09&&y<.12));console.log('Seated contact',outfit,low-ground,ankles);
  }if(kind==='crouch')assert(pelvis().y<stance-.24);if(kind==='jump'){for(let i=0;i<=40;i++){rig.perform({kind,progress:i/40,physical:true});assert(Math.abs(bounds().min.y-ground)<.012,'physical hop pose double raises the shoes');}}
  rig.walk(1,1);assert.equal(rig.pose,'walk');assert(Math.abs(bounds().min.y-ground)<.03);
  console.log(outfit,kind,{peak,min});
 }
 rig.dispose();
}
const floor=()=>({y:0,kind:'plaza'}),s={x:0,y:.025,z:0,vx:0,vz:0};
assert(beginBodyAction(s,'sit',0,[],floor));tickBodyAction(s,1);assert.equal(s.bodyAction.progress,1);
assert(beginBodyAction(s,'sit',1,[],floor));tickBodyAction(s,1.2);assert(s.bodyAction.returning);tickBodyAction(s,2);assert(!s.bodyAction);
assert(beginBodyAction(s,'crouch',2,[],floor));tickBodyAction(s,2.4,true);assert(!s.bodyAction);
assert(beginBodyAction(s,'jump',3,[],floor));for(let i=0;i<10;i++)advanceWalk(s,{forward:1},1/30,[],floor);assert(s.bodyAction&&s.walkAir&&s.y>.4);for(let i=0;i<30;i++)advanceWalk(s,{forward:1},1/30,[],floor);assert(!s.bodyAction&&!s.walkAir&&s.y===.025);
Object.assign(s,{x:0,z:0,vx:0,vz:0});const overhead={minX:-1,maxX:1,minZ:-1,maxZ:1,minY:1.94,maxY:2.4};assert(!beginBodyAction(s,'jump',5,[overhead],floor));
assert(!beginBodyAction(s,'sit',5,[],(x,z)=>x>.3?null:floor()));assert(!beginBodyAction(s,'crouch',5,[{...overhead,minY:0}],floor));
console.log('Four real wardrobe rigs, animated sit/crouch/jump with skin bounds, walk restoration, toggle/stand, overhead/wall/water protection PASS');
