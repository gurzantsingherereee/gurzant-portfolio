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
 const rendererStats={r:0,w:0,h:0,renders:0,maxNear:0,scene:null};
 const renderer={setPixelRatio(v){rendererStats.r=v},setSize(w,h){rendererStats.w=w;rendererStats.h=h},shadowMap:{},render(scene,cam){rendererStats.renders++;rendererStats.scene=scene;rendererStats.maxNear=Math.max(rendererStats.maxNear,cam.near)},dispose(){},forceContextLoss(){}};
 const audio={radio(){},mute(){},volume(){},visible(){},motor(){},ambient(){},effect(){},close(){}};
 let done=false,initError;const launched=startDrone({entry:q('#entry'),onExit:()=>{},runtime:{forceLow:true,skipStartHub:true,createRenderer:()=>renderer,createAudio:()=>audio}}).then(v=>{stop=v;done=true},e=>{initError=e;done=true});
 const startupDeadline=Date.now()+240000;while(!done&&Date.now()<startupDeadline){await sleep(10);if(q('[data-skip-launch]')&&!q('[data-skip-launch]').disabled)q('[data-skip-launch]').click();step()}
 assert(done,'startup timeout');await launched;if(initError)throw initError;assert.equal(typeof stop,'function');
 const overlay=q('.drone-interface');assert(overlay);assert.equal(overlay.style.getPropertyValue('--flight-vp-width'),'812px');assert.equal(overlay.style.getPropertyValue('--flight-vp-left'),'47px');assert.equal(doc.body.style.position,'fixed');assert.equal(rendererStats.w,812);assert.equal(rendererStats.h,375);if(desktop){assert(rendererStats.r<=1);assert(812*375*rendererStats.r**2<=750001)}else{assert(rendererStats.r<.88);assert(812*375*rendererStats.r**2<=250001)}assert.equal(renderer.shadowMap.enabled,false);
 for(let i=0;i<22;i++)step();if(q('[data-skip-sweep]')&&!q('.sweep-label').hidden)q('[data-skip-sweep]').click();if(q('[data-skip-zone]')&&!q('.zone-cinematic').hidden)q('[data-skip-zone]').click();



 // Only the already-existing optional geographic stop is used. From there
 // genuine flight, descent, walk and vehicle input follow the one world.
 const state=()=>{const txt=q('[data-air-debug]').textContent,m=txt.match(/XYZ ([-\d.]+) \/ ([-\d.]+) \/ ([-\d.]+)/);return{x:Number(m?.[1]),y:Number(m?.[2]),z:Number(m?.[3]),rideMode:q('.drone-interface').dataset.playerMode};};
 const down=k=>q('.flight-canvas').dispatchEvent(new win.KeyboardEvent('keydown',{key:k,bubbles:true})),up=k=>q('.flight-canvas').dispatchEvent(new win.KeyboardEvent('keyup',{key:k,bubbles:true}));
 const heading=()=>Number(q('[data-regional-player]').getAttribute('transform').match(/rotate\(([-\d.]+)\)/)?.[1]),diff=(goal,h)=>((goal-h+540)%360)-180,frame=1000/target+.5;
 const dist=(p,s=state())=>Math.hypot(p.x-s.x,p.z-s.z),desired=p=>Math.atan2(p.x-state().x,-(p.z-state().z))*180/Math.PI;
 function pause(n=8){for(let i=0;i<n;i++)step(130);}
 function turn(goal){let h=heading();for(let i=0;i<250&&Math.abs(diff(goal,h))>1.2;i++){const old=diff(goal,h),k=old>0?'d':'a',r=rendererStats.renders;down(k);step(frame);up(k);assert(rendererStats.renders>r);step(150);h=heading();if(old*diff(goal,h)<0&&Math.abs(diff(goal,h))<3.5)break;}assert(Math.abs(diff(goal,h))<3.5,JSON.stringify({goal,h}));}
 function pressRide(id){click('[data-menu]');click('[data-ride]');click('[data-ride-id='+id+']');pause(15);assert.equal(state().rideMode,id);}
 function walkTo(p,r=.8,limit=450){if(dist(p)<=r)return state();turn(desired(p));let n=0;down('w');while(dist(p)>r&&n++<limit){const e=diff(desired(p),heading());if(Math.abs(e)>3){const k=e>0?'d':'a';down(k);step(frame);up(k);}else step(dist(p)<2?frame:130);}up('w');pause(6);assert(dist(p)<r+.8,JSON.stringify({p,state:state(),n}));return state();}
 const city=rendererStats.scene.getObjectByName('Sunset Harbour Town · Phase B1 connected local streets'),harbour=rendererStats.scene.getObjectByName('Sunset cargo harbour · local physical district');
 assert(city&&harbour&&!city.children.length&&!harbour.children.length,'distant terrain does not mount town assets at Capital');
 const registry=city.userData.sunsetCitySummary;assert(registry&&registry.locations.length===5&&registry.roads.length===13&&registry.walks.length===70&&!registry.nationalTransport&&!registry.localPassengerService);
 for(const p of registry.locations)assert(q('[data-map-site="'+p.id+'"][data-planned="false"]'));
 click('[data-menu]');click('[data-places]');for(const p of registry.locations)assert(!q('[data-place="'+p.id+'"]'),'no new Places portal '+p.id);assert(!q('[data-place=sunset-cargo-harbour]'));click('[data-place='+site.id+']');if(!q('[data-travel-skip]').hidden)click('[data-travel-skip]');pause(15);
 const origin=state(),approach=coord(0,500);assert(dist(site,origin)<2&&dist(approach)>10000);
 down('e');let n=0;while(state().y<1450&&n++<1000)step(130);up('e');pause();assert(state().y>1300);
 turn(desired(approach));down('shift');down('w');n=0;while(dist(approach)>350&&n++<2500){const e=diff(desired(approach),heading());if(Math.abs(e)>2.5){const k=e>0?'d':'a';down(k);step(frame);up(k);}else step(130);}up('w');up('shift');pause(20);assert(dist(approach)<490);console.log('Sunset B1 actual same-world high-altitude approach',JSON.stringify({origin,at:state(),remaining:dist(approach),frames:n}));
 // Descend normally using the repaired public controller; do not bypass
 // the previous altitude bug by switching directly from high flight to Walk.
 down('q');n=0;while(state().y>50&&n++<1200)step(130);up('q');pause(15);assert(n<1200&&state().y<65,JSON.stringify({n,at:state()}));
 for(let attempt=0;attempt<5&&dist(approach)>12;attempt++){turn(desired(approach));down('w');let f=0;while(dist(approach)>11&&f++<400){const e=diff(desired(approach),heading());if(Math.abs(e)>3){const k=e>0?'d':'a';down(k);step(frame);up(k);}else step(130);if(Math.abs(diff(desired(approach),heading()))>70)break;}up('w');pause(13);}
 // At low altitude the real drone still has residual horizontal velocity.
 // Use bounded short public-key pulses and allow the velocity to settle,
 // rather than repeatedly overshooting the 8m-wide service road.
 for(let attempt=0;attempt<22&&dist(approach)>1.8;attempt++){turn(desired(approach));down('w');step(dist(approach)>7?130:dist(approach)>3?100:frame);up('w');pause(10);}
 console.log('Sunset B1 actual controlled low-altitude alignment',JSON.stringify({at:state(),target:approach,remaining:dist(approach)}));
 assert(dist(approach)<2.5,JSON.stringify({state:state(),approach}));down('q');n=0;while(state().y>19.6&&n++<220)step(100);up('q');pause(15);assert(state().y<22&&state().y>13,JSON.stringify({n,at:state()}));
 const land=q('[data-land]');assert(land&&!land.hidden&&!land.disabled,'actual safe dry landing action available');land.click();pause(70);const landed=state();assert(land.textContent.includes('Take off')&&landed.y<18,JSON.stringify({landed,button:land.textContent}));rendererStats.scene.updateMatrixWorld(true);const oldRoad=harbour.getObjectByName('Sunset exact service roads'),landingHit=new T.Raycaster(new T.Vector3(landed.x,landed.y+5,landed.z),new T.Vector3(0,-1,0)).intersectObject(oldRoad)[0];assert(landingHit&&Math.abs(landed.y-landingHit.point.y-.23)<.30,JSON.stringify({landed,roadY:landingHit?.point.y}));console.log('Sunset B1 actual dry original road landing',JSON.stringify({landed,roadY:landingHit.point.y}));
 pressRide('walk');walkTo(approach,1.0,850);turn(desired(coord(0,650)));pressRide('car');
 const carStart=state(),goal=coord(0,610);let carFrames=0,maxLateral=0;down('w');while(dist(goal)>7&&carFrames++<650){const e=diff(desired(goal),heading());if(Math.abs(e)>4){const k=e>0?'d':'a';down(k);step(frame);up(k);}else step(130);const l=local(state().x,state().z);maxLateral=Math.max(maxLateral,Math.abs(l.u));if(l.v>615)break;}up('w');pause(10);const carEnd=state(),l=local(carEnd.x,carEnd.z);assert.equal(carEnd.rideMode,'car');assert(l.v>570&&Math.abs(l.u)<5&&dist(carStart,carEnd)>55,JSON.stringify({carStart,carEnd,carFrames,maxLateral,l}));
 assert(city.children.length&&harbour.children.length,'both connected local districts stream at actual approach');const infill=city.getObjectByName('original-citywide-infill');assert(infill&&infill.userData.buildings===46);
 for(let i=0;i<150&&!infill.userData.loadedKits?.includes('original-infill');i++){await sleep(20);step(130);}assert(infill.userData.loadedKits?.includes('original-infill'),'actual original detailed architecture loaded');
 assert(city.getObjectByName('Sunset original machine and freight works'));assert(city.getObjectByName('Sunset PASSENGER ROAD TERMINAL'));assert(city.getObjectByName('Sunset HARBOUR CANTEEN'));
 rendererStats.scene.updateMatrixWorld(true);const carRoad=city.getObjectByName('Sunset Town physical road'),carHit=new T.Raycaster(new T.Vector3(carEnd.x,carEnd.y+5,carEnd.z),new T.Vector3(0,-1,0)).intersectObject(carRoad)[0];assert(carHit&&Math.abs(carEnd.y-carHit.point.y)<.20,JSON.stringify({carEnd,meshY:carHit?.point.y}));console.log('Sunset town public car across old/new road tie',JSON.stringify({carStart,carEnd,carFrames,maxLateral,carMeshY:carHit.point.y}));
 const oldDock=harbour.getObjectByName('Sunset concrete'),berth=coord(-210,-98),dockHit=new T.Raycaster(new T.Vector3(berth.x,9,berth.z),new T.Vector3(0,-1,0)).intersectObject(oldDock)[0],crane=harbour.getObjectByName('Sunset moving cargo container');assert(dockHit&&Math.abs(dockHit.point.y-3.56)<.015&&harbour.getObjectByName('cargo-ship-0')&&harbour.getObjectByName('cargo-ship-1')&&crane);const cranePose=crane.position.clone();pause(25);assert(crane.position.distanceTo(cranePose)>.05);console.log('Retained physical Phase A berth and animated hoist',JSON.stringify({berthMeshY:dockHit.point.y,cargoMoved:true,bothFreighters:true}));
 pressRide('walk');const footStart=state(),footLocal=local(footStart.x,footStart.z),exitSide=footLocal.u<0?-1:1;console.log('Public vehicle exit beside parked car',JSON.stringify({footStart,footLocal,exitSide}));
 // The real parked car remains solid. Walk away on the exit side, reach a
 // clear point behind the car, then cross the public street. Do not force
 // a diagonal traversal through the driver's own parked vehicle.
 const side=walkTo(coord(exitSide*5.2,footLocal.v),.9),back=walkTo(coord(exitSide*5.2,590),.8);console.log('Actual sidewalk around parked car',JSON.stringify({side,back}));
 const junction=walkTo(coord(5.2,590),.8),canteen=walkTo(coord(22,590),.8);console.log('Actual public canteen approach',JSON.stringify({junction,canteen}));
 assert.equal(q('[data-zone]').textContent,'Sunset Harbour Town');const mesh=city.getObjectByName('Sunset Town physical sidewalk');assert(mesh);rendererStats.scene.updateMatrixWorld(true);const hit=new T.Raycaster(new T.Vector3(canteen.x,canteen.y+4,canteen.z),new T.Vector3(0,-1,0)).intersectObject(mesh)[0];assert(hit&&Math.abs(hit.point.y-canteen.y+.025)<.14,JSON.stringify({canteen,meshY:hit?.point.y}));
 for(let i=0;i<50&&q('[data-interact]').hidden;i++)pause(1);assert(!q('[data-interact]').hidden&&/canteen/i.test(q('[data-context-label]').textContent));if(desktop){down('e');step(130);up('e');}else click('[data-interact]');pause(4);assert(!q('[data-dialog]').hidden&&/Harbour canteen/i.test(q('[data-dialog]').textContent));down('Escape');step(130);up('Escape');
 click('[data-menu]');pause();const map=q('[data-continent-map]');assert.equal(map.dataset.mapView,'full-country');const townMarker=map.querySelector('[data-map-major-built-site][data-map-site="sunset-logistics-city"]');assert(townMarker?.dataset.planned==='false');assert(map.querySelector('[data-map-major-built-site][data-map-site="sunset-cargo-harbour"]')?.getAttribute('display')==='inline');assert.equal(map.querySelectorAll('[data-map-facility-deck]').length,5);
 const newRoads=[...map.querySelectorAll('[data-map-physical-road]')].filter(n=>{const p=n.getAttribute('points').split(' ').map(s=>{const[x,z]=s.split(',').map(Number);return local(x,z)});return p.every(a=>Math.abs(a.u)<621&&a.v>529.98&&a.v<680)&&p.some(a=>a.v>535);});assert.equal(newRoads.length,13);assert(newRoads.every(n=>!n.hasAttribute('data-map-physical-highway')));
 const out=process.env.MAP_PROOF_DIR||'../sunset-b1-public-evidence';mkdirSync(out,{recursive:true});const snap=n=>writeFileSync(out+'/'+n+'.svg',map.outerHTML.replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" '));snap('sunset-town-country');click('[data-map-cmd=locate]');pause();assert.equal(map.dataset.mapView,'nearby-detail');assert.equal(townMarker.getAttribute('display'),'inline');snap('sunset-town-nearby');writeFileSync(out+'/sunset-city-registry.json',JSON.stringify(registry));
 click('[data-reset]');pause(15);assert.equal(state().rideMode,'drone');assert(!city.children.length,'reset unloads distant town geometry and assets');click('.flight-quick [data-exit]');stop=null;assert(!q('.drone-interface'));assert.equal(city.parent,null);
 console.log(JSON.stringify({status:'Actual public same-world Sunset Harbour Town PASS',desktop,origin,landed,landingRoadY:landingHit.point.y,carStart,carEnd,carFrames,maxLateral,carMeshY:carHit.point.y,oldBerthMeshY:dockHit.point.y,footStart,side,back,junction,canteen,walkMeshY:hit.point.y,localRoads:newRoads.length,buildings:46,reset:true,exit:true,genuineDescent:true,noNewTeleport:true,actualPassengerService:false,test:'CPU renderer double only; no actual hardware FPS'}));
}finally{stop?.();await server.close();win.happyDOM.cancelAsync();}
