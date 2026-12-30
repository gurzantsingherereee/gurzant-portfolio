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
 const {westHarvestRoutePoints}=await server.ssrLoadModule('/assets/drone/west-harvest-corridor.js'),{sylvanWestbankPoints}=await server.ssrLoadModule('/assets/drone/sylvan-westbank-road.js'),points=sylvanWestbankPoints({sections:westHarvestRoutePoints()}),tie=points[0];
 const state=()=>{const txt=q('[data-air-debug]').textContent,m=txt.match(/XYZ ([-\d.]+) \/ ([-\d.]+) \/ ([-\d.]+)/);return {x:Number(m?.[1]),y:Number(m?.[2]),z:Number(m?.[3]),rideMode:q('.drone-interface').dataset.playerMode};};
 const down=k=>q('.flight-canvas').dispatchEvent(new win.KeyboardEvent('keydown',{key:k,bubbles:true})),up=k=>q('.flight-canvas').dispatchEvent(new win.KeyboardEvent('keyup',{key:k,bubbles:true}));
 const heading=()=>Number(q('[data-regional-player]').getAttribute('transform').match(/rotate\(([-\d.]+)\)/)?.[1]),diff=(target,h)=>((target-h+540)%360+360)%360-180;
 function places(id){if(state().rideMode!=='drone'){click('[data-menu]');click('[data-ride]');click('[data-ride-id=drone]');for(let i=0;i<15;i++)step(130);}click('[data-menu]');click('[data-places]');click('[data-place='+id+']');if(!q('[data-travel-skip]').hidden)click('[data-travel-skip]');for(let i=0;i<26;i++)step(130);if(q('[data-skip-zone]')&&!q('.zone-cinematic').hidden)q('[data-skip-zone]').click();for(let i=0;i<8;i++)step(130);assert.equal(state().rideMode,'drone');return state();}
 function car(){click('[data-menu]');click('[data-ride]');click('[data-ride-id=car]');for(let i=0;i<12;i++)step(130);assert.equal(state().rideMode,'car');return state();}
 function mapCheck(){assert(q('svg[aria-label="Local regional navigation map"]'));assert(q('[data-regional-player]'));const p=q('[data-regional-player]').getAttribute('transform');assert(/rotate\(/.test(p));return p;}
 const fork=places('sylvan-west-ridge-fork');assert(Math.hypot(fork.x-tie.x,fork.z-tie.z)<3,JSON.stringify({fork,tie}));const forkMap=mapCheck(),forkCar=car();assert(rendererStats.scene.getObjectByName('AIR West Ridge–Sylvan Westbank physical regional road'));const p=points[7];down('w');for(let i=0;i<140;i++){const s=state();if(Math.hypot(s.x-p.x,s.z-p.z)<5||s.x<p.x-8)break;const target=Math.atan2(p.x-s.x,-(p.z-s.z))*180/Math.PI,e=diff(target,heading());if(Math.abs(e)>12)down(e>0?'d':'a');step(130);up('a');up('d');}up('w');for(let i=0;i<20;i++)step(130);const driven=state();assert(Math.hypot(driven.x-forkCar.x,driven.z-forkCar.z)>35,JSON.stringify({forkCar,driven}));let nearest=Infinity;for(const p of points.slice(0,25))nearest=Math.min(nearest,Math.hypot(driven.x-p.x,driven.z-p.z));assert(nearest<10,JSON.stringify({driven,nearest}));console.log(JSON.stringify({fork,drove:driven,forkMap}));
 const bank=places('sylvan-bridge-east-bank');assert(Math.abs(bank.x+24900)<10&&Math.abs(bank.z+8020)<2&&bank.y>90,JSON.stringify(bank));const bankCar=car(),mapAtBank=mapCheck();assert(bankCar.y>87.5&&bankCar.y<90.5);const bridgeRoot=rendererStats.scene.getObjectByName('Actual Sylvan River elevated viaduct structure');assert(bridgeRoot&&bridgeRoot.children.length>0);let minimumY=Infinity,maximumLateral=0,checkpoints=[],last=bankCar.x;down('w');down('Shift');const full=process.argv.includes('--full-bridge'),target=full?-27825:-25350;for(let i=0;i<(full?2600:600);i++){step(130);const s=state();minimumY=Math.min(minimumY,s.y);maximumLateral=Math.max(maximumLateral,Math.abs(s.z+8020));if(last-s.x>300){last=s.x;checkpoints.push(s);console.log('bridge checkpoint',JSON.stringify(s));}if(s.x<target)break;}up('Shift');up('w');for(let i=0;i<26;i++)step(130);const crossing=state();assert(crossing.x<target+12&&minimumY>87&&maximumLateral<4,JSON.stringify({bankCar,crossing,target,minimumY,maximumLateral}));assert(q('[data-air-debug]').textContent.includes('Sylvan westbank road'));assert(mapCheck());console.log(JSON.stringify({bank,bankCar,crossing,mapAtBank,minimumY,maximumLateral,checkpoints,fullBridge:full}));
 const market=places('west-ridge-market'),oldCar=car();assert(Math.hypot(market.x+18578,market.z+8020)<2);down('w');for(let i=0;i<65&&state().x<-18558;i++)step(130);up('w');for(let i=0;i<16;i++)step(130);const oldDrive=state();assert(oldDrive.x-oldCar.x>16&&Math.abs(oldDrive.z+8020)<4,JSON.stringify({oldCar,oldDrive}));click('[data-menu]');click('[data-reset]');for(let i=0;i<10;i++)step(130);assert.equal(state().rideMode,'drone');click('.flight-quick [data-exit]');stop=null;assert(!q('.drone-interface'));console.log(JSON.stringify({status:'actual public Sylvan road fork / bridge drive / old West Ridge road / Reset and Exit PASS',test:'CPU renderer double only; no physical device FPS',fork,driven,bankCar,crossing,oldDrive,fullBridge:full,reset:true,exit:true}));
}finally{stop?.();await server.close();win.happyDOM.cancelAsync();}
