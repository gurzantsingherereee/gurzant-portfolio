// Verify original residents in the actual rendered scene structure, not GPS or browser GPU.
import fs from 'node:fs';import {gunzipSync} from 'node:zlib';import assert from 'node:assert/strict';import {createServer} from 'vite';import * as T from 'three';
import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';installGLTFTestTransport();
const cv=()=>{const ctx={createRadialGradient:()=>({addColorStop(){}}),createLinearGradient:()=>({addColorStop(){}}),createImageData:(w,h)=>({data:new Uint8ClampedArray(w*h*4)}),measureText:s=>({width:s.length*8})};return{width:512,height:512,getContext:()=>new Proxy(ctx,{get:(o,k)=>k in o?o[k]:()=>{}})}};
globalThis.document={createElement(tag){return tag==='canvas'?cv():{play:async()=>{},pause(){},removeAttribute(){},load(){},addEventListener(){},removeEventListener(){}}},createElementNS(){return {addEventListener(){},removeEventListener(){},set src(v){this._src=v},get src(){return this._src}}}};
const cache=JSON.parse(gunzipSync(fs.readFileSync('assets/drone/planning/organic-lane-cache-data.json.gz')));
const server=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'});
try{
 const load=n=>server.ssrLoadModule('/assets/drone/'+n+'.js');const [{buildScene},{projects},{DISTRICTS,LAUNCH},{RESIDENTS},{makePersonalBike}]=await Promise.all(['scene','projects','flight','npc-characters','ronin-inspired-bike'].map(load));
 const textures=new Map(projects.filter(p=>p.image).map(p=>[p.id,new T.Texture({width:512,height:512})]));const logo=new T.Texture(),m=buildScene(null,textures,logo,true,{deferHDR:true,laneCache:cache});let time=0;
 for(const d of DISTRICTS){let s={x:d.x,y:1.5,z:d.z};m.camera.position.set(d.x,4,d.z+4);m.camera.lookAt(d.x,0,d.z);for(let i=0;i<5;i++)m.update(s,time+=.20,m.camera);}
 m.scene.updateMatrixWorld(true);const out=[];
 for(const r of RESIDENTS){const o=m.scene.getObjectByName('NPC '+r.id);assert(o,r.id+' actual resident missing');const p=o.getWorldPosition(new T.Vector3()),s={x:p.x+.1,z:p.z+.1,y:p.y+1.5};m.update(s,time+=.2,m.camera);const found=m.cityLife.nearest(s);assert(found&&found.distance<1,r.id+' accessible interaction');out.push({id:r.id,x:+p.x.toFixed(2),y:+p.y.toFixed(2),z:+p.z.toFixed(2),near:found.id})}
 // Actual public city spawn uses deterministic distinct fallback face
 // geometry for nearby resident groups, even if hashed identities collide.
 const faces=[];m.scene.traverse(o=>{const c=o.userData?.character;if(c?.faceStyle>0&&c.appearanceKey&&o.parent&&(/^(NPC |Resident |Surveyed Downtown walker |Coastal walker )/.test(o.name))){const pos=o.getWorldPosition(new T.Vector3());faces.push({style:c.faceStyle,x:pos.x,z:pos.z,name:o.name});}});
 let localPairs=0;for(let i=0;i<faces.length;i++)for(let j=0;j<i;j++)if(Math.hypot(faces[i].x-faces[j].x,faces[i].z-faces[j].z)<85){assert.notEqual(faces[i].style,faces[j].style,JSON.stringify([faces[i],faces[j]]));localPairs++}assert(localPairs>0);console.log('Actual city distinct nearby fallback geometry',JSON.stringify({faces:faces.length,localPairs}));
 const first=DISTRICTS[0];m.cityLife.update({x:first.x,y:1.2,z:first.z},time+=.2,{quality:'low',heightAboveGround:1.2,npcBudget:3});const nearBudget=m.cityLife.pedestrianStats();assert(nearBudget.visible<=3);m.cityLife.update({x:first.x,y:65,z:first.z},time+=.2,{quality:'high',heightAboveGround:65,npcBudget:28});assert.equal(m.cityLife.pedestrianStats().visible,0);
 // Grounded pet at the actual district street; the decorative arrival pad
 // was removed. A visible dog on a carriageway must not do a trick in traffic.
 const {walkCameraPose,resolvePedestrianFloor,prepareWalkObstacles,pedestrianClear}=await load('pedestrian');const {cameraFov}=await load('camera-profiles');
 const floor=(x,z,opt)=>resolvePedestrianFloor(x,z,opt,{terrain:m.terrainProfile,roadSurface:m.cityLife.roadSurface,authoredSurface:m.walkSurface});
 const busy=k=>/road|bridge|flyover|highway|junction|rail/i.test(k||'');
 const roadFloor=floor(first.x,first.z,{priorY:.17});assert(roadFloor&&busy(roadFloor.kind),'Old Bazaar arrival is an actual street after pad removal');
 const roadState={x:first.x,y:roadFloor.y+.025,z:first.z,yaw:0,walking:true,rideMode:'walk'};
 function frame(s){const cp=walkCameraPose(s,0);m.camera.position.fromArray(cp.position);m.camera.lookAt(...cp.target);m.camera.aspect=.48;m.camera.fov=cameraFov('walk',0,{portrait:true});m.camera.updateProjectionMatrix();}
 function settle(s){frame(s);for(let i=0;i<8;i++)m.cityLife.update(s,time+=.12,{quality:'low',cam:m.camera,heightAboveGround:0,npcBudget:3});}
 settle(roadState);const pet=m.cityLife.goldie,character=pet.userData.character;await character.load();
 assert(pet.visible&&m.cityLife.goldieContext(roadState),'dog visible and within reach on street');
 const dogRoad=floor(pet.position.x,pet.position.z,{priorY:pet.position.y});assert(dogRoad&&busy(dogRoad.kind),'dog stands on actual rendered road');
 assert(!m.cityLife.commandGoldie(roadState,'hop'),'tricks on carriageway must be refused');
 // Find a genuine, unobstructed non-road surface beyond the retained
 // 47m civic plaza slab. Verify against actual mesh/triangle ground height,
 // not a former pad or the old assumed y coordinate.
 const {grassMeshHeight}=await load('grass-detail');
 const measured=(x,z,f)=>f?.kind==='ground'?grassMeshHeight(m.organicTerrain.ground,m.organicTerrain.stats.grid,x,z):m.cityLife.roadSurface.sampleKind(x,z,f?.y)?.y;
 let petState=null;const obs=prepareWalkObstacles(m.colliders),offsets=[];
 for(const radius of [34,42,52])for(let i=0;i<16;i++){const a=i*Math.PI/8,dx=Math.cos(a)*radius,dz=Math.sin(a)*radius;if(Math.abs(dx)>27||Math.abs(dz)>27)offsets.push([dx,dz]);}
 for(const [dx,dz] of offsets){
  const x=LAUNCH.x+dx,z=LAUNCH.z+dz,f=floor(x,z,{priorY:null});if(!f||busy(f.kind)||!Number.isFinite(measured(x,z,f))||Math.abs(measured(x,z,f)-f.y)>.08||!pedestrianClear({x,y:f.y+.025,z},obs,.4))continue;
  const s={x,y:f.y+.025,z,yaw:0,walking:true,rideMode:'walk'};settle(s);if(!pet.visible||!m.cityLife.goldieContext(s))continue;
  const p=pet.position,g=floor(p.x,p.z,{priorY:p.y});if(!g||busy(g.kind)||!Number.isFinite(measured(p.x,p.z,g))||Math.abs(measured(p.x,p.z,g)-g.y)>.08||!pedestrianClear({...p,y:g.y+.025},[...obs,...m.cityLife.pedestrianObstacles(s)],.4))continue;
  const local=new T.Vector3(p.x-x,p.y,p.z-z);if(local.z>=0||Math.abs(local.x)<=.7||Math.hypot(local.x,local.z)>=1.8)continue;petState=s;break;
 }
 assert(petState,'surveyed dry mesh floor and companion formation');const local=new T.Vector3(pet.position.x-petState.x,pet.position.y,pet.position.z-petState.z);
 m.camera.updateMatrixWorld(true);const projected=pet.position.clone().add(new T.Vector3(0,.34,0)).project(m.camera);assert(Math.abs(projected.x)<.9&&Math.abs(projected.y)<.9,projected.toArray());
 console.log('Actual dry mesh floor pet formation',local.toArray(),'at',[petState.x,petState.y,petState.z], 'on-screen',projected.toArray(),'model',character.status);
 // Use the actual loaded scene's pet command, not synthetic geometry.
 const startPet=pet.position.clone();
 assert(m.cityLife.commandGoldie(petState,'hop'),'surveyed mesh floor command must succeed');
 let rose=false;for(let i=0;i<24;i++){m.cityLife.update(petState,time+=.05,{quality:'low',cam:m.camera,heightAboveGround:0,npcBudget:3});pet.updateWorldMatrix(true,true);const bounds=new T.Box3().setFromObject(pet,true);if(bounds.min.y-pet.position.y>.08)rose=true;}
 assert(rose,'actual city pose performs a hop');assert(pet.position.distanceTo(startPet)<.12,'hold the tested floor, not move through obstacles');
 assert(m.cityLife.commandGoldie(petState,'bow'));assert.equal(character.action,'bow');m.cityLife.update({...petState,x:petState.x+4.2},time+=.20,{quality:'low',cam:m.camera,heightAboveGround:0,npcBudget:3});assert.equal(character.action,null,'distance cancels pet gesture');
 assert(!m.cityLife.commandGoldie({...petState,x:petState.x+50},'hop'),'remote command refused');
 const dog=m.scene.getObjectByName('Goldie · original stylised golden retriever');assert(dog);let n=0;m.scene.traverse(o=>{if(o.name===dog.name)n++});assert.equal(n,1);
 const bike=makePersonalBike(true);assert.equal(bike.userData.wheels.length,2);const bounds=new T.Box3().setFromObject(bike);assert(bounds.min.y>=-.02&&bounds.max.z-bounds.min.z>1.85&&bounds.max.z-bounds.min.z<2.25);
 console.log(JSON.stringify({actualNamedResidents:out,uniqueGoldie:n,nearBudget,highVisible:m.cityLife.pedestrianStats().visible,bikeBounds:bounds},null,2));m.dispose();
}finally{await server.close()}
