// Actual entry fallback and live world DOM/Three CPU scene at emulated iPhone
// landscape/portrait or desktop cadence (--desktop). Renderer is an instrumented
// CPU double; ideal RAF timestamps test scheduling, not GPU or device FPS.
import assert from 'node:assert/strict';
import {Window} from 'happy-dom';
import {createServer} from 'vite';
import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';
installGLTFTestTransport();
const transport=globalThis.fetch;let photoRequests=0,photoBytes=0;
globalThis.fetch=async(input,opts)=>{const raw=typeof input==='string'?input:input.url;const response=await transport(input,opts);if(/\/assets\/drone\/cedar-real\/cedar-real\.glb\.bin(?:\?|$)/.test(raw)){photoRequests++;photoBytes+=Number(response.headers.get('content-length')||0)}return response};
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
 const {cedarPhotoPoolStats}=await server.ssrLoadModule('/assets/drone/cedar-real-style.js');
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
 const marker=q('[data-map-site="east-reach-workyard"]');assert(marker&&marker.getAttribute('data-planned')==='false','East Reach Works Quarter map must be actual');
 assert.equal(doc.querySelectorAll('[data-map-site="east-reach-workyard"]').length,1);
 const mapped=[...doc.querySelectorAll('[data-map-physical-road]')].filter(n=>{const p=n.getAttribute('points').split(' ').map(s=>s.split(',').map(Number));return p.every(([x,z])=>x>=76181.95&&x<=76392.05&&z>=-22936.05&&z<=-22783.95)&&p.some(([x,z])=>z>-22930);});assert.equal(mapped.length,14,'all actual East Reach Works Quarter road runs on map');
 const beforePool=cedarPhotoPoolStats(),requestsBefore=photoRequests,bytesBefore=photoBytes;
 click('[data-menu]');click('[data-places]');assert(!q('[data-place=east-reach-workyard]'),'no fake teleport');click('[data-place=east-reach-village]');if(!q('[data-travel-skip]').hidden)click('[data-travel-skip]');for(let i=0;i<20;i++)step(130);const arrived=state();assert(Math.abs(arrived.x-76288)<2&&Math.abs(arrived.z+23000)<2,JSON.stringify(arrived));
 // Actual overlapping public scene, not a fabricated placement. Both stream
 // holders must mount their original photographic models from one source.
 const collect=root=>{const meshes=[];root?.traverse(o=>{if(o.isInstancedMesh&&o.name.startsWith('east-photo-instance-'))meshes.push(o)});return meshes;};
 let oldMeshes=[],worksMeshes=[];const oldVillage=rendererStats.scene.getObjectByName('AIR actual East Reach roadside village'),works=rendererStats.scene.getObjectByName('AIR actual East Reach Works Quarter');assert(oldVillage&&works);
 for(let i=0;i<160&&(!oldMeshes.length||!worksMeshes.length||cedarPhotoPoolStats().refs!==2);i++){await sleep(25);step(130);oldMeshes=collect(oldVillage);worksMeshes=collect(works);}
 const overlap=cedarPhotoPoolStats();assert.equal(overlap.refs,2);assert(overlap.decoded&&!overlap.pending);assert.equal(photoRequests-requestsBefore,1);assert.equal(photoBytes-bytesBefore,1928134);
 assert(oldMeshes.length&&worksMeshes.length);const original=new Map(oldMeshes.map(o=>[o.geometry,o.material])),shared=worksMeshes.filter(o=>original.has(o.geometry));assert(shared.length>0&&shared.every(o=>o.material!==original.get(o.geometry)));
 const sharedGeometry=[...new Set(shared.map(o=>o.geometry))],retired=new Map(sharedGeometry.map(g=>[g,0]));for(const g of sharedGeometry)g.addEventListener('dispose',()=>retired.set(g,retired.get(g)+1));
 console.log('actual East Reach overlap photo pool',JSON.stringify({beforePool,overlap,requests:photoRequests-requestsBefore,bytes:photoBytes-bytesBefore,oldMeshes:oldMeshes.length,worksMeshes:worksMeshes.length,sharedGeometry:sharedGeometry.length}));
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
 // Use only the public drone controls to fly from the existing
 // East Reach village. No private coordinate writes or new Places teleport.
 down('e');for(let i=0;i<550&&state().y<185;i++)step(130);up('e');for(let i=0;i<10;i++)step(130);assert(state().y>170,JSON.stringify(state()));
 const dest={x:76248,z:-22905},desired=()=>Math.atan2(dest.x-state().x,-(dest.z-state().z))*180/Math.PI;
 turn(desired());down('w');for(let i=0;i<1800&&Math.hypot(state().x-dest.x,state().z-dest.z)>5;i++){let e=diff(desired(),heading());if(Math.abs(e)>2.5){const k=e>0?'d':'a';down(k);step(1000/target+.5);up(k);}else step(130);if(state().z>dest.z+6)break;}up('w');for(let i=0;i<18;i++)step(130);const fly=state();console.log('same-world flight to actual East Reach Works Quarter',JSON.stringify({arrived,fly}));assert(Math.hypot(fly.x-dest.x,fly.z-dest.z)<30,JSON.stringify(fly));
 const village=rendererStats.scene.getObjectByName('AIR actual East Reach Works Quarter');assert(village);let loaded=false;for(let i=0;i<120&&!loaded;i++){await sleep(30);step(130);village.traverse(o=>{if(o.isMesh&&o.name==='Works Quarter open canteen pavilion')loaded=true});}assert(loaded,'original workshop and canteen meshes loaded');
 // Descend above the physical access street before changing to ground mode.
 down('q');for(let i=0;i<500&&state().y>124;i++)step(130);up('q');for(let i=0;i<10;i++)step(130);
 click('[data-menu]');click('[data-walk]');for(let i=0;i<10;i++)step(130);assert.equal(state().rideMode,'walk');const land=state();assert(Math.hypot(land.x-dest.x,land.z-dest.z)<55,JSON.stringify(land));
 function travelWalk(x,z,h){turn(h);let i=0;const initial=state();down('w');while(i++<900&&Math.hypot(state().x-x,state().z-z)>2){const p=state(),desired=Math.atan2(x-p.x,-(z-p.z))*180/Math.PI,error=diff(desired,heading());if(Math.abs(error)>3){const k=error>0?'d':'a';down(k);step(1000/target+.5);up(k);}else step(130);}up('w');for(let j=0;j<6;j++)step(130);const end=state();assert(Math.hypot(end.x-x,end.z-z)<5,JSON.stringify({initial,end,x,z,heading:heading()}));return end;}
 const p0=state();const h0=Math.atan2(76248-p0.x,-(-22905-p0.z))*180/Math.PI;const junction=travelWalk(76248,-22905,h0),second=travelWalk(76288,-22905,90),market=travelWalk(76288,-22845,180);assert(village.children.length>0);assert(village.getObjectByName('Works Quarter original machine and textile workshops'),'actual detailed workshop geometry');
 console.log('actual public East Reach Works Quarter walk',JSON.stringify({land,junction,second,market}));for(let i=0;i<50&&q('[data-interact]').hidden;i++){await sleep(20);step(130);}assert(!q('[data-interact]').hidden);assert(/canteen/i.test(q('[data-context-label]').textContent),q('[data-context-label]').textContent);if(desktop){down('e');step(130);up('e');}else click('[data-interact]');for(let i=0;i<4;i++)step(130);assert(!q('[data-dialog]').hidden&&/workers’ canteen/i.test(q('[data-dialog]').textContent));down('Escape');step(130);up('Escape');
 assert.equal(cedarPhotoPoolStats().refs,2);assert.equal(photoRequests-requestsBefore,1);assert([...retired.values()].every(n=>n===0));
 click('[data-menu]');click('[data-reset]');for(let i=0;i<8;i++)step(130);assert.equal(state().rideMode,'drone');click('.flight-quick [data-exit]');stop=null;assert(!q('.drone-interface'));
 const released=cedarPhotoPoolStats();assert.equal(released.refs,0);assert(!released.pending&&!released.decoded);assert([...retired.values()].every(n=>n===1));assert.equal(released.releases,overlap.releases+1);
 console.log(JSON.stringify({status:'actual public same-world East Reach Works Quarter flight/walk PASS',photoPool:{beforePool,overlap,released,overlapRequests:photoRequests-requestsBefore,overlapBytes:photoBytes-bytesBefore,sharedGeometry:sharedGeometry.length,finalRetired:[...retired.values()].length},test:'CPU renderer double only, no physical hardware FPS claim',arrived,fly,land,junction,second,market,mapRoads:mapped.length,reset:true,exit:true}));
}finally{stop?.();await server.close();win.happyDOM.cancelAsync();}
