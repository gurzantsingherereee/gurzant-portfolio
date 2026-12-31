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
 const {createAuthoredCityLookup}=await server.ssrLoadModule('/assets/drone/authored-city-lookup.js');
 const {DISTRICTS,CONTACT}=await server.ssrLoadModule('/assets/drone/flight.js');
 const targetNames=new Set(['old-bazaar-original-art','coastal-downtown-stage1','original-downtown-glb-host']);
 let gameplayQueries=0,measuring=false,measureQueries=0;const measurements=[];
 function instrument(scene){const prior=scene.getObjectByName;scene.getObjectByName=function(name){if(targetNames.has(name)){if(measuring)measureQueries++;else gameplayQueries++;}return prior.call(this,name)};}
 function compareLookups(scene,stage){
  // Frozen real assembled scene during each synchronous pair; no extra
  // geometry, fixture nodes, renderer passes or asynchronous decode variation.
  const bazaar=scene.children.find(o=>o.name==='old-bazaar-original-art'),downtown=scene.children.find(o=>o.name==='coastal-downtown-stage1'),owned=createAuthoredCityLookup(scene,{bazaar:()=>bazaar,downtown:()=>downtown}),legacy=createAuthoredCityLookup(scene);
  const keys=['bazaar','downtown','downtownHost'];let objects=0;scene.traverse(()=>objects++);
  const expected=keys.map(k=>legacy[k]());const run=lookup=>{
   const t=performance.now(),before=measureQueries;let refs=0;
   for(let i=0;i<320;i++)for(let j=0;j<keys.length;j++){
    const node=lookup[keys[j]]();assert(node===expected[j],stage+' lookup object parity');if(node)refs++;
   }
   return {ms:performance.now()-t,globalQueries:measureQueries-before,refs};
  };
  // First parity sample was deliberately made by this test, not runtime.
  gameplayQueries-=3;measuring=true;try{
   const before=[],after=[];for(let n=0;n<3;n++){
    // Alternate order for warmup/order effects on the exact same scene graph.
    if(n%2){after.push(run(owned));before.push(run(legacy));}
    else{before.push(run(legacy));after.push(run(owned));}
   }
   assert(before.every(o=>o.globalQueries===960));assert(after.every(o=>o.globalQueries===0));assert(before.every((o,i)=>o.refs===after[i].refs));
   const median=a=>a.map(o=>o.ms).sort((a,b)=>a-b)[1],row={stage,objects,ownerMounted:[!!bazaar,!!downtown],hostMounted:!!expected[2],before,after,beforeMedianMs:median(before),afterMedianMs:median(after)};
   measurements.push(row);console.log(JSON.stringify(row));
  }finally{measuring=false;}
 }
 const renderer=()=>({setSize(){},setPixelRatio(){},shadowMap:{},render(){renders++},dispose(){},forceContextLoss(){}});
 const runtime={forceLow:true,createPhysics:async()=>{const p=await createRapierCollisionAdapter(),sweep=p.sweep.bind(p),dispose=p.dispose.bind(p);return {...p,sweep(q){actualPhysicsQueries++;return sweep(q)},dispose(){physicsDisposals++;dispose()}}},createRenderer:renderer,createScene:(_r,t,l,low,opts)=>{const m=buildScene(null,t,l,low,opts),update=m.update;liveScene=m;instrument(m.scene);compareLookups(m.scene,'cold assembled city before streamed owners');m.update=(s,...rest)=>{liveState=s;lastWalk={...s};const result=update(s,...rest);if(motionCamera){m.camera.position.copy(motionCamera);m.camera.lookAt(motionCamera.x,motionCamera.y,motionCamera.z-1)}return result};return m},createAudio:()=>({radio(){},mute(v){muted=v},volume(){},visible(){},motor(){},ambient(){},effect(){},close(){}})};
 async function start(rt=runtime){
  let done=false,error=null,result;
  const p=startDrone({entry:document.querySelector('#entry'),onExit(){stopped++},runtime:rt}).then(v=>{done=true;result=v},e=>{done=true;error=e});
  const deadline=Date.now()+240000;while(!done&&Date.now()<deadline){await pause(10);const skip=document.querySelector('[data-skip-launch]');if(skip&&!skip.disabled)skip.click();step();}
  assert(done,'actual public startup timeout');await p;
  if(error)throw error;assert.equal(typeof result,'function');return result;
 }

 const exit=await start();steps(15);if(visible('.sweep-label'))click('[data-skip-sweep]');steps(3);click('[data-start-explore]');steps(2);
 change('[data-district]','tech');click('[data-route]');assert(visible('.fast-travel'));click('[data-travel-skip]');steps(3);if(visible('.zone-cinematic'))click('[data-skip-zone]');steps(2);
 compareLookups(liveScene.scene,'actual Downtown arrival before model settled');
 const full=()=>liveScene.scene.getObjectByName('Downtown boulevard authored architecture');
 for(let i=0;i<160&&!full();i++){await pause(50);steps(1)}
 const model=full();assert(model,'actual production Downtown load contains new atlas and relief');assert.equal(model.children.length,2);assert(model.parent.visible,'new street architecture visible from actual arrival');assert.equal(model.userData.bays,324);
 assert.equal(model.userData.retailFrontages,8);assert(model.userData.triangles<6000);
 for(let i=0;i<20;i++)steps(1);compareLookups(liveScene.scene,'actual Downtown host mounted');
 const host=liveScene.scene.children.find(o=>o.name==='coastal-downtown-stage1')?.children.find(o=>o.name==='original-downtown-glb-host');assert(host,'actual decoded owned GLB host');
 const routes=liveScene.cityLife.groups.get('tech')?.userData.downtownAmbientRoutes;assert(Array.isArray(routes),'existing ambient plan still resolved after decode');
 assert(liveScene.cityLife.roadSurface.count>0);
 console.log(JSON.stringify({actualMountedHost:host.name,actualAmbientRoutes:routes.length,actualRoadTriangleIndexCount:liveScene.cityLife.roadSurface.count,measuredGameplayWholeSceneQueries:gameplayQueries}));
 // Player arrives at existing project pad; all navigation and portfolio panels
 // use the unchanged real route. No geometry/scene teleport fixtures.
 assert(visible('[data-land]'));click('[data-land]');steps(20);assert(visible('.flight-panel'));assert(document.querySelector('#flight-panel-title').textContent.includes('Downtown'));
 click('[data-takeoff]');steps(15);assert(!visible('.flight-panel'));
 click('[data-walk]');steps(3);assert(document.querySelector('.drone-interface').classList.contains('air-walking'));
 const before={...lastWalk};function key(type,k){document.querySelector('.flight-canvas').dispatchEvent(new win.KeyboardEvent(type,{key:k,bubbles:true}))}
 key('keydown','w');steps(10);key('keyup','w');steps(2);const walkDisplacement=Math.hypot(lastWalk.x-before.x,lastWalk.z-before.z);assert(walkDisplacement>.1,'actual player walks after Downtown landing');
 click('[data-walk]');steps(2);
 click('[data-reset]');steps(3);assert(lastWalk.z>-20);exit();assert.equal(stopped,1);
 assert.equal(gameplayQueries,0,'real game used owner-scoped lookup across entry, travel, host decode, landing, walking and reset');
 console.log(JSON.stringify({measuredGameplayWholeSceneQueries:gameplayQueries,measurements:measurements.map(r=>({stage:r.stage,beforeMedianMs:r.beforeMedianMs,afterMedianMs:r.afterMedianMs})),entry:'Actual CPU DOM + Three game scene',facades:model.userData.sections.length,bays:model.userData.bays,triangles:model.userData.triangles,actualRenders:renders,actualPhysicsQueries,walkDisplacement,reset:true,exit:true}));
}finally{await server.close();await win.happyDOM.close()}
