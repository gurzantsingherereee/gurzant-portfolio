/* Test actual Drone Mode DOM setup, transitions and controls using CPU Three scenes
   with a renderer double. This is NOT a real WebGL or FPS benchmark. */
import assert from 'node:assert/strict';
import * as T from 'three';
import {Window} from 'happy-dom';
import {createServer} from 'vite';
import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';
installGLTFTestTransport();
const win=new Window({url:'https://air.test/'});
for(const [key,value] of Object.entries({window:win,document:win.document,navigator:win.navigator,matchMedia:()=>({matches:true}),localStorage:win.localStorage}))Object.defineProperty(globalThis,key,{value,configurable:true,writable:true});
Object.defineProperty(document,'hidden',{value:false,configurable:true});
document.body.innerHTML='<main><button id="entry">Fly</button></main>';
let next=1,now=1000;const callbacks=new Map();
globalThis.requestAnimationFrame=fn=>{const id=next++;callbacks.set(id,fn);return id};
globalThis.cancelAnimationFrame=id=>callbacks.delete(id);
function step(dt=130){now+=dt;const current=[...callbacks.values()];callbacks.clear();for(const fn of current)fn(now)}
function steps(n,dt=130){for(let i=0;i<n;i++)step(dt)}
const pause=ms=>new Promise(r=>setTimeout(r,ms));
function context(){return{fillStyle:'',strokeStyle:'',font:'',textAlign:'',textBaseline:'',lineWidth:1,filter:'',fillRect(){},strokeRect(){},fillText(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},fill(){},stroke(){},drawImage(){},createImageData(w,h){return{data:new Uint8ClampedArray(w*h*4)}},putImageData(){},createRadialGradient(){return{addColorStop(){}}}}}
win.HTMLCanvasElement.prototype.getContext=function(kind){return kind==='2d'?context():null};
win.HTMLCanvasElement.prototype.toDataURL=()=> 'data:image/png;base64,AAAA';
win.HTMLCanvasElement.prototype.toBlob=fn=>fn(new win.Blob(['image'],{type:'image/png'}));
let mediaPlays=0;win.HTMLMediaElement.prototype.pause=function(){};win.HTMLMediaElement.prototype.play=function(){assert(this.isConnected&&!this.closest('[hidden]'),'all campaign clips play only from visible attached native video');assert(this.muted&&this.playsInline);mediaPlays++;return Promise.resolve()};win.HTMLMediaElement.prototype.load=function(){};
globalThis.Image=class{constructor(){this.naturalWidth=320;this.naturalHeight=240;}set src(v){this._src=v}get src(){return this._src}};
const server=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'});
const click=s=>{const el=document.querySelector(s);assert(el,s);el.click()};
const visible=s=>{const el=document.querySelector(s);return !!el&&!el.hidden&&!el.closest('[hidden]')};
const change=(s,value)=>{const e=document.querySelector(s);assert(e,s);e.value=value;e.dispatchEvent(new win.Event('change',{bubbles:true}))};
let stopped=0,muted=false,renders=0,liveScene=null,lastWalk=null,motionCamera=null,liveState=null;
try{
 const {startDrone}=await server.ssrLoadModule('/assets/drone/world.js');
 const {createRapierCollisionAdapter}=await server.ssrLoadModule('/assets/drone/rapier-collision.js');let actualPhysicsQueries=0,physicsDisposals=0;
 const {buildScene}=await server.ssrLoadModule('/assets/drone/scene.js');
 const {DISTRICTS,CONTACT}=await server.ssrLoadModule('/assets/drone/flight.js');
 const {prepareWalkObstacles,pedestrianClear}=await server.ssrLoadModule('/assets/drone/pedestrian.js');
 const renderer=()=>({setSize(){},setPixelRatio(){},shadowMap:{},render(){renders++},dispose(){},forceContextLoss(){}});
 const runtime={forceLow:true,createPhysics:async()=>{const p=await createRapierCollisionAdapter(),sweep=p.sweep.bind(p),dispose=p.dispose.bind(p);return {...p,sweep(q){actualPhysicsQueries++;return sweep(q)},dispose(){physicsDisposals++;dispose()}}},createRenderer:renderer,createScene:(_r,t,l,low,opts)=>{const m=buildScene(null,t,l,low,opts),update=m.update;liveScene=m;m.update=(s,...rest)=>{liveState=s;lastWalk={...s};const result=update(s,...rest);if(motionCamera){m.camera.position.copy(motionCamera);m.camera.lookAt(motionCamera.x,motionCamera.y,motionCamera.z-1)}return result};return m},createAudio:()=>({radio(){},mute(v){muted=v},volume(){},visible(){},motor(){},ambient(){},effect(){},close(){}})};
 async function start(rt=runtime){
  let done=false,error=null,result;
  const p=startDrone({entry:document.querySelector('#entry'),onExit(){stopped++},runtime:rt}).then(v=>{done=true;result=v},e=>{done=true;error=e});
  for(let i=0;i<40&&!done;i++){await pause(0);step();}
  await Promise.race([p,pause(2000).then(()=>{if(!done)throw Error('startup hung')})]);
  if(error)throw error;assert.equal(typeof result,'function');return result;
 }

 const exit=await start();steps(15);if(visible('.sweep-label'))click('[data-skip-sweep]');steps(3);click('[data-start-explore]');steps(2);
 change('[data-district]','tech');click('[data-route]');assert(visible('.fast-travel'));click('[data-travel-skip]');steps(3);if(visible('.zone-cinematic'))click('[data-skip-zone]');steps(2);
 const full=()=>liveScene.scene.getObjectByName('Downtown boulevard authored architecture');
 for(let i=0;i<160&&!full();i++){await pause(50);steps(1)}
 const model=full();assert(model,'actual production Downtown load contains new atlas and relief');assert.equal(model.children.length,2);assert(model.parent.visible,'new street architecture visible from actual arrival');assert.equal(model.userData.bays,324);
 assert.equal(model.userData.retailFrontages,8);assert(model.userData.triangles<6000);
 const cross=liveScene.scene.getObjectByName('Downtown cross-street inhabited facade');assert(cross&&cross.parent.visible);assert.equal(cross.userData.frontages.length,6);assert.equal(cross.userData.displays,4);assert(cross.userData.triangles<6500);assert.equal(cross.children[0].material,model.children[0].material);assert.equal(cross.children[1].material,model.children[1].material);const editorial=[];cross.traverse(o=>{if(o.userData.streetEditorialCampaign)editorial.push(o)});assert.equal(editorial.length,4);assert(editorial.every(o=>!o.userData.campaignPoster&&o.material.map),'new visual displays not collectible duplicates');
 console.log('Cross street playable architecture',JSON.stringify(cross.userData));
 console.log('actual furniture plan',JSON.stringify(liveScene.downtownFurniturePlan));
 const furniture=()=>model.parent.userData.streetFurniture;for(let i=0;i<160&&!furniture();i++){await pause(60);steps(1)}
 const props=furniture();console.log('actual mounted furniture',JSON.stringify(props));assert(props&&!props.error&&props.sites.length>=2,'licensed props must physically mount in actual Downtown');assert(new Set(props.sites.map(s=>s.model)).size===2,'both licensed sources visible');assert(props.footingRays>=40);assert(props.sites.every(p=>p.walkClearance>=1.35));assert(props.draws<=6);
 for(const p of props.sites)assert(liveScene.colliders.some(c=>c.id===p.id&&c.kind==='licensed-street-furniture'));
 const curb=()=>model.parent.userData.curbTrees;for(let i=0;i<160&&!curb();i++){await pause(60);steps(1)}
 const trees=curb();assert(trees&&!trees.error&&trees.trees>=4,'surveyed neem row physically mounts: '+JSON.stringify(trees));assert(trees.sites.every(p=>p.walkClearance>=1.35));assert(trees.footingRays>=64);assert(trees.triangles<52000);assert(trees.draws<=7);const neem=liveScene.scene.getObjectByName('Downtown surveyed neem row');assert(neem&&neem.children.every(o=>o.isInstancedMesh));
 for(const p of trees.sites){assert(liveScene.colliders.some(c=>c.id===p.id&&c.kind==='surveyed-curb-tree'));const solids=prepareWalkObstacles(liveScene.colliders.filter(c=>c.kind==='surveyed-curb-tree'));assert(!pedestrianClear({x:p.x,y:p.y+.025,z:p.z},solids),'actual trunk must block walking');assert(pedestrianClear({x:103.3,y:p.y+.025,z:p.z},solids),'clear adjacent walking corridor')}
 console.log('Actual surveyed Downtown tree row',JSON.stringify(trees));
 const ambient=liveScene.cityLife.groups.get('tech'),walks=ambient?.userData.downtownAmbientRoutes;assert(walks&&walks.length===2,'both existing Low ambient walkers move to surveyed routes: '+JSON.stringify(walks));const walkerMeshes=ambient.children.filter(o=>o.userData.downtownAmbientRoute);assert.equal(walkerMeshes.length,2);assert(walks.every(r=>r.samples.length>=9&&r.walkClearance>=.57));for(const r of walks){const w=walkerMeshes.find(o=>o.userData.downtownAmbientRoute===r.id);assert(w);assert(Math.abs(w.position.y-r.y-.025)<.14,'actual paver contact');}console.log('Existing Downtown walkers on actual pavement',JSON.stringify(walks.map(({id,axis,half,walkClearance,samples})=>({id,axis,half,walkClearance,probes:samples.length}))));
 const originalHost=model.parent.getObjectByName('original-downtown-glb-host'),surfaces=[];originalHost.traverse(o=>{if(o.userData.downtownSharedSurface)surfaces.push(o)});assert.deepEqual(new Set(surfaces.map(o=>o.userData.downtownSharedSurface)),new Set(['road','paving']));for(const o of surfaces){assert(o.geometry.attributes.uv?.count===o.geometry.attributes.position.count);if(o.userData.downtownSharedSurface==='road')assert.equal(o.material,liveScene.roadMaterial.material);else assert.equal(o.material,liveScene.pavingMaterial)}
 const physical=prepareWalkObstacles(liveScene.colliders.filter(c=>c.kind==='licensed-street-furniture'));for(const p of props.sites){assert(!pedestrianClear({x:p.x,y:p.y+.025,z:p.z},physical),'cannot walk through actual furniture');assert(pedestrianClear({x:103.3,y:p.y+.025,z:p.z},physical),'unobstructed adjacent pedestrian strip');}
 const nativeRoot=liveScene.scene.getObjectByName('Poly Haven Downtown street furniture');assert(nativeRoot&&nativeRoot.children.every(o=>o.isInstancedMesh));
 liveScene.setGraphics('high');assert(nativeRoot.children.every(o=>!!o.material.map&&o.material.normalMap));liveScene.setGraphics('low');assert(nativeRoot.children.every(o=>!!o.material.map&&!o.material.normalMap));
 // Player arrives at existing project pad; all navigation and portfolio panels
 // use the unchanged real route. No geometry/scene teleport fixtures.
 assert(visible('[data-land]'));click('[data-land]');steps(20);assert(visible('.flight-panel'));assert(document.querySelector('#flight-panel-title').textContent.includes('Downtown'));
 click('[data-takeoff]');steps(15);assert(!visible('.flight-panel'));
 click('[data-walk]');steps(3);assert(document.querySelector('.drone-interface').classList.contains('air-walking'));
 const before={...lastWalk};function key(type,k){document.querySelector('.flight-canvas').dispatchEvent(new win.KeyboardEvent(type,{key:k,bubbles:true}))}
 key('keydown','w');steps(10);key('keyup','w');steps(2);const walkDisplacement=Math.hypot(lastWalk.x-before.x,lastWalk.z-before.z);assert(walkDisplacement>.1,'actual player walks after Downtown landing');
 // Drive the real resident update loop near one surveyed sidewalk, with a
 // synthetic CPU camera-independent viewer (not a claim of another user trip).
 const observed=walks[0],person=walkerMeshes.find(o=>o.userData.downtownAmbientRoute===observed.id),initial=person.position.clone(),timeStart=now/1000+20;let moved=0;
 for(let i=0;i<34;i++){liveScene.cityLife.update({...lastWalk,x:observed.x,z:observed.z+2.5,y:observed.y+.025,walking:true,rideMode:'walk'},timeStart+i*.18,{quality:'low',heightAboveGround:0});const pos=person.position;assert(Math.abs(pos.y-observed.y-.025)<.14);assert(Math.abs(pos.z-90-observed.z)<.11||observed.axis==='z');moved=Math.max(moved,Math.hypot(pos.x-initial.x,pos.z-initial.z));}
 assert(moved>.15,'actual surveyed ambient walker moves along physical path');console.log('Actual ambient path movement',moved);
 click('[data-walk]');steps(2);
 click('[data-reset]');steps(3);assert(lastWalk.z>-20);exit();assert.equal(stopped,1);
 console.log(JSON.stringify({entry:'Actual CPU DOM + Three game scene',facades:model.userData.sections.length,bays:model.userData.bays,triangles:model.userData.triangles,actualRenders:renders,actualPhysicsQueries,furniture:props,walkDisplacement,reset:true,exit:true}));
}finally{await server.close();await win.happyDOM.close()}
