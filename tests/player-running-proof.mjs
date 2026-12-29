import assert from 'node:assert/strict';import fs from 'node:fs/promises';import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';
import {buildPersonalPlayer} from '../assets/drone/personal-player.js';
import {beginBodyAction,tickBodyAction} from '../assets/drone/player-body-actions.js';
installGLTFTestTransport();
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
async function loadModel(id){const b=await fs.readFile(new URL('../assets/drone/humans/'+id+'.glb',import.meta.url));return loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')}
const [gltf,bodySource,anims]=await Promise.all(['Delivery_Male_01','Male_Adult_02','rocketbox-anims-male'].map(loadModel));
const textureLoad=async name=>{const tex=new T.Texture();tex.name=name;return tex};

for(const outfit of ['explorer','olive','red','black']){
 const rig=await buildPersonalPlayer(gltf,anims.animations,{textureLoad,bodySource,wardrobe:{outfit,paggColor:'black'}}),root=rig.root,parent=new T.Group();parent.position.set(4,.025,-3);parent.rotation.y=1.7;parent.add(root);parent.updateMatrixWorld(true);
 const bone=n=>root.getObjectByName('Bip01_'+n),point=n=>bone(n).getWorldPosition(new T.Vector3()),angle=(a,b,c)=>point(a).sub(point(b)).angleTo(point(c).sub(point(b)));
 const floor=()=>new T.Box3().setFromObject(root,true).min.y,standing=floor();let time=0;
 function phase(speed,total,settle=0){const sample=[];for(let k=0;k<total;k++){rig.walk(time+=1/60,speed);parent.updateMatrixWorld(true);if(k>=settle)sample.push({floor:floor()-standing,elbow:angle('L_UpperArm','L_Forearm','L_Hand'),knee:angle('L_Thigh','L_Calf','L_Foot'),step:point('L_Foot').distanceTo(point('R_Foot')),pose:rig.pose})}return sample}
 const walk=phase(1.6,45,15),startRun=phase(4.5,18),run=phase(4.5,85,15),walkAgain=phase(1.6,20),stopRun=phase(4.5,20),stop=phase(0,30,20);
 const min=(s,k)=>Math.min(...s.map(x=>x[k])),max=(s,k)=>Math.max(...s.map(x=>x[k]));
 console.log(outfit,{walk:{floor:[min(walk,'floor'),max(walk,'floor')],elbow:[min(walk,'elbow'),max(walk,'elbow')],step:max(walk,'step')},run:{floor:[min(run,'floor'),max(run,'floor')],elbow:[min(run,'elbow'),max(run,'elbow')],knee:[min(run,'knee'),max(run,'knee')],step:max(run,'step')},stop:[min(stop,'floor'),max(stop,'floor')]});
 assert(walk.every(x=>x.pose==='walk'));assert(run.every(x=>x.pose==='run'));assert(stop.every(x=>x.pose==='idle'));
 assert(min(run,'floor')>-.012&&max(run,'floor')<.070);assert(min(run,'elbow')<1.5);assert(min(run,'knee')<1.9);assert(max(run,'step')>.65);assert(Math.abs(max(stop,'floor'))<.012);
 for(const sample of [startRun,walkAgain,stopRun])assert(min(sample,'floor')>-.012&&max(sample,'floor')<.07,'run transition penetrated/floated');
 console.log('Blend floors',outfit,[startRun,walkAgain,stopRun].map(s=>[min(s,'floor'),max(s,'floor')]));
 rig.dispose();
}
console.log('Actual original avatar rig: distinguishable run, actual supported shoe heights, bent arms, folded stride and stop PASS');
