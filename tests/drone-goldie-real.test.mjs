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
