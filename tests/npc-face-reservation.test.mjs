import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';
import {createHumanUpgrader} from '../assets/drone/rocketbox-human.js';
import {makePerson} from '../assets/drone/npc-characters.js';
import {fallbackFaceStyle,NPC_CIVILIAN_MODELS,MEDICAL_MODELS,FORESTRY_MODELS} from '../assets/drone/npc-appearance.js';

test('64 stable original face geometries reserve unique adjacent fallback styles, single skinned draw',()=>{
 const used=new Set(),signatures=new Set();
 for(let i=0;i<64;i++){
  const key='same-neighbourhood-'+i,style=fallbackFaceStyle(key,used);
  assert(!used.has(style));used.add(style);
  const person=makePerson('ambient','#477a77',key,style),ch=person.userData.character,g=ch.mesh.geometry;
  assert.equal(ch.faceStyle,style);assert.equal(person.children.length,1);assert(ch.mesh.isSkinnedMesh);assert(g.attributes.position.count/3<4000);
  const positions=g.attributes.position.array,indices=g.attributes.skinIndex.array,head=ch.mesh.skeleton.bones.findIndex(b=>b.name==='head'),face=[];
  for(let j=0;j<g.attributes.position.count;j++){if(indices[j*4]===head)face.push(...positions.slice(j*3,j*3+3));}
  const h=createHash('sha256').update(Buffer.from(new Float32Array(face).buffer)).digest('hex');assert(!signatures.has(h),'unique actual face mesh');signatures.add(h);
 }
 assert.equal(signatures.size,64);assert.equal(fallbackFaceStyle('same-neighbourhood-0'),fallbackFaceStyle('same-neighbourhood-0'));
 for(const variant of ['doctor','ranger']){const g=makePerson(variant,'#ff0000','uniform');assert.equal(g.children.length,1);assert(g.userData.character.mesh.geometry.attributes.position.count/3<4000);}
});

test('cross-manager licensed face reservations survive approaching crowds, medical and forest fallback retain roles',async()=>{
 installGLTFTestTransport();const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder),scene=new T.Scene(),loads=[];
 const load=async f=>{loads.push(f);const b=await fs.readFile(new URL('../assets/drone/humans/'+f,import.meta.url));return loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')};
 const mk=(variant,i,x,role=variant)=>{const g=makePerson(variant,null,variant+'-'+i);g.userData.character.roleKey=role;g.position.x=x;scene.add(g);return g;};
 const people=Array.from({length:9},(_,i)=>mk('ambient',i,i<4?i*2:150+i*2));
 const docs=Array.from({length:3},(_,i)=>mk('doctor',i,20+i*2,'doctor')),rangers=Array.from({length:2},(_,i)=>mk('ranger',i,30+i*2,'forest-guard'));
 const kit=limit=>createHumanUpgrader({lite:true,limit,enabled:true,load}),a=kit(4),b=kit(5),med=kit(3),forest=kit(2);
 const ready=async groups=>{for(let i=0;i<400&&groups.some(g=>!g.userData.character.realMesh);i++)await new Promise(r=>setTimeout(r,10));assert(groups.every(g=>g.userData.character.realMesh));};
 const ids=groups=>groups.map(g=>g.userData.character.realModelId).filter(Boolean);
 try{
  a.setActive(people.slice(0,4));b.setActive(people.slice(4));med.setActive(docs);forest.setActive(rangers);
  await ready([...people.slice(0,7),...docs.slice(0,2),rangers[0]]);
  assert.equal(new Set(ids(people)).size,7);assert(ids(people).every(x=>NPC_CIVILIAN_MODELS.includes(x)));assert.equal(ids(people).length,7);assert.equal(a.activeCount+b.activeCount,7);
  assert.deepEqual(new Set(ids(docs)),new Set(MEDICAL_MODELS));assert.deepEqual(ids(rangers),FORESTRY_MODELS);
  for(const g of [people[7],people[8],docs[2],rangers[1]]){const ch=g.userData.character;assert(ch.mesh.visible&&ch.mesh.isSkinnedMesh);assert(!ch.realMesh);assert(g.children.length===1);}
  for(let i=4;i<people.length;i++)people[i].position.x=i*2;scene.updateMatrixWorld(true);const before=ids(people);a.setActive(people.slice(0,4));b.setActive(people.slice(4));assert.deepEqual(ids(people),before);
  const old=people[0].userData.character.realModelId;a.setActive(people.slice(1,4));b.setActive(people.slice(4));await ready([people[7]]);assert.equal(people[7].userData.character.realModelId,old);assert.equal(new Set(ids(people)).size,7);
  assert(rangers[0].userData.character.realMesh.getObjectByName('Original AIR fictional forest ranger duty vest and radio'));
  med.setActive(docs.slice(1));await ready([docs[2]]);assert(MEDICAL_MODELS.includes(docs[2].userData.character.realModelId));
  forest.setActive([rangers[1]]);await ready([rangers[1]]);assert.equal(rangers[1].userData.character.realModelId,'Wood_Male_01');
 }finally{a.dispose();b.dispose();med.dispose();forest.dispose();}
 assert([...people,...docs,...rangers].every(g=>!g.userData.character.realMesh&&g.userData.character.mesh.visible));
 console.log(JSON.stringify({civilians:7,medical:2,forestry:1,originalOverflow:4,stableAcrossConvergingManagers:true,loadCount:loads.length}));
});
