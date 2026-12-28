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
 // Exercise every licensed character on actual, fully skinned shoes. RealPose
 // reflects the action used by the renderer; no made-up visit text or FPS.
 const ctrl=createHumanUpgrader({lite:true,limit:1,enabled:true,load}),shoes={};
 for(const variant of Object.keys(HUMAN_ROLES).filter(x=>x!=='ambient')){
  const g=makePerson(variant),ch=g.userData.character;root.add(g);g.position.set(2.1,.41,4.7);g.rotation.y=1.15;ctrl.setActive([g]);
  for(let i=0;i<120&&!ch.realMesh;i++)await pause(10);assert(ch.realMesh,variant);
  let clock=0;const ground=[];for(const [pose,speed] of [['idle',0],['walk',1.2],['talk',0],['walk',.6]]){
   if(pose==='talk')ch.speak();
   for(let k=0;k<29;k++){ch.animate(clock+=1/24,speed,.21);assert.equal(ch.realPose,pose);if(k<6||k%2)continue;root.updateMatrixWorld(true);ground.push(new T.Box3().setFromObject(ch.realMesh,true).min.y-g.position.y)}
  }
  shoes[variant]=[+Math.min(...ground).toFixed(4),+Math.max(...ground).toFixed(4)];
  assert(shoes[variant][0]>=-.003&&shoes[variant][1]<.008,variant+JSON.stringify(shoes[variant]));ctrl.setActive([]);assert(!ch.speak&&!ch.realMesh);g.removeFromParent()
 }
 ctrl.dispose();console.log('Grounded idle/walk/talk on eight actual models; min/max shoe heights above support (m):',JSON.stringify(shoes));
 // The personal bike must use the same actual Sikh avatar and a one-time
 // seated contact pose. No motion pack fetched just for riding; no second
 // source model on switching to walking.
 const [{seatRealPlayer},{makePersonalBike}]=await Promise.all([server.ssrLoadModule('/assets/drone/seated-rider.js'),server.ssrLoadModule('/assets/drone/ronin-inspired-bike.js')]);
 const bike=makePersonalBike(true),seat=new T.Group(),stand=makePerson('player'),standin=makePerson('player');bike.add(seat);seat.add(standin);root.add(bike,stand);
 bike.position.set(7,1.3,-2.5);bike.rotation.set(.08,1.2,-.15,'YXZ');
 seat.userData.character={mesh:standin,animate(){},variant:'player',seatPose:m=>seatRealPlayer(m,bike)};
 const loads=[],rider=createHumanUpgrader({lite:true,enabled:true,limit:1,load:f=>{loads.push(f);return load(f)}});rider.setActive([seat]);
 for(let i=0;i<120&&!seat.userData.character.realMesh;i++)await pause(10);
 const seated=seat.userData.character,seatProof=seated.riderContact;assert.equal(seated.realPose,'riding');assert(!standin.visible);assert(seated.realMesh.getObjectByName('Original AIR Sikh pagg and glasses'));assert(seatProof.errors.every(e=>e.pegError<.014&&e.gripError<.022),JSON.stringify(seatProof));
 assert.deepEqual(loads,['Delivery_Male_01.glb'],'riding requests only the existing model, no new motion payload');
 const b=seated.realMesh.getObjectByName('Bip01_L_Forearm'),before=b.quaternion.clone();bike.rotation.set(.12,2.5,.11);for(let i=0;i<40;i++)seated.animate(i/30,.8);assert(b.quaternion.equals(before),'seated limbs follow bike transform, no per-frame inverse kinematics');
 rider.setActive([stand]);for(let i=0;i<120&&!stand.userData.character.realMesh;i++)await pause(10);assert(stand.userData.character.realMesh);assert(standin.visible);assert(!seated.realMesh);assert.equal(loads.filter(f=>f.includes('Delivery_Male_01')).length,1);
 rider.dispose();console.log('Same licensed Sikh player on the personal motorcycle and on foot; measured grip/peg contact:',JSON.stringify(seatProof));
} finally {await server.close()}
