// Actual entry fallback and live world DOM/Three CPU scene at emulated iPhone
// landscape/portrait or desktop cadence (--desktop). Renderer is an instrumented
// CPU double; ideal RAF timestamps test scheduling, not GPU or device FPS.
import assert from 'node:assert/strict';
import {Window} from 'happy-dom';
import {createServer} from 'vite';
import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';
import {CORAL_HOTEL} from '../assets/drone/regional-hotel.js';
import {CORAL_COVE} from '../assets/drone/coral-coast-geography.js';
installGLTFTestTransport();
const desktop=process.argv.includes('--desktop'),target=desktop?60:30;
const site={...CORAL_HOTEL,z:CORAL_HOTEL.z+12};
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


 // Actual integrated game without createScene override: continental terrain is live.
 const state=()=>{const txt=q('[data-air-debug]').textContent,m=txt.match(/XYZ ([-\d.]+) \/ ([-\d.]+) \/ ([-\d.]+)/);return {x:Number(m?.[1]),y:Number(m?.[2]),z:Number(m?.[3]),rideMode:q('.drone-interface').dataset.playerMode};};
 click('[data-menu]');click('[data-places]');click('[data-place='+site.id+']');
 if(!q('[data-travel-skip]').hidden)click('[data-travel-skip]');for(let i=0;i<15;i++)step(130);
 assert.equal(q('.drone-interface').dataset.playerPhase,'flying');
 console.log('Regional destination',state());assert(Math.hypot(state().x-site.x,state().z-site.z)<1);
 click('[data-menu]');click('[data-ride]');click('[data-ride-id=walk]');for(let i=0;i<10;i++)step(130);
 assert.equal(state().rideMode,'walk');console.log('Regional bank walked',state());

 const down=k=>q('.flight-canvas').dispatchEvent(new win.KeyboardEvent('keydown',{key:k,bubbles:true})),up=k=>q('.flight-canvas').dispatchEvent(new win.KeyboardEvent('keyup',{key:k,bubbles:true}));
 const heading=()=>Number(q('[data-regional-player]').getAttribute('transform').match(/rotate\(([-\d.]+)\)/)?.[1]),diff=(target,h)=>((target-h+540)%360)-180;
 function turn(targetHeading){let h=heading();const frame=1000/target+.5;for(let i=0;i<250&&Math.abs(diff(targetHeading,h))>1.2;i++){const old=diff(targetHeading,h),k=old>0?'d':'a',draws=rendererStats.renders;down(k);step(frame);up(k);assert(rendererStats.renders>draws);step(150);h=heading();if(old*diff(targetHeading,h)<0&&Math.abs(diff(targetHeading,h))<3.5)break;}assert(Math.abs(diff(targetHeading,h))<3.5,JSON.stringify({targetHeading,h}));}
 function walkTo(x,z,{radius=1.2,limit=1100}={}){const desired=()=>Math.atan2(x-state().x,-(z-state().z))*180/Math.PI;turn(desired());let i=0;const initial=state();down('w');while(i++<limit&&Math.hypot(state().x-x,state().z-z)>radius){const e=diff(desired(),heading());if(Math.abs(e)>3){const k=e>0?'d':'a';down(k);step(1000/target+.5);up(k);}else step(130);}up('w');for(let j=0;j<7;j++)step(130);const end=state();assert(Math.hypot(end.x-x,end.z-z)<radius+.8,JSON.stringify({initial,end,x,z,heading:heading(),i}));return end;}
 const coord=(u,v)=>({x:CORAL_COVE.x+u*.432-v*.901,z:CORAL_COVE.z-u*.901-v*.432}),H=CORAL_HOTEL;
 const access=rendererStats.scene.getObjectByName('Coral Haven physical coastal access'),hotel=rendererStats.scene.getObjectByName('Coral Haven Retreat · fictional luxury coastal hotel');
 assert(access&&hotel&&hotel.children.length&&access.children.length,'actual hotel and newly supported access are loaded');
 const marker=q('[data-map-site="coral-haven-overlook"]');assert(marker?.getAttribute('data-planned')==='false');assert.equal(doc.querySelectorAll('[data-map-site="coral-haven-overlook"]').length,1);
 const walkLines=[...doc.querySelectorAll('[data-physical-walks] polyline')].map(n=>n.getAttribute('points').split(' ').map(p=>p.split(',').map(Number))).filter(p=>p.every(([x,z])=>x>431080&&x<431150&&z>287935&&z<287990));assert.equal(walkLines.length,5);const roadLines=[...doc.querySelectorAll('[data-map-physical-road]')];assert.equal(roadLines.length,201,'196 prior roads plus five isolated port service roads; no Coral road added');assert(!roadLines.some(n=>n.getAttribute('points').split(' ').some(s=>Math.hypot(Number(s.split(',')[0])-CORAL_COVE.x,Number(s.split(',')[1])-CORAL_COVE.z)<1500)),'no fake road');
 // Previous reception still opens and solid front desk remains reachable
 // using the real public controller. No new Places teleport for the pier.
 const reception=walkTo(H.x,H.z-4),forecourt=walkTo(H.x,H.z+12);const oldExit=walkTo(H.x,H.z+15.1),rampPt=coord(30,10),firstJunction=walkTo(rampPt.x,rampPt.z),bankPt=coord(0,3.6),bank=walkTo(bankPt.x,bankPt.z),ramp=walkTo(rampPt.x,rampPt.z),head=coord(30,4),rampEnd=walkTo(head.x,head.z),pierPt=coord(30,-17.3),pier=walkTo(pierPt.x,pierPt.z,{radius:.85});
 assert(Math.abs(pier.y)<.12&&pier.rideMode==='walk','walker is physically supported on actual over-water deck');
 const before=state();turn(Math.atan2(.901,-.432)*180/Math.PI);down('w');for(let i=0;i<45;i++)step(130);up('w');for(let i=0;i<6;i++)step(130);const railStop=state();assert(Math.hypot(railStop.x-before.x,railStop.z-before.z)<2&&railStop.rideMode==='walk','end rail blocks walking beyond pier');
 walkTo(head.x,head.z);walkTo(rampPt.x,rampPt.z);walkTo(bankPt.x,bankPt.z);const oldBank=coord(0,0),swimBank=walkTo(oldBank.x,oldBank.z,{radius:.65});
 click('[data-menu]');click('[data-ride]');click('[data-swim-option]');click('[data-enter-swim]');for(let i=0;i<10;i++)step(130);
 assert.equal(state().rideMode,'swim',JSON.stringify(swimBank));const entered=state();down('w');for(let i=0;i<85;i++)step(130);up('w');for(let i=0;i<8;i++)step(130);const offshore=state();assert(Math.hypot(offshore.x-entered.x,offshore.z-entered.z)>10,JSON.stringify({entered,offshore}));down('q');for(let i=0;i<40;i++)step(130);up('q');const dipped=state();assert(dipped.rideMode==='swim'&&dipped.y<-.8,JSON.stringify(dipped));down('e');for(let i=0;i<45;i++)step(130);up('e');down('s');for(let i=0;i<85;i++)step(130);up('s');for(let i=0;i<8;i++)step(130);down('f');step(130);up('f');for(let i=0;i<8;i++)step(130);const returned=state();assert.equal(returned.rideMode,'walk',JSON.stringify(returned));
 console.log('Actual public Coral hotel→shore→pier→shore',JSON.stringify({reception,forecourt,oldExit,firstJunction,bank,ramp,rampEnd,pier,railStop,swimBank,entered,offshore,dipped,returned,mapWalks:walkLines.length,roads:roadLines.length}));
 click('[data-menu]');click('[data-reset]');for(let i=0;i<8;i++)step(130);assert.equal(state().rideMode,'drone');click('.flight-quick [data-exit]');stop=null;assert(!q('.drone-interface'));console.log(JSON.stringify({status:'Actual public Coral pedestrian access and original bank swim PASS',desktop,reset:true,exit:true,test:'CPU renderer double only; no physical hardware FPS'}));
}finally{stop?.();await server.close();win.happyDOM.cancelAsync();}
