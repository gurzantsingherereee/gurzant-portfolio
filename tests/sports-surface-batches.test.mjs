import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';
import {mountSportsCar} from '../assets/drone/vehicle-assets.js';
import {renderVehicleDamage,clearVehicleDamage} from '../assets/drone/vehicle-damage.js';
import {createVehicleLampController} from '../assets/drone/vehicle-lighting.js';
import {createRideVisualMotion} from '../assets/drone/ride-visual-motion.js';
import {buildPersonalPlayer} from '../assets/drone/personal-player.js';
import {fitVehicleDriver,CAR_DRIVER} from '../assets/drone/seated-driver.js';
installGLTFTestTransport();
const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
async function read(name){const b=await fs.readFile(new URL('../assets/drone/'+name+'.glb',import.meta.url));return loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')}
function visible(root){let n=0,t=0;root.traverseVisible(o=>{if(o.isMesh){n++;t+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3}});return{n,t}}
const parts=['body','front_L','front_R','rear_L','rear_R'];
test('licensed McLaren uses exact PBR solid batching in Low/Medium, original source High, with 13→3 cockpit draw merge',async()=>{
 const source=(await read('vehicles/mclaren')).scene,parent=new T.Group(),original=visible(source),mounted=await mountSportsCar(parent,true,{load:async()=>source,quality:'low'}),root=mounted.root,car=root.children[0];assert.deepEqual(original,{n:57,t:61380});
 const cockpit=root.getObjectByName('driver-cabin-protected');assert.deepEqual(visible(cockpit),{n:3,t:528});
 const before=visible(root);assert.deepEqual(before,{n:25,t:61908});
 assert.deepEqual(mounted.surfaceBatchStats,{enabled:true,batches:5,sourceDraws:40,savedDraws:35,triangles:47919});
 const glass=[];car.traverse(o=>{if(o.isMesh&&['_011','_018'].includes(o.material?.name))glass.push(o)});assert.equal(glass.length,2);assert(glass.every(o=>o.material.transparent&&!o.material.depthWrite));
 for(const name of parts){
  const group=car.getObjectByName(name),batch=group.getObjectByName(name+'-air-solid-batch'),g=batch.geometry,tex=batch.material.roughnessMap;
  assert(tex===batch.material.metalnessMap&&tex.type===T.FloatType&&tex.colorSpace===T.NoColorSpace&&tex.minFilter===T.NearestFilter&&tex.magFilter===T.NearestFilter&&!tex.generateMipmaps);
  for(const r of g.userData.airOriginalRanges){const o=group.getObjectByName(r.name),p=o.geometry.attributes.position,n=o.geometry.attributes.normal,pa=g.attributes.position,na=g.attributes.normal,c=g.attributes.color,uv=g.attributes.uv;
   assert(!o.visible);for(let i=0;i<r.vertices;i++){const a=r.base+i;for(let k=0;k<3;k++){assert.equal(pa.getComponent(a,k),Math.fround(p.getComponent(i,k)));assert.equal(na.getComponent(a,k),Math.fround(n.getComponent(i,k)));assert.equal(c.getComponent(a,k),Math.fround(o.material.color.toArray()[k]));}
    assert(Math.abs(uv.getX(a)-(r.texel+.5)/tex.image.width)<1e-7);assert.equal(uv.getY(a),.5);}
   for(let i=0;i<r.indices;i++)assert.equal(g.index.getX(r.index+i),o.geometry.index.getX(i)+r.base);
   assert.equal(tex.image.data[r.texel*4+1],Math.fround(o.material.roughness));assert.equal(tex.image.data[r.texel*4+2],Math.fround(o.material.metalness));
  }
 }
 const wheelNodes=mounted.wheels.slice();assert.equal(wheelNodes.length,4);const motion=createRideVisualMotion({sportsWheels:mounted.wheels});motion.update({groundSpeed:10,rideSteer:.4},'car',.12);const quats=wheelNodes.map(w=>w.quaternion.clone());
 const lamps=createVehicleLampController();lamps.update(parent,{time:'night',speed:10,brake:true,hazard:true},1.1);let lenses=[];car.traverse(o=>{if(o.isMesh&&['_030','_031'].includes(o.material?.name))lenses.push(o)});assert(lenses.length===2&&lenses.every(o=>o.geometry.attributes.airLampMask));
 const lowGeom=car.getObjectByName('body-air-solid-batch').geometry;renderVehicleDamage(parent,{front:.7,left:.3});assert.notEqual(car.getObjectByName('body-air-solid-batch').geometry,lowGeom);assert(mounted.setQuality('high'));assert.equal(car.getObjectByName('body-air-solid-batch').geometry,lowGeom);assert.deepEqual(visible(root),{n:60,t:61908});assert(wheelNodes.every((w,i)=>mounted.wheels[i]===w&&w.quaternion.equals(quats[i])));
 assert(mounted.setQuality('medium'));assert.deepEqual(visible(root),before);assert.equal(mounted.setQuality('medium'),false);renderVehicleDamage(parent,{front:.7,left:.3});clearVehicleDamage(parent);assert.equal(car.getObjectByName('body-air-solid-batch').geometry,lowGeom);
 // Actual licensed explorer body fit against the unchanged original seats.
 const body=await read('humans/Delivery_Male_01'),anims=await read('humans/rocketbox-anims-male'),rig=await buildPersonalPlayer(body,anims.animations,{lite:true,textureLoad:async()=>new T.Texture()});
 const slot=new T.Group();slot.name='driver-cabin-protected';parent.add(slot);slot.add(rig.root);const fit=rig.seat(m=>fitVehicleDriver(m,parent,CAR_DRIVER));assert(fit.pelvisError<.01&&fit.errors.every(e=>e.gripError<.035&&e.pegError<.035));assert.deepEqual(visible(root),before);assert.equal(visible(rig.root).t,35265);rig.dispose();
 lamps.dispose();mounted.disposeDriverCabin();mounted.root.removeFromParent();assert.deepEqual(visible(source),original);
});

