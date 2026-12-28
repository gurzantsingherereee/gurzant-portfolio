import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {makePerson,makeGoldie,RESIDENTS,registerVisit,residentDialogue} from '../assets/drone/npc-characters.js';
function inspect(group,range,maxTris){
 const meshes=[];group.traverse(o=>{if(o.isMesh)meshes.push(o)});
 assert.equal(meshes.length,1,'single draw per resident');
 const mesh=meshes[0];assert(mesh.isSkinnedMesh);
 assert(mesh.geometry.attributes.position.count/3<maxTris);
 const c=mesh.geometry.attributes.skinIndex.array,w=mesh.geometry.attributes.skinWeight.array;
 for(let i=0;i<c.length;i+=4){assert(c[i]<mesh.skeleton.bones.length);assert(Math.abs(w[i]+w[i+1]+w[i+2]+w[i+3]-1)<1e-7)}
 mesh.geometry.computeBoundingBox();const b=mesh.geometry.boundingBox;
 assert(b.max.y>=range[0]&&b.max.y<=range[1],JSON.stringify(b));
 const before=mesh.skeleton.bones.map(x=>x.rotation.x);
 group.userData.character.animate(.88,3);
 assert(mesh.skeleton.bones.some((b,i)=>b.rotation.x!==before[i]),'animated leg joints');
}
test('Each named resident uses articulated, coloured one-draw clothing and anatomy',()=>{
 const signatures=new Set();
 for(const resident of RESIDENTS){
  const group=makePerson(resident.variant);inspect(group,[1.72,1.90],4000);
  signatures.add(resident.variant);
 }
 assert(signatures.size>=5);assert.equal(new Set(RESIDENTS.map(x=>x.id)).size,RESIDENTS.length);
});
test('Goldie has golden-retriever sized articulated silhouette and one draw',()=>inspect(makeGoldie(),[.6,1.1],4000));
test('NPC visit memory persists independently and fictional dialogues identify themselves',()=>{
 const p={};assert.equal(registerVisit(p,'chai'),1);assert.equal(registerVisit(p,'shop'),1);
 assert.equal(registerVisit(p,'chai'),2);assert.equal(registerVisit(p,'unknown'),0);
 const restored=JSON.parse(JSON.stringify(p));assert.equal(registerVisit(restored,'chai'),3);assert.equal(restored.npcVisits.shop,1);
 const dialogue=residentDialogue(RESIDENTS[0],3);assert.match(dialogue.caption,/GAME FICTION/);assert.equal(dialogue.projectId,'haldirams');assert.match(dialogue.greeting,/again/);
});
test('Same resident attire shares immutable fallback geometry but not bone pose or visit identity',()=>{
 const a=makePerson('ambient','#336b58'),b=makePerson('ambient','#336b58'),c=makePerson('ambient','#486d68'),p=a.userData.character,q=b.userData.character;
 assert.equal(p.mesh.geometry,q.mesh.geometry);assert.notEqual(p.mesh.geometry,c.userData.character.mesh.geometry);assert.notEqual(p.mesh.skeleton,q.mesh.skeleton);const knee=q.mesh.skeleton.getBoneByName('leftKnee'),before=knee.quaternion.clone();p.animate(1.3,1.1);assert(knee.quaternion.equals(before));assert(!p.mesh.skeleton.getBoneByName('leftKnee').quaternion.equals(before)||!p.mesh.skeleton.getBoneByName('rightKnee').quaternion.equals(before))
});
