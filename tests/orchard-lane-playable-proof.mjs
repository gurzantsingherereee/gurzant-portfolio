// Actual entry fallback and live world DOM/Three CPU scene at emulated iPhone
// landscape/portrait or desktop cadence (--desktop). Renderer is an instrumented
// CPU double; ideal RAF timestamps test scheduling, not GPU or device FPS.
import assert from 'node:assert/strict';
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
 const {startDrone}=await server.ssrLoadModule('/assets/drone/world.js'),{buildScene}=await server.ssrLoadModule('/assets/drone/scene.js');
 const rendererStats={r:0,w:0,h:0,renders:0,maxNear:0,scene:null};let lastState=null;
 const renderer={setPixelRatio(v){rendererStats.r=v},setSize(w,h){rendererStats.w=w;rendererStats.h=h},shadowMap:{},render(scene,cam){rendererStats.renders++;rendererStats.scene=scene;rendererStats.maxNear=Math.max(rendererStats.maxNear,cam.near)},dispose(){},forceContextLoss(){}};
 const audio={radio(){},mute(){},volume(){},visible(){},motor(){},ambient(){},effect(){},close(){}};
 let done=false,initError;const launched=startDrone({entry:q('#entry'),onExit:()=>{},runtime:{forceLow:true,skipStartHub:true,createRenderer:()=>renderer,createAudio:()=>audio}}).then(v=>{stop=v;done=true},e=>{initError=e;done=true});
 const startupDeadline=Date.now()+240000;while(!done&&Date.now()<startupDeadline){await sleep(10);if(q('[data-skip-launch]')&&!q('[data-skip-launch]').disabled)q('[data-skip-launch]').click();step()}
 assert(done,'startup timeout');await launched;if(initError)throw initError;assert.equal(typeof stop,'function');
 const overlay=q('.drone-interface');assert(overlay);assert.equal(overlay.style.getPropertyValue('--flight-vp-width'),'812px');assert.equal(overlay.style.getPropertyValue('--flight-vp-left'),'47px');assert.equal(doc.body.style.position,'fixed');assert.equal(rendererStats.w,812);assert.equal(rendererStats.h,375);if(desktop){assert(rendererStats.r<=1);assert(812*375*rendererStats.r**2<=750001)}else{assert(rendererStats.r<.88);assert(812*375*rendererStats.r**2<=250001)}assert.equal(renderer.shadowMap.enabled,false);
 for(let i=0;i<22;i++)step();if(q('[data-skip-sweep]')&&!q('.sweep-label').hidden)q('[data-skip-sweep]').click();if(q('[data-skip-zone]')&&!q('.zone-cinematic').hidden)q('[data-skip-zone]').click();


 // Optional existing same-world Places flight sets the initial test position.
 // Thereafter actual keyboard/car/walk controls use the real local road and
 // public market pathway; no other travel transition or private state mutation.
 const state=()=>{const txt=q('[data-air-debug]').textContent,m=txt.match(/XYZ ([-\d.]+) \/ ([-\d.]+) \/ ([-\d.]+)/);return {x:Number(m?.[1]),y:Number(m?.[2]),z:Number(m?.[3]),rideMode:q('.drone-interface').dataset.playerMode};};
 click('[data-menu]');click('[data-places]');click('[data-place=sylvan-riverbank-town]');if(!q('[data-travel-skip]').hidden)click('[data-travel-skip]');for(let i=0;i<20;i++)step(130);const arrived=state();assert(Math.abs(arrived.x+23100)<2&&Math.abs(arrived.z+8090)<2,JSON.stringify(arrived));
 const marker=q('[data-map-site="sylvan-riverbank-town-orchard-lane"]');assert(marker&&marker.getAttribute('data-planned')==='false');assert.equal(doc.querySelectorAll('[data-map-site="sylvan-riverbank-town-orchard-lane"]').length,1);
 const mapped=[...doc.querySelectorAll('[data-map-physical-road]')].filter(n=>{const p=n.getAttribute('points').split(' ').map(s=>s.split(',').map(Number));return p.every(([x,z])=>x>=-20870.05&&x<=-20729.95&&z>=-8120.05&&z<=-8019.95)&&p.some(([x,z])=>z<-8040);});assert.equal(mapped.length,9,'all actual Orchard Lane streets appear on map');assert(!q('[data-place="sylvan-riverbank-town-orchard-lane"]'),'no new teleport destination');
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
 // Use only the public drone controls to fly 2.5km from the existing
 // Sylvan village. No private coordinate writes or new Places teleport.
 down('e');for(let i=0;i<550&&state().y<320;i++)step(130);up('e');for(let i=0;i<10;i++)step(130);assert(state().y>250,JSON.stringify(state()));
 const dest={x:-20870,z:-8120},desired=()=>Math.atan2(dest.x-state().x,-(dest.z-state().z))*180/Math.PI;
 turn(desired());down('w');down('shift');for(let i=0;i<1500&&state().x<dest.x-180;i++){let e=diff(desired(),heading());if(Math.abs(e)>2.5){const k=e>0?'d':'a';down(k);step(1000/target+.5);up(k);}else step(130);}up('shift');
 for(let i=0;i<600&&Math.hypot(state().x-dest.x,state().z-dest.z)>14;i++){let e=diff(desired(),heading());if(Math.abs(e)>3){const k=e>0?'d':'a';down(k);step(1000/target+.5);up(k);}else step(130);if(state().x>dest.x+6)break;}up('w');for(let i=0;i<18;i++)step(130);const fly=state();console.log('same-world flight to actual Orchard Lane',JSON.stringify({arrived,fly}));assert(Math.hypot(fly.x-dest.x,fly.z-dest.z)<48,JSON.stringify(fly));
 const village=rendererStats.scene.getObjectByName('AIR actual Orchard Lane Cooperative');assert(village);let loaded=false;for(let i=0;i<120&&!loaded;i++){await sleep(30);step(130);village.traverse(o=>{if(o.isInstancedMesh&&o.name.includes('House_'))loaded=true});}assert(loaded,'original licensed village meshes loaded');
 // Descend above the physical access street before changing to ground mode.
 down('q');for(let i=0;i<500&&state().y>120;i++)step(130);up('q');for(let i=0;i<10;i++)step(130);
 click('[data-menu]');click('[data-walk]');for(let i=0;i<10;i++)step(130);assert.equal(state().rideMode,'walk');const land=state();assert(Math.hypot(land.x-dest.x,land.z-dest.z)<55,JSON.stringify(land));
 function travelWalk(x,z,h){turn(h);let i=0;const initial=state();down('w');while(i++<900&&Math.hypot(state().x-x,state().z-z)>2){const p=state(),desired=Math.atan2(x-p.x,-(z-p.z))*180/Math.PI,error=diff(desired,heading());if(Math.abs(error)>3){const k=error>0?'d':'a';down(k);step(1000/target+.5);up(k);}else step(130);}up('w');for(let j=0;j<6;j++)step(130);const end=state();assert(Math.hypot(end.x-x,end.z-z)<5,JSON.stringify({initial,end,x,z,heading:heading()}));return end;}
 const junction=travelWalk(-20870,-8120,0),second=travelWalk(-20816,-8120,90),market=travelWalk(-20816,-8102,180);assert(village.children.length>0);for(let i=0;i<50&&q('[data-interact]').hidden;i++){await sleep(20);step(130);}assert(q('[data-interact]')&&!q('[data-interact]').hidden,'actual cooperative prompt');assert(/cooperative/i.test(q('[data-context-label]').textContent),q('[data-context-label]').textContent);if(desktop){down('e');step(130);up('e');}else click('[data-interact]');for(let i=0;i<5;i++)step(130);assert(q('[data-dialog]').textContent.includes('Orchard Lane produce cooperative'),q('[data-dialog]').textContent);down('Escape');step(130);up('Escape');
 console.log('actual public Orchard Lane walk',JSON.stringify({land,junction,second,market}));
 click('[data-menu]');click('[data-reset]');for(let i=0;i<8;i++)step(130);assert.equal(state().rideMode,'drone');click('.flight-quick [data-exit]');stop=null;assert(!q('.drone-interface'));
 console.log(JSON.stringify({status:'actual public same-world Orchard Lane flight/walk PASS',test:'CPU renderer double only, no physical hardware FPS claim',arrived,fly,land,junction,second,market,mapRoads:mapped.length,reset:true,exit:true}));
}finally{stop?.();await server.close();win.happyDOM.cancelAsync();}
