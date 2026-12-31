// Cedar Junction actual connected two-service world proof at emulated iPhone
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


 // Actual integrated world UI: no injected state. Follow input-controlled
 // walker mesh position along the surveyed physical regional ramp.
 const state=()=>{const txt=q('[data-air-debug]').textContent,m=txt.match(/XYZ ([-\d.]+) \/ ([-\d.]+) \/ ([-\d.]+)/);return {x:Number(m?.[1]),y:Number(m?.[2]),z:Number(m?.[3]),rideMode:q('.drone-interface').dataset.playerMode};};
 click('[data-menu]');click('[data-metro]');assert(!q('[aria-label="Metro destination station"]'));click('[data-dialog-close]');
 click('[data-places]');assert(q('[data-place=rail-north-quarter]'),'physical regional station destination exists');click('[data-place=rail-north-quarter]');
 if(!q('[data-travel-skip]').hidden)click('[data-travel-skip]');for(let i=0;i<15;i++)step(130);
 assert.equal(q('.drone-interface').dataset.playerPhase,'flying');
 const start=state();console.log('Actual rail street access',start);assert(Math.abs(start.x-110)<1&&Math.abs(start.z+1218.2)<1);
 click('[data-menu]');click('[data-ride]');click('[data-ride-id=walk]');for(let i=0;i<15;i++)step(130);assert.equal(state().rideMode,'walk');
 const avatar=()=>rendererStats.scene.getObjectByName('player-walk');
 assert(avatar(),'actual rendered walker group');
 const down=k=>q('.flight-canvas').dispatchEvent(new win.KeyboardEvent('keydown',{key:k,bubbles:true})),up=k=>q('.flight-canvas').dispatchEvent(new win.KeyboardEvent('keyup',{key:k,bubbles:true}));
 const held=new Set(),set=(k,v)=>{if(v&&!held.has(k)){down(k);held.add(k)}else if(!v&&held.has(k)){up(k);held.delete(k)}};
 const controls=[{x:110,z:-1218.2},{x:110,z:-1246},{x:100,z:-1253},{x:100,z:-1260},{x:102,z:-1260},{x:118,z:-1260}],points=[];
 for(let k=1;k<controls.length;k++){const a=controls[k-1],b=controls[k],n=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/3);for(let i=1;i<=n;i++)points.push({x:a.x+(b.x-a.x)*i/n,z:a.z+(b.z-a.z)*i/n});}
 let hit=0,distance=0;
 for(const target of points){let reached=false;for(let n=0;n<140;n++){
  const model=avatar(),pos=model.position,dx=target.x-pos.x,dz=target.z-pos.z;if(Math.hypot(dx,dz)<.32){reached=true;break}
  const controlYaw=model.userData.controlYaw;assert(Number.isFinite(controlYaw),'actual player input heading');const aim=Math.atan2(-dx,-dz),angle=Math.atan2(Math.sin(aim-controlYaw),Math.cos(aim-controlYaw)),old=pos.clone();
  set('a',angle>.13);set('d',angle<-.13);set('w',Math.abs(angle)<.28);step(65);distance+=Math.hypot(avatar().position.x-old.x,avatar().position.z-old.z);
 }for(const k of ['a','d','w'])set(k,false);step(65);assert(reached,'walker blocked at '+JSON.stringify({target,pose:avatar().position}));hit++;}
 console.log('Physical ramp walk',JSON.stringify({actual:avatar().position,waypoints:hit,distance}));assert(Math.abs(avatar().position.x-118)<.7&&Math.abs(avatar().position.z+1260)<.7);
 click('[data-menu]');click('[data-metro]');const destinations=q('[aria-label="Metro destination station"]');assert(destinations);destinations.value='rail-east-gardens';const board=Array.from(q('[data-dialog]').querySelectorAll('button')).find(b=>b.textContent==='Board metro');assert(board&&!board.disabled);board.click();
 if(!q('[data-train-fastwait]').hidden)click('[data-train-fastwait]');
 let seenAboard=false;for(let i=0;i<300;i++){step(130);if(q('[data-train-view=forward]'))seenAboard=true;if(q('.drone-interface').dataset.playerPhase==='flying')break;}
 assert(seenAboard);assert.equal(q('.drone-interface').dataset.playerPhase,'flying');for(let i=0;i<8;i++)step(130);const arrival=state();console.log('Actual regional train exit',arrival);assert.equal(arrival.rideMode,'walk');assert(Math.abs(arrival.x-320)<.5&&Math.abs(arrival.z+1260)<.5);

 // A new train cannot be boarded directly from the original station.
 // Its independently built service is reached by walking the actual transfer.
 click('[data-menu]');click('[data-metro]');
 const oldOptions=Array.from(q('[aria-label="Metro destination station"]').options).map(o=>o.value);
 assert(!oldOptions.includes('rail-cedar-junction'),'no direct cross-line teleport ticket');
 click('[data-dialog-close]');
 function walkControls(controls,label){
  const pts=[];for(let k=1;k<controls.length;k++){const a=controls[k-1],b=controls[k],n=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/2.4);for(let i=1;i<=n;i++)pts.push({x:a.x+(b.x-a.x)*i/n,z:a.z+(b.z-a.z)*i/n})}
  let distance=0,reachedCount=0;
  for(const target of pts){let reached=false;for(let n=0;n<150;n++){
   const model=avatar(),pos=model.position,dx=target.x-pos.x,dz=target.z-pos.z;if(Math.hypot(dx,dz)<.32){reached=true;break}
   const controlYaw=model.userData.controlYaw;assert(Number.isFinite(controlYaw),'actual player input heading');const aim=Math.atan2(-dx,-dz),angle=Math.atan2(Math.sin(aim-controlYaw),Math.cos(aim-controlYaw)),old=pos.clone();
   set('a',angle>.13);set('d',angle<-.13);set('w',Math.abs(angle)<.28);step(65);distance+=Math.hypot(avatar().position.x-old.x,avatar().position.z-old.z);
  }for(const k of ['a','d','w'])set(k,false);step(65);assert(reached,label+' blocked '+JSON.stringify({target,pose:avatar().position}));reachedCount++}
  console.log(label,JSON.stringify({position:avatar().position,waypoints:reachedCount,distance}));
 }
 // Close dialog leaves menu state alone; explicitly close menu if open so
 // keyboard controls are not swallowed while walking.
 if(overlay.classList.contains('flight-menu-open'))click('[data-menu]');
 walkControls([{x:320,z:-1260},{x:340.45,z:-1260},{x:350.4,z:-1260},{x:350.4,z:-1280},{x:352,z:-1280},{x:370,z:-1280}],'Physical East Gardens transfer');
 assert(Math.abs(avatar().position.x-370)<.7&&Math.abs(avatar().position.z+1280)<.7);
 click('[data-menu]');click('[data-metro]');const cedarDest=q('[aria-label="Metro destination station"]');
 assert(cedarDest&&Array.from(cedarDest.options).some(o=>o.value==='rail-cedar-junction'));
 assert(!Array.from(cedarDest.options).some(o=>o.value==='rail-north-quarter'),'separate line only');
 cedarDest.value='rail-cedar-junction';const cedarBoard=Array.from(q('[data-dialog]').querySelectorAll('button')).find(b=>b.textContent==='Board metro');assert(cedarBoard&&!cedarBoard.disabled);cedarBoard.click();
 if(!q('[data-train-fastwait]').hidden)click('[data-train-fastwait]');
 let cedarAboard=false,aboardFrames=0;
 for(let i=0;i<650;i++){step(130);if(q('[data-train-view=forward]')){cedarAboard=true;aboardFrames++;assert(q('[data-train-arrive]').hidden,'no skip once aboard')}if(overlay.dataset.playerPhase==='flying')break;}
 assert(cedarAboard&&aboardFrames>=300,'actual scheduled train travelled at least 39 simulated seconds');
 assert.equal(overlay.dataset.playerPhase,'flying');for(let i=0;i<8;i++)step(130);
 const cedarArrival=state();console.log('Actual Cedar train physical platform exit',cedarArrival);
 assert.equal(cedarArrival.rideMode,'walk');assert(Math.abs(cedarArrival.x-780)<.5&&Math.abs(cedarArrival.z+1280)<.5&&cedarArrival.y>18);
 if(overlay.classList.contains('flight-menu-open'))click('[data-menu]');
 walkControls([{x:780,z:-1280},{x:798,z:-1280},{x:799,z:-1280},{x:799,z:-1259},{x:780,z:-1253},{x:780,z:-1244.6}],'Cedar platform to physical sidewalk');
 assert(Math.hypot(avatar().position.x-780,avatar().position.z+1244.6)<.7);
 click('[data-menu]');click('[data-metro]');assert(!q('[aria-label="Metro destination station"]'),'no boarding from town pavement');click('[data-dialog-close]');
 if(overlay.classList.contains('flight-menu-open'))click('[data-menu]');
 walkControls([{x:780,z:-1244.6},{x:780,z:-1234.6},{x:780,z:-1211},{x:780,z:-1198.9}],'Cedar station sidewalk to real clinic reception');
 for(let i=0;i<8;i++)step(130);
 assert.equal(q('[data-interact]').dataset.kind,'shop','actual clinic help context appears on foot');
 click('[data-interact]');assert(q('[data-dialog-title]').textContent.includes('Cedar Community Clinic'));assert(q('[data-cedar-clinic-rest]'),'fictional stamina recovery available at actual reception');click('[data-dialog-close]');
 click('[data-menu]');click('[data-reset]');for(let i=0;i<8;i++)step(130);assert.equal(state().rideMode,'drone');click('.flight-quick [data-exit]');stop=null;assert(!q('.drone-interface'));console.log('Actual North Quarter→East Gardens→physical walking transfer→Cedar station→sidewalk, Reset and Exit PASS (CPU renderer).');
}finally{stop?.();await server.close();win.happyDOM.cancelAsync();}
