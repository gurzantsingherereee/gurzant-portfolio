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
 for(let i=0;i<80&&!done;i++){await sleep(0);if(q('[data-skip-launch]')&&!q('[data-skip-launch]').disabled)q('[data-skip-launch]').click();step()}
 await launched;if(initError)throw initError;assert.equal(typeof stop,'function');
 const overlay=q('.drone-interface');assert(overlay);assert.equal(overlay.style.getPropertyValue('--flight-vp-width'),'812px');assert.equal(overlay.style.getPropertyValue('--flight-vp-left'),'47px');assert.equal(doc.body.style.position,'fixed');assert.equal(rendererStats.w,812);assert.equal(rendererStats.h,375);if(desktop){assert(rendererStats.r<=1);assert(812*375*rendererStats.r**2<=750001)}else{assert(rendererStats.r<.88);assert(812*375*rendererStats.r**2<=250001)}assert.equal(renderer.shadowMap.enabled,false);
 for(let i=0;i<22;i++)step();if(q('[data-skip-sweep]')&&!q('.sweep-label').hidden)q('[data-skip-sweep]').click();if(q('[data-skip-zone]')&&!q('.zone-cinematic').hidden)q('[data-skip-zone]').click();


 // Actual existing public Places arrivals are only used to begin at surveyed
 // roadway points; no private state mutation or independent game scene.
 const state=()=>{const txt=q('[data-air-debug]').textContent,m=txt.match(/XYZ ([-\d.]+) \/ ([-\d.]+) \/ ([-\d.]+)/);const map=q('[data-local-world]')?.getAttribute('transform')?.match(/translate\(([-\d.e+]+) ([-\d.e+]+)\)$/);return {x:map?-Number(map[1]):Number(m?.[1]),y:Number(m?.[2]),z:map?-Number(map[2]):Number(m?.[3]),rideMode:q('.drone-interface').dataset.playerMode};};
 const down=k=>q('.flight-canvas').dispatchEvent(new win.KeyboardEvent('keydown',{key:k,bubbles:true})),up=k=>q('.flight-canvas').dispatchEvent(new win.KeyboardEvent('keyup',{key:k,bubbles:true}));
 const heading=()=>Number(q('[data-regional-player]').getAttribute('transform').match(/rotate\(([-\d.]+)\)/)?.[1]),diff=(target,h)=>((target-h+540)%360+360)%360-180;
 function places(id){if(state().rideMode!=='drone'){click('[data-menu]');click('[data-ride]');click('[data-ride-id=drone]');for(let i=0;i<15;i++)step(130);}click('[data-menu]');click('[data-places]');click('[data-place='+id+']');if(!q('[data-travel-skip]').hidden)click('[data-travel-skip]');for(let i=0;i<26;i++)step(130);if(q('[data-skip-zone]')&&!q('.zone-cinematic').hidden)q('[data-skip-zone]').click();for(let i=0;i<8;i++)step(130);assert.equal(state().rideMode,'drone');return state();}
 function car(){click('[data-menu]');click('[data-ride]');click('[data-ride-id=car]');for(let i=0;i<12;i++)step(130);assert.equal(state().rideMode,'car');return state();}
 function mapCheck(){assert(q('svg[aria-label="Local regional navigation map"]'));assert(q('[data-regional-player]'));const p=q('[data-regional-player]').getAttribute('transform');assert(/rotate\(/.test(p));return p;}

 const {harvestTrunkPoints,HARVEST_TRUNK_GATE:G}=await server.ssrLoadModule('/assets/drone/harvest-trunk-road.js'),{SYLVAN_WESTBANK:S}=await server.ssrLoadModule('/assets/drone/sylvan-westbank-road.js');
 const points=harvestTrunkPoints();
 function aimDrone(target){for(let f=0;f<500;f++){const e=diff(aim(target),heading());if(Math.abs(e)<3){up('a');up('d');console.log('drone heading aligned',JSON.stringify({heading:heading(),e}));return;}down(e>0?'d':'a');step(1000/targetFps+0.5);up('a');up('d');}assert.fail('could not align drone heading with real keyboard');}
 const targetFps=desktop?60:30;
 function aim(target){const s=state();return Math.atan2(target.x-s.x,-(target.z-s.z))*180/Math.PI;}
 function drive(targets){let i=0;const start=state();let maxDeviation=0;
 for(let f=0;f<2400&&i<targets.length;f++){const p=targets[i],s=state(),d=Math.hypot(p.x-s.x,p.z-s.z);if(d<4){i++;continue;}const e=diff(aim(p),heading());if(Math.abs(e)>3)down(e>0?'d':'a');if(Math.abs(e)<12)down('w');else up('w');step(1000/targetFps+0.5);up('a');up('d');if(f%90===0)console.log('drive',JSON.stringify({f,i,s,e}));}
 up('w');up('a');up('d');for(let n=0;n<20;n++)step(130);const end=state();assert(i>=targets.length-1,JSON.stringify({i,total:targets.length,start,end}));return{start,end,metres:Math.hypot(end.x-start.x,end.z-start.z),map:mapCheck()};}
 const west=places(S.id);assert(Math.hypot(west.x-S.x,west.z-S.z)<3);aimDrone(points[25]);const westCar=car();assert(rendererStats.scene.getObjectByName('Actual Sylvan–Harvest continental trunk'));
 const westInto=drive(points.slice(3,15).filter((p,i)=>i%2===0));assert(westInto.end.x<S.x-65&&westInto.metres>65,JSON.stringify(westInto));console.log('west endpoint',JSON.stringify({west,westCar,westInto}));
 const gate=places(G.id);assert(Math.hypot(gate.x-G.x,gate.z-G.z)<3,JSON.stringify(gate));aimDrone({x:G.x+40,z:G.z});const gateCar=car();const intoTown=drive([{x:G.x+12,z:G.z},{x:G.x+24,z:G.z},{x:G.x+34,z:G.z}]);assert(intoTown.end.x>G.x+25&&Math.abs(intoTown.end.z-G.z)<4,JSON.stringify(intoTown));console.log('Harvest old street',JSON.stringify({gate,gateCar,intoTown}));
 const exitGate=places(G.id);assert(Math.hypot(exitGate.x-G.x,exitGate.z-G.z)<3);aimDrone(points.at(-25));car();const intoTrunk=drive(points.slice(-15,-2).reverse().filter((p,i)=>i%2===0));assert(intoTrunk.end.z<G.z-60,JSON.stringify(intoTrunk));console.log('Harvest north road',JSON.stringify(intoTrunk));
 click('[data-menu]');click('[data-reset]');for(let i=0;i<10;i++)step(130);assert.equal(state().rideMode,'drone');click('.flight-quick [data-exit]');stop=null;assert(!q('.drone-interface'));console.log(JSON.stringify({status:'actual public Sylvan–Harvest physical approach joins, map, Reset and Exit PASS',test:'CPU renderer double only; no physical device FPS',westInto,intoTown,intoTrunk,reset:true,exit:true}));
}finally{stop?.();await server.close();win.happyDOM.cancelAsync();}
