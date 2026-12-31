// Actual entry fallback and live world DOM/Three CPU scene at emulated iPhone
// landscape/portrait or desktop cadence (--desktop). Renderer is an instrumented
// CPU double; ideal RAF timestamps test scheduling, not GPU or device FPS.
import assert from 'node:assert/strict';
import {Window} from 'happy-dom';
import {createServer} from 'vite';
import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';
import {CAPITAL_NORTH_RIVER_BANK,CAPITAL_UPPER_POOL_BANK,CAPITAL_TRIBUTARY_POOL_BANK} from '../assets/drone/capital-river-swim.js';
import {upperPoint} from '../assets/drone/planning/organic-geography-v3.js';
const upper=process.argv.includes('--upper'),spring=process.argv.includes('--spring'),site=spring?CAPITAL_TRIBUTARY_POOL_BANK:upper?CAPITAL_UPPER_POOL_BANK:CAPITAL_NORTH_RIVER_BANK;
import * as T from 'three';
installGLTFTestTransport();
const desktop=process.argv.includes('--desktop'),target=desktop?60:30;
const siteId=site.id;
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
 const renderer={setPixelRatio(v){rendererStats.r=v},setSize(w,h){rendererStats.w=w;rendererStats.h=h},shadowMap:{},render(scene,cam){rendererStats.renders++;rendererStats.scene=scene;rendererStats.cam=cam;rendererStats.maxNear=Math.max(rendererStats.maxNear,cam.near)},dispose(){},forceContextLoss(){}};
 const audio={radio(){},mute(){},volume(){},visible(){},motor(){},ambient(){},effect(){},close(){}};
 let done=false,initError;const launched=startDrone({entry:q('#entry'),onExit:()=>{},runtime:{forceLow:true,skipStartHub:true,createRenderer:()=>renderer,createAudio:()=>audio}}).then(v=>{stop=v;done=true},e=>{initError=e;done=true});
 const deadline=Date.now()+240000;while(!done&&Date.now()<deadline){await sleep(10);if(q('[data-skip-launch]')&&!q('[data-skip-launch]').disabled)q('[data-skip-launch]').click();step()}assert(done,'startup timeout');
 await launched;if(initError)throw initError;assert.equal(typeof stop,'function');
 const overlay=q('.drone-interface');assert(overlay);assert.equal(overlay.style.getPropertyValue('--flight-vp-width'),'812px');assert.equal(overlay.style.getPropertyValue('--flight-vp-left'),'47px');assert.equal(doc.body.style.position,'fixed');assert.equal(rendererStats.w,812);assert.equal(rendererStats.h,375);if(desktop){assert(rendererStats.r<=1);assert(812*375*rendererStats.r**2<=750001)}else{assert(rendererStats.r<.88);assert(812*375*rendererStats.r**2<=250001)}assert.equal(renderer.shadowMap.enabled,false);
 for(let i=0;i<22;i++)step();if(q('[data-skip-sweep]')&&!q('.sweep-label').hidden)q('[data-skip-sweep]').click();if(q('[data-skip-zone]')&&!q('.zone-cinematic').hidden)q('[data-skip-zone]').click();


 // Actual integrated game without createScene override: continental terrain is live.
 const state=()=>{const txt=q('[data-air-debug]').textContent,m=txt.match(/XYZ ([-\d.]+) \/ ([-\d.]+) \/ ([-\d.]+)/);return {x:Number(m?.[1]),y:Number(m?.[2]),z:Number(m?.[3]),rideMode:q('.drone-interface').dataset.playerMode};};
 click('[data-menu]');click('[data-places]');click('[data-place='+site.id+']');
 if(!q('[data-travel-skip]').hidden)click('[data-travel-skip]');for(let i=0;i<15;i++)step(130);
 assert.equal(q('.drone-interface').dataset.playerPhase,'flying');
 console.log('Regional destination',state());assert(Math.hypot(state().x-site.x,state().z-site.z)<1);
 click('[data-menu]');click('[data-ride]');click('[data-ride-id=walk]');for(let i=0;i<10;i++)step(130);
 assert.equal(state().rideMode,'walk');console.log('Regional bank walked',state());
 // On the existing upper pool route, inspect the actual main Capital
 // forest scene, not an isolated generated model or different grove.
 let mainForest=null;const selectedRiparian=new Set(),forestStats=[];
 function sampleMainForest(){
  if(!upper)return;
  mainForest=mainForest||rendererStats.scene.children.find(o=>o.name==='original-surveyed-forest-vegetation'&&o.userData.placements===2068);
  assert(mainForest,'actual main Capital forest root mounted');
  const ids=new Set();mainForest.traverse(o=>{if(o.isInstancedMesh)for(const id of o.userData.instanceIds||[])ids.add(id)});
  for(const id of ids)if(id.startsWith('upper-riparian-'))selectedRiparian.add(id);
  forestStats.push({active:mainForest.userData.active,draws:mainForest.userData.draws,triangles:mainForest.userData.triangles});
 }
 sampleMainForest();
 click('[data-menu]');click('[data-ride]');click('[data-swim-option]');click('[data-enter-swim]');for(let i=0;i<10;i++)step(130);
 assert.equal(state().rideMode,'swim',q('.photo-notice').textContent);console.log('Regional water entry',state());
 const before=state(),down=k=>q('.flight-canvas').dispatchEvent(new win.KeyboardEvent('keydown',{key:k,bubbles:true})),up=k=>q('.flight-canvas').dispatchEvent(new win.KeyboardEvent('keyup',{key:k,bubbles:true}));
 const controls=new Set(),set=(k,on)=>{if(on&&!controls.has(k)){down(k);controls.add(k)}else if(!on&&controls.has(k)){up(k);controls.delete(k)}};
 let distance=0;
 function go(target){
  for(let i=0;i<1500;i++){const s=state(),dx=target.x-s.x,dz=target.z-s.z;if(Math.hypot(dx,dz)<.5){for(const k of ['w','a','d','shift'])set(k,false);step(130);return;}
   const v=rendererStats.cam.getWorldDirection(new T.Vector3()),yaw=Math.atan2(-v.x,-v.z),aim=Math.atan2(-dx,-dz),angle=Math.atan2(Math.sin(aim-yaw),Math.cos(aim-yaw));
   set('a',angle>.14);set('d',angle<-.14);set('w',Math.abs(angle)<.25);set('shift',true);
   step(Math.hypot(dx,dz)<1.4?65:130);const n=state();distance+=Math.hypot(n.x-s.x,n.z-s.z);
  }throw Error('actual swimmer could not reach '+JSON.stringify({target,state:state()}));
 }
 const waypoints=spring?[{x:280,z:-450},{x:275,z:-450},{x:286,z:-450}]:upper?[36,25,50].map(s=>{const [x,z]=upperPoint(s);return {x,z}}):[{x:400,z:-394},{x:430,z:-420},{x:460,z:-441},{x:475,z:-452}];
 for(const target of waypoints)go(target);
 sampleMainForest();const far=state();if(spring){assert(far.y>25);assert(Math.hypot(far.x-286,far.z+450)<1);console.log('Actual swimmer traversed high mountain spring',far,{distance});}else if(upper){assert(far.y>4.8);assert(Math.hypot(far.x-waypoints.at(-1).x,far.z-waypoints.at(-1).z)<1);console.log('Actual swimmer traversed elevated pool',far,{distance});}else{assert(far.x>470&&far.z<-449);console.log('Actual swimmer crossed old cap into extension',far,{distance});}
 down('q');for(let i=0;i<12;i++)step(130);up('q');const deep=state();assert(far.y-deep.y>.4,'actual dive');down('e');for(let i=0;i<20;i++)step(130);up('e');for(const t of waypoints.slice(0,-1).reverse())go(t);go(before);
 down('f');up('f');for(let i=0;i<8;i++)step(130);assert.equal(state().rideMode,'walk',q('.photo-notice').textContent);console.log('Upper river real controller return and bank exit',state(),{distance,diveDepth:far.y-deep.y});
 sampleMainForest();if(upper){assert(selectedRiparian.size>0,'actual selected upper river foliage');assert(forestStats.some(s=>s.active>0&&s.draws>0&&s.triangles>0));console.log('Actual main forest near upper river',JSON.stringify({selectedRiparian:selectedRiparian.size,forestStats}));}
 click('[data-menu]');click('[data-reset]');for(let i=0;i<8;i++)step(130);assert.equal(state().rideMode,'drone');
 click('.flight-quick [data-exit]');stop=null;assert(!q('.drone-interface'));if(upper)assert(!mainForest.parent,'actual main Capital forest released on Exit');console.log('Upper Capital River real AIR control proof PASS '+site.id+'; CPU renderer double only.');
}finally{stop?.();await server.close();win.happyDOM.cancelAsync();}
