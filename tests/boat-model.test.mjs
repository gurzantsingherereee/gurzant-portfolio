// Decode the original exports themselves, not only the generator dimensions.
import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';
import * as T from 'three';import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {SMALL_LAUNCH} from '../assets/drone/boat-navigation.js';
const bounds=o=>new T.Box3().setFromObject(o,true),required=['Waterline','DriverSeat','PassengerSeat','BoardingPort','BoardingStarboard','WakeOrigin','MotorPropellerPivot','SteeringWheelPivot'];
async function read(lod){
 const b=fs.readFileSync(new URL('../assets/drone/boats/motor-launch-'+lod+'.glb',import.meta.url)),a=await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');a.scene.updateMatrixWorld(true);let triangles=0,draws=0;
 a.scene.traverse(o=>{if(o.isMesh){draws++;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;assert(o.material.isMeshStandardMaterial);assert(!o.material.map,'No imported texture');}});
 return{root:a.scene,triangles,draws,bytes:b.length,size:bounds(a.scene).getSize(new T.Vector3()),box:bounds(a.scene)};
}
const near=await read('near'),far=await read('far');
function fits(o){
 const b=bounds(o),s=b.getSize(new T.Vector3());
 assert(s.x<=SMALL_LAUNCH.width+.001&&s.z<=SMALL_LAUNCH.length+.001&&b.min.y>=-SMALL_LAUNCH.draft-.001&&b.max.y<SMALL_LAUNCH.airHeight,JSON.stringify({size:s,box:b}));
 assert(s.x>1.58&&s.z>4.08&&b.min.z<-2&&b.max.z>2,'Full-scale bow and stern shape');
}
test('actual original motor launch preserves waterline, matching near and far dimensions, and strict web budgets',()=>{
 for(const a of [near,far]){fits(a.root);for(const k of required)assert(a.root.getObjectByName(k),k);}
 assert(near.triangles>=9500&&near.triangles<16000);assert(near.draws<=20&&near.bytes<650000);
 assert(far.triangles<1500&&far.draws<=10&&far.bytes<100000);
 for(const key of required){const p=near.root.getObjectByName(key).getWorldPosition(new T.Vector3()),q=far.root.getObjectByName(key).getWorldPosition(new T.Vector3());assert(p.distanceTo(q)<.0001,key+' LOD contact alignment')}
 const water=near.root.getObjectByName('Waterline').getWorldPosition(new T.Vector3());assert(water.length()<1e-6);
 const driver=near.root.getObjectByName('DriverSeat').getWorldPosition(new T.Vector3());assert(driver.x>.3&&driver.y>.4&&driver.y<.55&&driver.z>0);
 const wake=near.root.getObjectByName('WakeOrigin').getWorldPosition(new T.Vector3());assert(wake.z>2&&Math.abs(wake.y)<.0001);
});
test('decoded articulated propeller and steering mesh remain inside the declared virtual hull while turning',()=>{
 const prop=near.root.getObjectByName('MotorPropellerPivot'),wheel=near.root.getObjectByName('SteeringWheelPivot');assert(prop.children.length&&wheel.children.length);
 for(let i=0;i<16;i++){prop.rotation.z=i*Math.PI/8;wheel.rotation.z=Math.sin(i*.4)*.72;near.root.updateMatrixWorld(true);fits(near.root)}
 prop.rotation.z=wheel.rotation.z=0;near.root.updateMatrixWorld(true);
});
console.log(JSON.stringify({near:{bytes:near.bytes,triangles:near.triangles,draws:near.draws,size:near.size.toArray(),keel:near.box.min.y,top:near.box.max.y},far:{bytes:far.bytes,triangles:far.triangles,draws:far.draws,size:far.size.toArray(),keel:far.box.min.y,top:far.box.max.y},realModelData:true,physicalDeviceFPS:false}));
