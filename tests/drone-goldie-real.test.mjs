import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';
import {buildRealGoldieInstance,GOLDIE_CREDIT} from '../assets/drone/real-goldie.js';
import {makeGoldie} from '../assets/drone/npc-characters.js';
installGLTFTestTransport();
const bytes=await fs.readFile('assets/drone/character-assets/golden-retriever-grab3d-web.glb');
const jsonLength=bytes.readUInt32LE(12),meta=JSON.parse(bytes.subarray(20,20+jsonLength).toString());
const gltf=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
test('Actual downloaded CC0 GLB is optimized textured single-draw rig',()=>{
 assert.equal(meta.meshes.length,1);assert.equal(meta.materials.length,1);assert.equal(meta.skins[0].joints.length,46);assert.equal(meta.accessors[meta.meshes[0].primitives[0].indices].count/3,48000);assert.equal(meta.images.length,3);assert(bytes.length<5e6);assert.match(meta.asset.copyright,/CC0/);assert.match(GOLDIE_CREDIT.license,/CC0/);
 assert.deepEqual(gltf.animations.map(x=>x.name).sort(),['eat','idle','run','sit','walk']);
});
test('Actual companion remains breed scale, uses real clips and bounded skeleton',()=>{
 const dog=buildRealGoldieInstance(gltf);assert(dog.skin.isSkinnedMesh);assert(dog.size.y>.45&&dog.size.y<.85);assert(dog.size.z>.80&&dog.size.z<1.35);
 const before=dog.skin.skeleton.bones.map(b=>b.quaternion.clone());dog.animate(0,1.3);for(let i=1;i<10;i++)dog.animate(i*.1,1.3);assert.equal(dog.clip,'walk');assert(dog.skin.skeleton.bones.some((b,i)=>b.quaternion.angleTo(before[i])>.02));
 dog.animate(1.1,3.5);assert.equal(dog.clip,'run');for(let i=12;i<60;i++)dog.animate(i*.1,0);assert.equal(dog.clip,'sit');dog.greet();assert.equal(dog.clip,'idle');
 dog.model.updateMatrixWorld(true);const head=dog.model.getObjectByName('head'),tail=dog.model.getObjectByName('tail1')||dog.model.getObjectByName('tail');if(head&&tail)assert(head.getWorldPosition(new T.Vector3()).z<tail.getWorldPosition(new T.Vector3()).z,'faces AIR forward -Z');
 dog.dispose();
});
test('Synchronous companion creates no GLB fetch before near/room animation, only one load and safe disposal',async()=>{
 let loads=0;const dog=makeGoldie({load:async()=>{loads++;return gltf}});assert.equal(loads,0);assert.equal(dog.userData.character.status,'not-requested');assert.equal(dog.userData.character.mesh.visible,false);
 dog.userData.character.animate(1,2);dog.userData.character.animate(1.1,2);await dog.userData.character.load();assert.equal(loads,1);assert.equal(dog.userData.character.status,'realistic');assert(dog.userData.character.mesh.isSkinnedMesh);
 const visible=[];dog.traverse(o=>{if(o.isMesh&&o.visible)visible.push(o)});assert.equal(visible.length,1);dog.userData.character.dispose();assert.equal(dog.parent,null);
});
test('Actual posed paw contact stays on floor at idle/walk/sit, controlled run suspension',()=>{
 for(const [state,speed,steps] of [['idle',0,12],['walk',1.3,18],['run',3.5,18],['sit',0,72]]){const dog=buildRealGoldieInstance(gltf),values=[];for(let i=0;i<steps;i++){dog.animate(i*.1,speed);if(dog.clip!==state)continue;dog.root.updateMatrixWorld(true);values.push(new T.Box3().setFromObject(dog.root,true).min.y)}
 assert(values.length>0,state);assert(Math.min(...values)>-.01,state+' paw or body clips ground');assert(Math.max(...values)<.055,state+' body floats above intended contact');dog.dispose();}
});
test('A real Goldie spawn uses authored bounds, no full-skin walks or cloned 48k-triangle geometry',()=>{
 const original=T.SkinnedMesh.prototype.getVertexPosition;let reads=0;
 T.SkinnedMesh.prototype.getVertexPosition=function(i,target){reads++;return original.call(this,i,target)};
 try{
  const a=buildRealGoldieInstance(gltf),b=buildRealGoldieInstance(gltf,{stationary:true});
  assert(reads<=60,'two actual rigs should sample <=30 paw vertices each on entry');assert.notEqual(a.skin.skeleton,b.skin.skeleton);assert.equal(a.skin.geometry,b.skin.geometry);assert.notEqual(a.skin.material,b.skin.material);
  const material=a.skin.material;assert(material.map&&material.normalMap&&material.roughnessMap);assert.match(material.customProgramCacheKey(),/coat/);const shader={fragmentShader:'#include <lights_fragment_end>'};material.onBeforeCompile(shader);assert.match(shader.fragmentShader,/airCoatGrazing/);assert(!shader.fragmentShader.includes('texture2D'));
  let releases=0;const geom=a.skin.geometry,onRelease=()=>releases++;geom.addEventListener('dispose',onRelease);a.dispose();assert.equal(releases,0,'a second live dog owns this geometry');
  for(let i=0;i<300;i++)b.animate(i/30,0);assert.equal(b.clip,'sit');const settled=reads;for(let i=300;i<360;i++)b.animate(i/30,0);assert.equal(reads,settled,'holding a completed sitting action does not reskin continually');
  b.greet();b.animate(12.1,0);assert.equal(b.clip,'idle');assert(reads>settled);b.dispose();assert.equal(releases,1);geom.removeEventListener('dispose',onRelease)
 }finally{T.SkinnedMesh.prototype.getVertexPosition=original}
});
test('The full outdoor companion is adult breed scale, even under a moved/turned parent',async()=>{
 const g=makeGoldie({load:async()=>gltf}),d=await g.userData.character.load(),world=new T.Group();world.position.set(19,4,-2);world.rotation.y=1.3;world.add(g);world.updateMatrixWorld(true);
 assert(Math.abs(g.scale.y-1)<.001,'the fallback must not shrink the fitted real model');const bb=new T.Box3();for(let i=0;i<15;i++){d.animate(i/20,1.2);world.updateMatrixWorld(true);bb.setFromObject(d.root,true);assert(Math.abs(bb.min.y-world.position.y)<.012)}assert(bb.max.y-bb.min.y>.55&&bb.max.y-bb.min.y<.85);g.userData.character.dispose()
});
test('Outdoor entry and house opening do not construct invisible placeholder geometry; a real failure creates it once',async()=>{
 let n=0;const dog=makeGoldie({deferFallback:true,load:async()=>{n++;throw Error('test model offline')}}),ch=dog.userData.character;assert.equal(n,0);assert.equal(ch.mesh,null);assert.equal(dog.children.length,0);
 ch.greet();await ch.load();assert.equal(n,1);assert.equal(ch.status,'fallback');assert(ch.mesh.isSkinnedMesh&&ch.mesh.visible);const old=ch.mesh;ch.animate(.5,1);await ch.load();assert.equal(ch.mesh,old);ch.dispose();
 const house=makeGoldie({stationary:true,load:async()=>gltf});assert.equal(house.children.length,0);const d=await house.userData.character.load();assert(d.skin.isSkinnedMesh);assert.equal(house.children.length,1);house.userData.character.dispose()
});

test('Requested friendly actions move the actual rig and preserve floor contact outside a bounded hop',()=>{
 const samples={};
 for(const name of ['hop','bow','bark','sit']){
  const dog=buildRealGoldieInstance(gltf),skel=dog.skin.skeleton,initial=skel.bones.map(b=>b.quaternion.clone()),ys=[];let largestChange=0;
  const world=new T.Group();world.position.set(0,2,0);world.add(dog.root);dog.animate(0,0);dog.root.updateWorldMatrix(true,true);
  const chest=dog.model.getObjectByName('chest'),hip=dog.model.getObjectByName('hips'),fore=dog.model.getObjectByName('frontUprL'),jaw=dog.model.getObjectByName('jaw');
  const frontInitial=fore.quaternion.clone(),jawInitial=jaw.quaternion.clone(),heightDiff=hip.getWorldPosition(new T.Vector3()).y-chest.getWorldPosition(new T.Vector3()).y;let bowDepth=0,frontChange=0,jawChange=0;assert(dog.command(name));assert.equal(dog.action,name);
  for(let i=1;i<=72;i++){dog.animate(i/30,0);dog.root.updateWorldMatrix(true,true);const b=new T.Box3().setFromObject(dog.root,true);ys.push(b.min.y-2);largestChange=Math.max(largestChange,...skel.bones.map((bone,j)=>bone.quaternion.angleTo(initial[j])));bowDepth=Math.max(bowDepth,hip.getWorldPosition(new T.Vector3()).y-chest.getWorldPosition(new T.Vector3()).y-heightDiff);frontChange=Math.max(frontChange,fore.quaternion.angleTo(frontInitial));jawChange=Math.max(jawChange,jaw.quaternion.angleTo(jawInitial));}
  assert(Math.min(...ys)>-.035,name+' floor clipping '+Math.min(...ys));assert(largestChange>.10,name+' did not move skeleton');
  if(name==='bow'){assert(bowDepth>.20,'chest lowered relative to hips');assert(frontChange>1,'actual front leg bends')}
  if(name==='bark')assert(jawChange>.12,'actual jaw articulates');
  if(name==='hop'){assert(frontChange>.18,'actual forelegs tuck');assert(Math.max(...ys)>.10&&Math.max(...ys)<.27,'bounded hop');assert.equal(dog.action,null)}
  else {assert(Math.max(...ys)<.065,name+' floats '+Math.max(...ys));if(name!=='sit')assert.equal(dog.action,null);}
  dog.command('follow');dog.animate(2.45,1.2);assert.equal(dog.action,null);assert.equal(dog.clip,'walk');dog.dispose();samples[name]=[Math.min(...ys),Math.max(...ys),largestChange];
 }
 console.log('Actual gesture floor envelopes (m), bone rotation (rad):',samples)
});
test('Friendly actions cancel when companion starts following, and home ignores locomotion',async()=>{
 const dog=buildRealGoldieInstance(gltf);dog.animate(0,0);assert.equal(dog.command('unknown'),false);dog.command('hop');dog.animate(.35,0);assert.equal(dog.action,'hop');dog.animate(.40,1.4);assert.equal(dog.action,null);assert.equal(dog.clip,'walk');dog.dispose();
 const home=makeGoldie({stationary:true,load:async()=>gltf});const ch=home.userData.character;assert(ch.command('bow'));const model=await ch.load();assert.equal(model.action,'bow');ch.animate(0,0);ch.animate(.2,1.4);assert.equal(model.action,'bow');ch.command('follow');ch.animate(.3,0);assert.equal(model.action,null);ch.dispose();
});
