import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {Window} from 'happy-dom';
import {createHumanUpgrader} from '../assets/drone/rocketbox-human.js';
import {createRailPassengers} from '../assets/drone/regional-rail-passengers.js';
import {scenicRailCabinPose,createScenicTransitView} from '../assets/drone/scenic-transit.js';
import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';
installGLTFTestTransport();
const delay=()=>new Promise(r=>setTimeout(r,20));
test('two licensed seated passenger skins, car-local clearance, nearest-only budget and disposal',async()=>{
 const scene=new T.Scene(),car=new T.Group(),other=new T.Group();scene.add(car,other);car.position.set(1,100,-1);car.rotation.set(.039,.37,0);other.position.set(250,100,0);
 const p=createRailPassengers([car,other],{upgraderFactory:o=>createHumanUpgrader({...o,enabled:true})});
 const slots=car.children;assert.equal(p.activeCount,0);p.update({x:1,y:100,z:-1});
 for(let i=0;i<100&&slots.some(g=>!g.userData.character.realMesh);i++)await delay();
 assert.equal(p.activeCount,2);assert(slots.every(g=>g.userData.character.realMesh));
 scene.updateMatrixWorld(true);const results=[];
 for(const slot of slots){
  const c=slot.userData.character;assert(c.riderContact.errors.every(e=>e.handError<1e-5&&e.footError<1e-5));const bounds=new T.Box3(),v=new T.Vector3();let triangles=0;
  c.realMesh.traverse(o=>{if(!o.isMesh)return;const attr=o.geometry.attributes.position;triangles+=(o.geometry.index?.count??attr.count)/3;for(let i=0;i<attr.count;i++){o.getVertexPosition(i,v);car.worldToLocal(o.localToWorld(v));bounds.expandByPoint(v)}});
  assert(bounds.min.y>=.9765-.002&&bounds.max.y<=2.46);assert(bounds.min.z>=-1.07&&bounds.max.z<=1.07);assert(bounds.min.x>=-4.17&&bounds.max.x<=4.17);
  results.push({min:bounds.min.toArray(),max:bounds.max.toArray(),triangles});
 }
 assert(other.children.every(g=>!g.userData.character.realMesh));car.visible=false;p.update({x:1,y:100,z:-1});assert.equal(p.activeCount,0);car.visible=true;
 p.update({x:250,y:100,z:0});for(let i=0;i<100&&other.children.some(g=>!g.userData.character.realMesh);i++)await delay();assert.equal(p.activeCount,2);
 assert(other.children.every(g=>g.userData.character.realMesh));assert(slots.every(g=>!g.userData.character.realMesh));p.dispose();p.dispose();assert.equal(p.activeCount,0);assert.equal(car.children.length,0);assert.equal(other.children.length,0);console.log(JSON.stringify(results));
});
test('cabin pose follows the exact physical angled train basis even when direction changes, legacy camera remains unchanged',()=>{
 const train={x:200,y:7,z:-300,dx:.8,dz:.6,grade:.035,bodyLength:10,dwell:true},v=new T.Vector3(),u=new T.Vector3(0,1,0),f=new T.Vector3(train.dx,train.grade,train.dz).normalize(),r=new T.Vector3().crossVectors(f,u).normalize();u.crossVectors(r,f).normalize();const box=new T.Matrix4().makeBasis(f,u,r);box.setPosition(train.x,train.y,train.z);
 const cabin=scenicRailCabinPose({train}),local=v.fromArray(cabin.position).applyMatrix4(box.clone().invert());assert(local.distanceTo(new T.Vector3(-3.55,2.14,-.30))<1e-8);assert.deepEqual(cabin,scenicRailCabinPose({train:{...train,direction:-1}}));assert.equal(scenicRailCabinPose({train:{...train,bodyLength:15}}),null);
 const win=new Window(),container=win.document.createElement('div'),view=createScenicTransitView(container,{cabin:true});assert.equal(container.querySelectorAll('button').length,4);assert(view.setView('cabin'));assert('cabinView'in container.dataset);view.reset();assert(!('cabinView'in container.dataset));view.setView('cabin');view.dispose();assert(!('cabinView'in container.dataset));win.close();
});
