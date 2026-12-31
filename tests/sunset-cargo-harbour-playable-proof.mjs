// Actual entry fallback and live world DOM/Three CPU scene at emulated iPhone
// landscape/portrait or desktop cadence (--desktop). Renderer is an instrumented
// CPU double; ideal RAF timestamps test scheduling, not GPU or device FPS.
import assert from 'node:assert/strict';
import {Window} from 'happy-dom';
import {createServer} from 'vite';
import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';
import {SOUTHEAST_DESTINATIONS} from '../assets/drone/southeast-geography-candidate.js';
import {sunsetPortCoord as coord,sunsetPortLocal as local} from '../assets/drone/sunset-port-geography.js';
import {mkdirSync,writeFileSync} from 'node:fs';
import * as T from 'three';
installGLTFTestTransport();
const desktop=process.argv.includes('--desktop'),target=desktop?60:30;
const site=SOUTHEAST_DESTINATIONS.find(s=>s.id==='sunset-surf');assert(site);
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


 // An existing optional terrain-survey destination gets the player near the
 // new harbour; there is NO new port teleport or through-country route.
 const state=()=>{const txt=q('[data-air-debug]').textContent,m=txt.match(/XYZ ([-\d.]+) \/ ([-\d.]+) \/ ([-\d.]+)/);return {x:Number(m?.[1]),y:Number(m?.[2]),z:Number(m?.[3]),rideMode:q('.drone-interface').dataset.playerMode};};
 const down=k=>q('.flight-canvas').dispatchEvent(new win.KeyboardEvent('keydown',{key:k,bubbles:true})),up=k=>q('.flight-canvas').dispatchEvent(new win.KeyboardEvent('keyup',{key:k,bubbles:true}));
 const heading=()=>Number(q('[data-regional-player]').getAttribute('transform').match(/rotate\(([-\d.]+)\)/)?.[1]),diff=(target,h)=>((target-h+540)%360)-180;
 function turn(goal){let h=heading();const frame=1000/target+.5;for(let i=0;i<250&&Math.abs(diff(goal,h))>1.2;i++){const old=diff(goal,h),k=old>0?'d':'a';down(k);step(frame);up(k);step(150);h=heading();if(old*diff(goal,h)<0&&Math.abs(diff(goal,h))<3.5)break;}assert(Math.abs(diff(goal,h))<3.5,JSON.stringify({goal,h}));}
 const dist=(p,s=state())=>Math.hypot(p.x-s.x,p.z-s.z),desired=p=>Math.atan2(p.x-state().x,-(p.z-state().z))*180/Math.PI;
 function pause(n=8){for(let i=0;i<n;i++)step(130);}
 function pressRide(id){click('[data-menu]');click('[data-ride]');click('[data-ride-id='+id+']');pause(15);assert.equal(state().rideMode,id);}
 const root=rendererStats.scene.getObjectByName('Sunset cargo harbour · local physical district');assert(root&&!root.children.length,'distant harbour is not mounted at Capital');
 click('[data-menu]');click('[data-places]');assert(!q('[data-place=sunset-cargo-harbour]'),'no new port teleport');click('[data-place='+site.id+']');
 if(!q('[data-travel-skip]').hidden)click('[data-travel-skip]');pause(15);
 const origin=state();assert(dist(site,origin)<2);console.log('Existing terrain-survey stop, actual public local flight begins',origin);
 // Fly manually at high altitude on the single world coordinates, no state
 // injection. The destination is a physical local service street.
 const approach=coord(-240,180);assert(dist(approach)>10000);let n=0;
 down('e');while(state().y<1450&&n++<1000)step(130);up('e');pause();assert(state().y>1300);console.log('Manual climb reached altitude',state());
 turn(desired(approach));down('shift');down('w');n=0;
 while(dist(approach)>360&&n++<2500){const e=diff(desired(approach),heading());if(Math.abs(e)>2.5){const k=e>0?'d':'a';down(k);step(1000/target+.5);up(k);}else step(130);}
 up('w');up('shift');pause(20);assert(dist(approach)<500,JSON.stringify({n,at:state(),approach}));console.log('Actual high-altitude local flight approach',JSON.stringify({at:state(),distanceToPort:dist(approach),frames:n}));
 // The existing global descent is tracked separately: do not modify it for
 // this port proof. Use a bounded ordinary descent attempt, then the genuine
 // public Ride -> Walk control if its existing safe-ground rules accept.
 down('q');n=0;while(state().y>40&&n++<240)step(130);up('q');pause(10);console.log('Ordinary descent attempt before local approach',state());
 function flyNear(p,r=45){let j=0;turn(desired(p));down('w');while(dist(p)>r&&j++<300){const e=diff(desired(p),heading());if(Math.abs(e)>3.5){const k=e>0?'d':'a';down(k);step(1000/target+.5);up(k);}else step(130);}up('w');pause(13);return dist(p);}
 let remaining=flyNear(approach);if(remaining>80)remaining=flyNear(approach,50);assert(remaining<80,JSON.stringify({at:state(),approach,remaining}));
 const arrived=state();console.log('Manual overhead local port approach (not a landing)',JSON.stringify({arrived,distance:dist(approach),localFlightMetres:dist(origin,arrived)}));
 down('f');step(130);up('f');pause(15);assert.equal(state().rideMode,'walk',JSON.stringify({overhead:arrived,rejected:state()}));for(let i=0;i<55&&!root.children.length;i++)step(130);assert(root.children.length,'local physically streamed port mounted after actual walk switch');
 const grounded=state();rendererStats.scene.updateMatrixWorld(true);const physicalGround=[];rendererStats.scene.traverse(o=>{if(o.name==='Continental terrain (sampled physical floor)'||o.name==='Sunset exact service roads')physicalGround.push(o);});const groundRay=new T.Raycaster(new T.Vector3(grounded.x,grounded.y+4,grounded.z),new T.Vector3(0,-1,0)),groundHit=groundRay.intersectObjects(physicalGround,false)[0];assert(groundHit&&Math.abs(grounded.y-groundHit.point.y-.025)<.14,JSON.stringify({grounded,meshY:groundHit?.point.y}));console.log('Actual existing walk switch to visible physical ground',JSON.stringify({grounded,meshY:groundHit.point.y,overheadAltitude:arrived.y}));
 assert(rendererStats.scene.getObjectByName('Sunset exact service roads'));assert(rendererStats.scene.getObjectByName('cargo-ship-0'));assert(rendererStats.scene.getObjectByName('cargo-ship-1'));const moving=rendererStats.scene.getObjectByName('Sunset moving cargo container');assert(moving);const pose=moving.position.clone();pause(45);assert(moving.position.distanceTo(pose)>.05,'mounted local cargo visibly moves');
 walkTo(approach,.8,650);turn(desired(coord(-210,180)));pressRide('car');const carStart=state();down('w');for(let j=0;j<70;j++)step(130);up('w');pause(12);const carEnd=state();console.log('Actual local car road',JSON.stringify({carStart,carEnd}));assert(dist(carStart,carEnd)>15,'actual local road driving');const carLocal=local(carEnd.x,carEnd.z);assert(Math.abs(carLocal.v-180)<9&&Math.abs(carLocal.u)<410,JSON.stringify({carStart,carEnd,carLocal}));
 pressRide('walk');function walkTo(p,r=1.25,limit=2500){turn(desired(p));let i=0;down('w');while(dist(p)>r&&i++<limit){const e=diff(desired(p),heading());if(Math.abs(e)>3){const k=e>0?'d':'a';down(k);step(1000/target+.5);up(k);}else step(130);}up('w');pause(6);assert(dist(p)<r+.9,JSON.stringify({p,at:state(),i}));return state();}
 walkTo(coord(-210,180));const deckEntry=walkTo(coord(-210,140));console.log('Actual dry-to-quay pedestrian entry',deckEntry);const berth=walkTo(coord(-210,-98));console.log('Actual supported berth reached',berth);assert(Math.abs(berth.y-3.585)<.2,JSON.stringify(berth));assert.equal(q('[data-zone]').textContent,'Sunset Cargo Harbour');
 // Ray from actual rendered deck to the actual player feet; no abstract floor.
 rendererStats.scene.updateMatrixWorld(true);const mesh=rendererStats.scene.getObjectByName('Sunset concrete'),ray=new T.Raycaster(new T.Vector3(berth.x,berth.y+4,berth.z),new T.Vector3(0,-1,0)),hit=ray.intersectObject(mesh)[0];assert(hit&&Math.abs(berth.y-hit.point.y-.025)<.13);
 click('[data-menu]');pause();const map=q('[data-continent-map]');assert.equal(map.dataset.mapView,'full-country');const marker=map.querySelector('[data-map-major-built-site][data-map-site="sunset-cargo-harbour"]');assert(marker?.getAttribute('display')==='inline');assert.equal(map.querySelectorAll('[data-map-physical-road]').length,201);assert.equal(map.querySelectorAll('[data-map-facility-deck]').length,5);
 const out=process.env.MAP_PROOF_DIR||'../sunset-port-public-evidence';mkdirSync(out,{recursive:true});const snap=name=>writeFileSync(out+'/'+name+'.svg',map.outerHTML.replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" '));snap('sunset-country');click('[data-map-cmd=locate]');pause();assert.equal(map.dataset.mapView,'nearby-detail');assert.equal(map.querySelector('[data-map-physical-facility-decks]').getAttribute('display'),'inline');snap('sunset-nearby');
 click('[data-menu]');pause();click('[data-menu]');pause();assert.equal(map.dataset.mapView,'full-country');
 console.log(JSON.stringify({status:'Actual public local harbour controller PASS',origin,arrived,grounded,groundMeshY:groundHit.point.y,manualFlightMetres:dist(origin,arrived),usedExistingWalkSwitch:true,smoothDescentNotClaimed:true,carStart,carEnd,deckEntry,berth,deckMeshY:hit.point.y,desktop,roads:201,localRouteOnly:true,noPortTeleport:true}));
 click('.flight-quick [data-exit]');stop=null;assert(!q('.drone-interface'));
}finally{stop?.();await server.close();win.happyDOM.cancelAsync();}
