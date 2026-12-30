// Actual entry fallback and live world DOM/Three CPU scene at emulated iPhone
// landscape/portrait or desktop cadence (--desktop). Renderer is an instrumented
// CPU double; ideal RAF timestamps test scheduling, not GPU or device FPS.
import assert from 'node:assert/strict';
import * as T from 'three';
import {Window} from 'happy-dom';
import {createServer} from 'vite';
import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';
installGLTFTestTransport();
const desktop=process.argv.includes('--desktop'),target=desktop?60:30;
const win=new Window({url:'https://air.test/?debug=1'}),doc=win.document;
for(const [k,v] of Object.entries({window:win,document:doc,navigator:win.navigator,matchMedia:q=>({matches:!desktop&&q.includes('pointer'),addEventListener(){},removeEventListener(){}}),localStorage:win.localStorage}))Object.defineProperty(globalThis,k,{value:v,configurable:true,writable:true});
Object.defineProperty(doc,'hidden',{value:false,writable:true,configurable:true});
Object.defineProperty(win.navigator,'maxTouchPoints',{value:desktop?0:5,configurable:true});
Object.defineProperty(win,'devicePixelRatio',{value:3,configurable:true});
const vv=new win.EventTarget();Object.assign(vv,{width:812,height:375,offsetLeft:47,offsetTop:0});Object.defineProperty(win,'visualViewport',{value:vv,configurable:true});
doc.head.innerHTML='<meta name="viewport" content="width=device-width, initial-scale=1">';
doc.body.innerHTML='<main><button data-drone-entry id="entry">Fly drone mode</button><p id="drone-entry-status"></p></main>';
const grad=()=>({addColorStop(){}}),ctx=new Proxy({createImageData(w,h){return{data:new Uint8ClampedArray(w*h*4)}},createRadialGradient:grad,createLinearGradient:grad,measureText:t=>({width:String(t).length*12})},{get:(o,k)=>k in o?o[k]:()=>{}});
win.HTMLCanvasElement.prototype.getContext=function(t){return t==='2d'?ctx:null};
win.HTMLMediaElement.prototype.pause=function(){};win.HTMLMediaElement.prototype.play=()=>Promise.resolve();win.HTMLMediaElement.prototype.load=function(){};
globalThis.Image=class{constructor(){this.naturalWidth=512;this.naturalHeight=512}set src(v){this._src=v}get src(){return this._src}};
let next=1,now=1000;const callbacks=new Map();globalThis.requestAnimationFrame=cb=>{const id=next++;callbacks.set(id,cb);return id};globalThis.cancelAnimationFrame=id=>callbacks.delete(id);
function step(dt=130){now+=dt;const queue=[...callbacks.values()];callbacks.clear();for(const cb of queue)cb(now)}
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms)),q=s=>doc.querySelector(s),click=s=>{assert(q(s),s);q(s).click()};
const server=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'});
let stop;
try{
 // The real public entry handler must fail back to portfolio without loading
 // the flight if the real browser lacks WebGL. This reproduces the observed cloud result.
 await server.ssrLoadModule('/assets/drone/entry.js');click('[data-drone-entry]');
 // Under concurrent CPU proof load, the two intentional entry/fade timers may
 // run later than their combined nominal 1830ms. Wait for actual readiness.
 const fallbackDeadline=Date.now()+8000;
 while(q('[data-drone-entry]').disabled&&Date.now()<fallbackDeadline)await sleep(50);
 assert(q('#drone-entry-status').textContent.includes('WebGL 2 is unavailable'));assert(!q('.drone-interface'));assert(!q('[data-drone-entry]').disabled);
 // CPU renderer double enables real human asset loading only after the entry fallback check.
 if(process.argv.includes('--npc')||process.argv.includes('--inner'))globalThis.WebGL2RenderingContext=class{};
 const {startDrone}=await server.ssrLoadModule('/assets/drone/world.js'),{buildScene}=await server.ssrLoadModule('/assets/drone/scene.js');
 const rendererStats={r:0,w:0,h:0,renders:0,maxNear:0,scene:null};let lastState=null;
 const renderer={setPixelRatio(v){rendererStats.r=v},setSize(w,h){rendererStats.w=w;rendererStats.h=h},shadowMap:{},render(scene,cam){rendererStats.renders++;rendererStats.scene=scene;rendererStats.maxNear=Math.max(rendererStats.maxNear,cam.near)},dispose(){},forceContextLoss(){}};
 const audio={radio(){},mute(){},volume(){},visible(){},motor(){},ambient(){},effect(){},close(){}};
 let done=false,initError;const launched=startDrone({entry:q('#entry'),onExit:()=>{},runtime:{forceLow:true,skipStartHub:true,createRenderer:()=>renderer,createAudio:()=>audio}}).then(v=>{stop=v;done=true},e=>{initError=e;done=true});
 for(let i=0;i<80&&!done;i++){await sleep(0);if(q('[data-skip-launch]')&&!q('[data-skip-launch]').disabled)q('[data-skip-launch]').click();step()}
 await launched;if(initError)throw initError;assert.equal(typeof stop,'function');
 const overlay=q('.drone-interface');assert(overlay);assert.equal(overlay.style.getPropertyValue('--flight-vp-width'),'812px');assert.equal(overlay.style.getPropertyValue('--flight-vp-left'),'47px');assert.equal(doc.body.style.position,'fixed');assert.equal(rendererStats.w,812);assert.equal(rendererStats.h,375);if(desktop){assert(rendererStats.r<=1);assert(812*375*rendererStats.r**2<=750001)}else{assert(rendererStats.r<.88);assert(812*375*rendererStats.r**2<=250001)}assert.equal(renderer.shadowMap.enabled,false);
 for(let i=0;i<22;i++)step();if(q('[data-skip-sweep]')&&!q('.sweep-label').hidden)q('[data-skip-sweep]').click();if(q('[data-skip-zone]')&&!q('.zone-cinematic').hidden)q('[data-skip-zone]').click();


 // Optional existing same-world Places flight sets the initial test position.
 // Thereafter actual keyboard/car/walk controls use the real local road and
 // public market pathway; no other travel transition or private state mutation.
 const state=()=>{const txt=q('[data-air-debug]').textContent,m=txt.match(/XYZ ([-\d.]+) \/ ([-\d.]+) \/ ([-\d.]+)/);return {x:Number(m?.[1]),y:Number(m?.[2]),z:Number(m?.[3]),rideMode:q('.drone-interface').dataset.playerMode};};
 click('[data-menu]');click('[data-places]');click('[data-place=sylvan-riverbank-town]');if(!q('[data-travel-skip]').hidden)click('[data-travel-skip]');for(let i=0;i<20;i++)step(130);const arrived=state();assert(Math.abs(arrived.x+23100)<2&&Math.abs(arrived.z+8090)<2,JSON.stringify(arrived));
 const down=k=>q('.flight-canvas').dispatchEvent(new win.KeyboardEvent('keydown',{key:k,bubbles:true})),up=k=>q('.flight-canvas').dispatchEvent(new win.KeyboardEvent('keyup',{key:k,bubbles:true}));
 const heading=()=>Number(q('[data-regional-player]').getAttribute('transform').match(/rotate\(([-\d.]+)\)/)?.[1]),diff=(target,h)=>((target-h+540)%360)-180;
 // Input is sampled on accepted render/simulation ticks. A 17ms press
 // between two lagged 30Hz frames is released before the game can consume
 // it. Hold across the actual device cadence and assert a draw occurred
 // while down; then allow the public minimap's >130ms update deadline.
 function turn(targetHeading){
  let h=heading();const turnFrame=1000/target+.5;
  for(let i=0;i<250&&Math.abs(diff(targetHeading,h))>1.2;i++){
   const old=diff(targetHeading,h),key=old>0?'d':'a',draws=rendererStats.renders;
   down(key);step(turnFrame);up(key);assert(rendererStats.renders>draws,'turn input must span an accepted simulation frame');
   step(150);h=heading();const error=diff(targetHeading,h);
   // At 30Hz yaw is quantized to two 60Hz fixed substeps. Once the target
   // is crossed inside the original 3.5-degree assertion, stop oscillating.
   if(old*error<0&&Math.abs(error)<3.5)break;
  }
  assert(Math.abs(diff(targetHeading,h))<3.5,'heading '+h+' target '+targetHeading);
 }
 const village=rendererStats.scene.getObjectByName('AIR actual Sylvan Riverside');assert(village&&village.children.length>0);let detailed=false;for(let i=0;i<120&&!detailed;i++){await sleep(30);step(130);village.traverse(o=>{if(o.isInstancedMesh&&o.name.includes('House_'))detailed=true});}assert(detailed,'original detailed exterior meshes loaded');
 if(process.argv.includes('--npc')){
  // Actual player switches to walk in this same world, locates an actually
  // loaded skeletal actor, approaches by keyboard movement and presses E.
  click('[data-menu]');click('[data-walk]');for(let i=0;i<12;i++)step(130);
  assert.equal(state().rideMode,'walk');
  const group=rendererStats.scene.getObjectByName('Sylvan Riverside licensed animated pedestrians');assert(group);
  function targets(){return group.children.filter(o=>o.visible&&o.userData.character?.realMesh?.parent).map(obj=>({obj,pos:obj.getWorldPosition(new T.Vector3())}));}
  const end=Date.now()+30000;
  while(!targets().length&&Date.now()<end){await sleep(60);step(130)}
  assert(targets().length,'actual licensed NPC loads at a reachable pavement');
  const origin=state();let approach=0;
  for(let j=0;j<100;j++){
   await sleep(20);step(130);const shown=q('[data-interact]');
   if(!shown.hidden&&shown.dataset.kind==='npc')break;
   const p=state(),rows=targets().sort((a,b)=>Math.hypot(a.pos.x-p.x,a.pos.z-p.z)-Math.hypot(b.pos.x-p.x,b.pos.z-p.z));if(!rows.length){await sleep(100);continue;}
   const t=rows[0].pos,dx=t.x-p.x,dz=t.z-p.z,d=Math.hypot(dx,dz),h=(Math.atan2(dx,-dz)*180/Math.PI+360)%360;
   turn(h);down('w');for(let k=0;k<Math.min(9,Math.max(2,Math.ceil((d-2.8)/.36)));k++)step(130);up('w');for(let k=0;k<7;k++)step(130);
   const now=state();approach+=Math.hypot(now.x-p.x,now.z-p.z);
  }
  const prompt=q('[data-interact]');assert(!prompt.hidden&&prompt.dataset.kind==='npc',JSON.stringify({p:state(),prompt:prompt.textContent,npcs:targets().map(t=>t.pos)}));
  const label=prompt.textContent;down('e');step(130);up('e');for(let i=0;i<4;i++)step(130);
  assert(!q('[data-dialog]').hidden&&/Game fiction/.test(q('[data-dialog]').textContent),q('[data-dialog]').textContent);
  const dialogue=q('[data-dialog]').textContent;down('Escape');step(130);up('Escape');
  click('[data-menu]');click('[data-reset]');for(let i=0;i<8;i++)step(130);assert.equal(state().rideMode,'drone');click('.flight-quick [data-exit]');stop=null;assert(!q('.drone-interface'));
  console.log(JSON.stringify({status:'actual public Sylvan NPC interaction PASS',origin,approach,label,dialogue,reset:true,exit:true,test:'CPU renderer double; keyboard controls and real rig, no device FPS claim'}));
 }else{
 // The expanded high street is reached physically from the original Places
 // arrival via the already connected east junction—never a new teleport.
 const inner=process.argv.includes('--inner');
 // Traffic now follows physical left-hand lanes. Walk the actual 1.8m
 // lateral separation before spawning a car, rather than driving head-on
 // down the centreline that was empty in the previous release.
 click('[data-menu]');click('[data-walk]');for(let i=0;i<10;i++)step(130);assert.equal(state().rideMode,'walk');
 for(let i=0;i<18&&Math.abs(state().z+8091.8)>.30;i++){
  const d=-8091.8-state().z;turn(d<0?0:180);down('w');step(130);up('w');for(let k=0;k<7;k++)step(130);
 }
 assert(Math.abs(state().z+8091.8)<.6,'walked into actual left lane '+JSON.stringify(state()));
 turn(90);click('[data-menu]');click('[data-ride]');click('[data-ride-id=car]');for(let i=0;i<10;i++)step(130);assert.equal(state().rideMode,'car');
 const before=state(),trafficRoot=rendererStats.scene.getObjectByName('AIR physical regional traffic'),carTarget=inner?-23045:-23072;
 let heldW=false;
 // Real moving traffic: follow at safe distance, not hold throttle into a
 // slower preceding car. Still verify the complete physical distance.
 for(let i=0;i<(inner?420:240)&&state().x<carTarget;i++){
  const p=state(),ahead=trafficRoot?.children.some(o=>o.position.x>p.x&&o.position.x-p.x<9&&Math.abs(o.position.z-p.z)<1.3);
  if(!ahead&&!heldW){down('w');heldW=true}else if(ahead&&heldW){up('w');heldW=false}
  step(130);
 }
 if(heldW)up('w');for(let i=0;i<26;i++)step(130);const driven=state();assert(driven.x>before.x+(inner?48:25)&&driven.x<-23037&&Math.abs(driven.z+8090)<3.7,JSON.stringify({before,driven}));
 click('[data-menu]');click('[data-walk]');for(let i=0;i<10;i++)step(130);assert.equal(state().rideMode,'walk');const walkStart=state();
 function axis(key,target){for(let tries=0;tries<75;tries++){const p=state(),d=target-p[key];if(Math.abs(d)<1.1)return;turn(key==='x'?(d>0?90:270):(d>0?180:0));down('w');for(let j=0;j<Math.min(30,Math.max(1,Math.round(Math.abs(d)/.36)));j++)step(130);up('w');for(let j=0;j<7;j++)step(130);}assert(Math.abs(state()[key]-target)<1.2,JSON.stringify({key,target,actual:state()}));}
 if(inner){axis('x',-23040);axis('z',-8044);axis('x',-23056);axis('z',-8035.1);}else{axis('x',-23073);turn(180);down('w');for(let i=0;i<80&&state().z<-8079;i++)step(130);up('w');for(let i=0;i<8;i++)step(130);}
 const market=state();assert(Math.hypot(market.x+(inner?23056:23073),market.z+(inner?8035.1:8078))<3,JSON.stringify({walkStart,market}));
 assert(!q('[data-interact]').hidden);down('e');step(130);up('e');for(let i=0;i<4;i++)step(130);assert(!q('[data-dialog]').hidden);
 if(inner)assert(/Lunch counter/.test(q('[data-dialog]').textContent),q('[data-dialog]').textContent);
 down('Escape');step(130);up('Escape');
 click('[data-menu]');click('[data-reset]');for(let i=0;i<8;i++)step(130);assert.equal(state().rideMode,'drone');click('.flight-quick [data-exit]');stop=null;assert(!q('.drone-interface'));
 console.log(JSON.stringify({status:'actual public Sylvan Riverside entry / road / shop interaction PASS',test:'CPU renderer double only, no physical hardware FPS claim',inner,arrived,before,driven,walkStart,market,reset:true,exit:true}));
 }
}finally{stop?.();await server.close();win.happyDOM.cancelAsync();}
