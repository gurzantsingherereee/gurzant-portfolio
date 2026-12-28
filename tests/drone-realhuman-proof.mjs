import assert from 'node:assert/strict';import fs from 'node:fs/promises';import * as T from 'three';import {createServer} from 'vite';import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';installGLTFTestTransport();
const server=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'});
const pause=ms=>new Promise(r=>setTimeout(r,ms));
try{
 const {createHumanUpgrader,HUMAN_ROLES}=await server.ssrLoadModule('/assets/drone/rocketbox-human.js');
 const {makePerson}=await server.ssrLoadModule('/assets/drone/npc-characters.js');
 const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder),calls=[];
 const load=async file=>{calls.push(file);const b=await fs.readFile(new URL('../assets/drone/humans/'+file,import.meta.url));return loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')};
 const root=new T.Group(),gs=['player','chai','post','gallery'].map(x=>makePerson(x));gs.forEach((g,i)=>{g.position.x=i*2;root.add(g)});
 const controller=createHumanUpgrader({lite:true,limit:3,enabled:true,load});assert.equal(calls.length,0,'No loading at init');
 controller.setActive(gs);for(let i=0;i<80&&gs.slice(0,3).some(g=>!g.userData.character.realMesh);i++)await pause(15);
 assert.equal(controller.activeCount,3);assert(gs.slice(0,3).every(g=>g.userData.character.realMesh));assert(!gs[3].userData.character.realMesh);assert(!calls.includes(HUMAN_ROLES.gallery+'.glb'));assert.equal(calls.filter(x=>x==='rocketbox-anims-male.glb').length,1);
 const player=gs[0],model=player.userData.character.realMesh;
 assert.equal(model.rotation.y,Math.PI);assert.equal(player.userData.character.mesh.visible,false);const pagg=model.getObjectByName('Original AIR Sikh pagg and glasses');assert(pagg?.parent?.name?.includes('Head'));root.updateMatrixWorld(true);
 const box=new T.Box3().setFromObject(model,true);console.log('Real walking player bounds',box.min.toArray(),box.max.toArray());assert(box.max.y>1.72&&box.max.y<2.08);assert(box.min.y>-.12&&box.min.y<.20);
 const h=player.position.clone();for(let i=0;i<24;i++)player.userData.character.animate(i/20,1.12);assert(player.position.equals(h),'Animation must not translate gameplay root');
 controller.setActive([gs[3]]);for(let i=0;i<80&&!gs[3].userData.character.realMesh;i++)await pause(15);assert(gs[3].userData.character.realMesh);assert(gs[0].userData.character.mesh.visible);assert(!gs[0].userData.character.realMesh);assert(controller.activeCount===1);controller.dispose();assert(gs.every(g=>g.userData.character.mesh.visible));console.log('Actual original low GLB + motion clips, selected near budget, player head fitting, walking root, streaming swap and cleanup PASS.');
} finally {await server.close()}
