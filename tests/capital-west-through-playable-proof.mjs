// Actual mountain-to-capital rail interchange proof at emulated iPhone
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
 const renderer={setPixelRatio(v){rendererStats.r=v},setSize(w,h){rendererStats.w=w;rendererStats.h=h},shadowMap:{},render(scene,cam){rendererStats.renders++;rendererStats.scene=scene;rendererStats.cam=cam;rendererStats.maxNear=Math.max(rendererStats.maxNear,cam.near)},dispose(){},forceContextLoss(){}};
 const audio={radio(){},mute(){},volume(){},visible(){},motor(){},ambient(){},effect(){},close(){}};
 let done=false,initError;const launched=startDrone({entry:q('#entry'),onExit:()=>{},runtime:{forceLow:true,skipStartHub:true,createRenderer:()=>renderer,createAudio:()=>audio}}).then(v=>{stop=v;done=true},e=>{initError=e;done=true});
 const deadline=Date.now()+240000;while(!done&&Date.now()<deadline){await sleep(10);if(q('[data-skip-launch]')&&!q('[data-skip-launch]').disabled)q('[data-skip-launch]').click();step()}
 assert(done,'full startup timeout');await launched;if(initError)throw initError;assert.equal(typeof stop,'function');
 const overlay=q('.drone-interface');assert(overlay);assert.equal(overlay.style.getPropertyValue('--flight-vp-width'),'812px');assert.equal(overlay.style.getPropertyValue('--flight-vp-left'),'47px');assert.equal(doc.body.style.position,'fixed');assert.equal(rendererStats.w,812);assert.equal(rendererStats.h,375);if(desktop){assert(rendererStats.r<=1);assert(812*375*rendererStats.r**2<=750001)}else{assert(rendererStats.r<.88);assert(812*375*rendererStats.r**2<=250001)}assert.equal(renderer.shadowMap.enabled,false);
 for(let i=0;i<22;i++)step();if(q('[data-skip-sweep]')&&!q('.sweep-label').hidden)q('[data-skip-sweep]').click();if(q('[data-skip-zone]')&&!q('.zone-cinematic').hidden)q('[data-skip-zone]').click();


 // Actual public-entry UI, station approach, scheduled ride and platform exit.
 const state=()=>{const txt=q('[data-air-debug]').textContent,m=txt.match(/XYZ ([-\d.]+) \/ ([-\d.]+) \/ ([-\d.]+)/);return {x:Number(m?.[1]),y:Number(m?.[2]),z:Number(m?.[3]),rideMode:q('.drone-interface').dataset.playerMode};};
 click('[data-menu]');click('[data-metro]');assert(!q('[aria-label="Metro destination station"]'));click('[data-dialog-close]');
 click('[data-places]');assert(q('[data-place=rail-north-quarter-interchange]'),'real North Quarter interchange station in Places');click('[data-place=rail-north-quarter-interchange]');if(!q('[data-travel-skip]').hidden)click('[data-travel-skip]');for(let i=0;i<20;i++)step(130);assert.equal(overlay.dataset.playerPhase,'flying');
 const rail=rendererStats.scene.getObjectByName('AIR North Quarter – Mountain Overlook – Sylvan through railway');assert(rail,'actual joined rail must be mounted, not independent services');const survey=rail.userData.railSurvey,station=survey.stations[0],endStation=survey.stations[8],arrival=state();assert.equal(survey.stations.length,9);console.log('Actual North Quarter original commuter-platform access',arrival,station.access);assert(Math.hypot(arrival.x-station.access.x,arrival.z-station.access.z)<1.1);
 click('[data-menu]');click('[data-ride]');click('[data-ride-id=walk]');for(let i=0;i<16;i++)step(130);assert.equal(state().rideMode,'walk');
 const avatar=()=>rendererStats.scene.getObjectByName('player-walk');assert(avatar());
 const down=k=>q('.flight-canvas').dispatchEvent(new win.KeyboardEvent('keydown',{key:k,bubbles:true})),up=k=>q('.flight-canvas').dispatchEvent(new win.KeyboardEvent('keyup',{key:k,bubbles:true}));
 const held=new Set(),set=(k,v)=>{if(v&&!held.has(k)){down(k);held.add(k)}else if(!v&&held.has(k)){up(k);held.delete(k)}};
 function walkControls(controls,label){
  const pts=[];for(let k=1;k<controls.length;k++){const a=controls[k-1],b=controls[k],n=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/2.4);for(let i=1;i<=n;i++)pts.push({x:a.x+(b.x-a.x)*i/n,z:a.z+(b.z-a.z)*i/n})}
  let distance=0,reachedCount=0;
  for(const target of pts){let reached=false;for(let n=0;n<150;n++){
   const model=avatar(),pos=model.position,dx=target.x-pos.x,dz=target.z-pos.z;if(Math.hypot(dx,dz)<.32){reached=true;break}
   const controlYaw=model.userData.controlYaw;assert(Number.isFinite(controlYaw),'actual player input heading');const aim=Math.atan2(-dx,-dz),angle=Math.atan2(Math.sin(aim-controlYaw),Math.cos(aim-controlYaw)),old=pos.clone();
   set('a',angle>.13);set('d',angle<-.13);set('w',Math.abs(angle)<.28);step(Math.abs(angle)<.12&&Math.hypot(dx,dz)>1.3?130:65);distance+=Math.hypot(avatar().position.x-old.x,avatar().position.z-old.z);
  }for(const k of ['a','d','w'])set(k,false);step(65);assert(reached,label+' blocked '+JSON.stringify({target,pose:avatar().position}));reachedCount++}
  console.log(label,JSON.stringify({position:avatar().position,waypoints:reachedCount,distance}));
 }


 const route=survey.approaches[0],oldNorth={x:120,z:-1260};walkControls([station.access,oldNorth],'Original independent North Quarter commuter platform');click('[data-menu]');click('[data-metro]');assert.deepEqual(Array.from(q('[aria-label="Metro destination station"]').options).map(o=>o.value),['rail-east-gardens']);click('[data-dialog-close]');walkControls([oldNorth,station.access,...route.filter((_,i)=>i%2===0),route.at(-1),station],'Actual North Quarter old platform to raised through railway');
 click('[data-menu]');click('[data-metro]');const d=q('[aria-label="Metro destination station"]');assert(d);assert.deepEqual(Array.from(d.options).map(o=>o.value),['rail-mountain-interchange','rail-westbound-transfer','rail-north-ridge-road','rail-north-ridge-westbound','rail-west-ridge-market','rail-west-ridge-sylvan-interchange','rail-sylvan-east-approach','rail-sylvan-west-bank']);d.value='rail-sylvan-west-bank';const board=Array.from(q('[data-dialog]').querySelectorAll('button')).find(b=>b.textContent==='Board metro');assert(board&&!board.disabled);board.click();if(!q('[data-train-fastwait]').hidden)click('[data-train-fastwait]');
 let aboard=0,selectedTrain=null,stops=new Set(),crossed=false,crossedBypass=false,crossedCapital=false,maxChunks=0;for(let n=0;n<Math.ceil((survey.travel+40)/.13);n++){step(130);if(q('[data-train-view=forward]')){aboard++;assert(q('[data-train-arrive]').hidden);const camera=rendererStats.cam.position,groups=rail.children.filter(g=>g.name.startsWith('Actual scenic blue mountain passenger train')).sort((a,b)=>Math.hypot(a.position.x-camera.x,a.position.z-camera.z)-Math.hypot(b.position.x-camera.x,b.position.z-camera.z)),g=groups[0];if(g?.userData.cedarTrainId){if(!selectedTrain)selectedTrain=g.userData.cedarTrainId;assert.equal(g.userData.cedarTrainId,selectedTrain);if(g.userData.cedarDwell&&[1,2,3,4,5,6,7].includes(g.userData.cedarStation))stops.add(g.userData.cedarStation);if(g.position.z<-2600&&g.position.z>-2650)crossed=true;if(g.position.z<-1300&&g.position.z>-1360&&g.position.x<-70&&g.position.x>-135)crossedCapital=true;if(g.position.x<-18700&&g.position.x>-19000&&g.position.z<-7950&&g.position.z>-8130)crossedBypass=true}
  maxChunks=Math.max(maxChunks,rail.children.filter(o=>o.name.startsWith('Streamed railway physical chunk')).length);if(n%500===0)console.log('Actual journey frame',n,{camera:camera.toArray(),trainId:selectedTrain,stops:[...stops]})}if(overlay.dataset.playerPhase==='flying')break}
 assert(aboard*.13>=survey.travel-.5,'complete real direct same-train journey');assert.deepEqual([...stops],[1,2,3,4,5,6,7]);assert(crossedCapital&&crossed&&crossedBypass&&selectedTrain&&maxChunks>0&&maxChunks<=9);assert.equal(overlay.dataset.playerPhase,'flying');for(let i=0;i<8;i++)step(130);const end=state();console.log('Actual Sylvan West Bank exit',end,{aboardFrames:aboard,trainId:selectedTrain,stops:[...stops],crossed,maxChunks});assert.equal(end.rideMode,'walk');assert(Math.hypot(end.x-endStation.x,end.z-endStation.z)<.9&&Math.abs(end.y-endStation.y)<.5);
 const far=survey.approaches[8];if(overlay.classList.contains('flight-menu-open'))click('[data-menu]');walkControls([endStation,...far.slice().reverse().filter((_,i)=>i%2===0),endStation.access],'Actual Sylvan west station walking exit to existing highway');assert(Math.hypot(avatar().position.x-endStation.access.x,avatar().position.z-endStation.access.z)<.8);
 click('[data-menu]');click('[data-metro]');assert(!q('[aria-label="Metro destination station"]'));click('[data-dialog-close]');
 click('[data-menu]');click('[data-reset]');for(let i=0;i<8;i++)step(130);assert.equal(state().rideMode,'drone');click('.flight-quick [data-exit]');stop=null;assert(!q('.drone-interface'));console.log('Actual North Quarter -> Mountain Overlook -> North Ridge -> West Ridge Market -> Sylvan West Bank direct same train, physical walk and Reset/Exit PASS (CPU renderer).');
}finally{stop?.();await server.close();win.happyDOM.cancelAsync();}
