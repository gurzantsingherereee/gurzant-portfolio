// Bounded actual altitude/landing regression. Real public controls and world DOM/Three CPU scene at emulated iPhone
// landscape/portrait or desktop cadence (--desktop). Renderer is an instrumented
// CPU double; ideal RAF timestamps test scheduling, not GPU or device FPS.
import assert from 'node:assert/strict';
import * as T from 'three';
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
const server=await createServer({configFile:false,optimizeDeps:{noDiscovery:true,include:[]},plugins:[{name:'observe-real-controller-state',enforce:'pre',transform(code,id){if(id.endsWith('/assets/drone/scene.js')){const a='const droneShadow=shade(scene,0,5,4.1,4.1,.18);';assert(code.includes(a));return code.replace(a,a+'globalThis.__qaDroneShadow=droneShadow;');}if(!id.endsWith('/assets/drone/world.js'))return;const anchor='const speed=Math.hypot(state.vx,state.vz);';assert(code.includes(anchor));return code.replace(anchor,'globalThis.__qaObservedState={...state};globalThis.__qaGroundOwner=model.organicTerrain;globalThis.__qaContinental=continent;globalThis.__qaDrone=model.drone;globalThis.__qaCameraSolids=[...(model.cameraSolids||[]),...(model.cityDetails?.cameraSolids||[]),...model.colliders];globalThis.__qaControls={active:controlsActive(),keys:[...keys],heightButton,phase,rawDt};globalThis.__qaFlightProbe=(p)=>({ground:worldTerrain().heightAt(p.x,p.z),water:worldTerrain().waterAt(p.x,p.z),placed:worldTerrain().placeFlight({...p,y:80,height:80}),descendingTarget:worldTerrain().placeFlight({...p,y:120,height:80}),boxes:[...staticQuery().movement({...p,y:120},{...p,y:2},.49),...regionSolids(p,12),...(model.cityLife.pedestrianObstacles?.(p)||[])].filter(b=>p.x>b.minX-.55&&p.x<b.maxX+.55&&p.z>b.minZ-.55&&p.z<b.maxZ+.55).map(b=>({kind:b.kind,id:b.id,minY:b.minY,maxY:b.maxY,minX:b.minX,maxX:b.maxX,minZ:b.minZ,maxZ:b.maxZ}))});'+anchor);}}],server:{middlewareMode:true,hmr:false},appType:'custom'});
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
 const {startDrone}=await server.ssrLoadModule('/assets/drone/world.js');
 const rendererStats={r:0,w:0,h:0,renders:0,maxNear:0,scene:null};let lastState=null;
 const renderer={setPixelRatio(v){rendererStats.r=v},setSize(w,h){rendererStats.w=w;rendererStats.h=h},shadowMap:{},render(scene,cam){lastState=globalThis.__qaObservedState;rendererStats.renders++;rendererStats.scene=scene;rendererStats.camera=cam.clone();rendererStats.maxNear=Math.max(rendererStats.maxNear,cam.near)},dispose(){},forceContextLoss(){}};
 const audio={radio(){},mute(){},volume(){},visible(){},motor(){},ambient(){},effect(){},close(){}};
 let done=false,initError;const launched=startDrone({entry:q('#entry'),onExit:()=>{},runtime:{forceLow:true,skipStartHub:true,createRenderer:()=>renderer,createAudio:()=>audio}}).then(v=>{stop=v;done=true},e=>{initError=e;done=true});
 const deadline=Date.now()+240000;while(!done&&Date.now()<deadline){await sleep(10);if(q('[data-skip-launch]')&&!q('[data-skip-launch]').disabled)q('[data-skip-launch]').click();step()}
 assert(done,'full continental startup timeout');await launched;if(initError)throw initError;assert.equal(typeof stop,'function');
 const overlay=q('.drone-interface');assert(overlay);assert.equal(overlay.style.getPropertyValue('--flight-vp-width'),'812px');assert.equal(overlay.style.getPropertyValue('--flight-vp-left'),'47px');assert.equal(doc.body.style.position,'fixed');assert.equal(rendererStats.w,812);assert.equal(rendererStats.h,375);if(desktop){assert(rendererStats.r<=1);assert(812*375*rendererStats.r**2<=750001)}else{assert(rendererStats.r<.88);assert(812*375*rendererStats.r**2<=250001)}assert.equal(renderer.shadowMap.enabled,false);
 for(let i=0;i<22;i++)step();if(q('[data-skip-sweep]')&&!q('.sweep-label').hidden)q('[data-skip-sweep]').click();if(q('[data-skip-zone]')&&!q('.zone-cinematic').hidden)q('[data-skip-zone]').click();


 const {retainedTravelFloor}=await server.ssrLoadModule('/assets/drone/travel-ground.js');
 const {SKID_CLEARANCE}=await server.ssrLoadModule('/assets/drone/free-landing.js');
 const event=(type,key)=>q('.flight-canvas').dispatchEvent(new win.KeyboardEvent(type,{key,bubbles:true}));
 const down=k=>event('keydown',k),up=k=>event('keyup',k),tap=k=>{down(k);up(k);step(100)};
 const angle=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
 function turn(yaw){for(let i=0;i<150&&Math.abs(angle(yaw,lastState.yaw))>.023;i++){const a=angle(yaw,lastState.yaw),k=a>0?'a':'d';down(k);step(Math.min(100,Math.max(10,Math.abs(a)/1.95*1000)));up(k);}assert(Math.abs(angle(yaw,lastState.yaw))<.15,'real yaw control');}
 function h(p){return retainedTravelFloor(p.x,p.z,{city:globalThis.__qaGroundOwner,continent:globalThis.__qaContinental,terrain:globalThis.__qaContinental.profile})}
 function aim(x,z){
  // Physical keyboard input only; no coordinate injection. Height is raised
  // before the flight so actual city obstacles remain safely below it.
  for(let i=0;i<120&&lastState.y<47;i++){down('e');step(130);up('e');}
  assert(lastState.y>30,'raise altitude using actual key');
  for(let i=0;i<8;i++){
   const dx=x-lastState.x,dz=z-lastState.z,len=Math.hypot(dx,dz);if(len<.55)break;
   turn(Math.atan2(-dx,-dz));
   if(len>12)down('shift');
   down('w');
   let frames=0;
   while(Math.hypot(x-lastState.x,z-lastState.z)>Math.min(5,Math.max(.8,len*.07))&&frames++<350){
    const remaining=Math.hypot(x-lastState.x,z-lastState.z);
    if(remaining<12)up('shift');
    step(remaining<8?35:100);
    if(Math.abs(angle(Math.atan2(-(x-lastState.x),-(z-lastState.z)),lastState.yaw))>1)break;
   }
   up('w');up('shift');for(let j=0;j<15;j++)step(100);
  }
  assert(Math.hypot(x-lastState.x,z-lastState.z)<4,JSON.stringify({target:[x,z],state:lastState}));
 }
 // Move by genuine direction keys, then establish a high-altitude sightline.
 Object.assign(vv,{width:393,height:722,offsetLeft:0,offsetTop:18});vv.dispatchEvent(new win.Event('resize'));step(100);
 aim(-65,335);const ground=h(lastState);
 const rise=q('[data-up]');assert(rise&&!rise.hidden);
 for(let i=0;i<175&&lastState.height<ground+114;i++){rise.dispatchEvent(new win.MouseEvent('click',{bubbles:true,detail:0}));step(100)}
 for(let i=0;i<15;i++)step(100);
 assert(lastState.y>ground+100,'actual Rise clicks reach high exterior altitude');
 const projection=expected=>{const c=rendererStats.camera;assert.equal(c.near,expected);assert.equal(c.far,3800);assert(Math.abs(c.projectionMatrix.elements[14]+2*3800*expected/(3800-expected))<1e-6);return{near:c.near,far:c.far,fov:c.fov,aspect:c.aspect,eye:c.position.toArray()};};
 const high=projection(1),camera=rendererStats.camera;camera.updateMatrixWorld(true);
 assert(globalThis.__qaDrone.visible,'actual high follow drone remains visible');
 const b=new T.Box3().setFromObject(globalThis.__qaDrone);let minDepth=Infinity;
 for(const x of [b.min.x,b.max.x])for(const y of [b.min.y,b.max.y])for(const z of [b.min.z,b.max.z])minDepth=Math.min(minDepth,-new T.Vector3(x,y,z).applyMatrix4(camera.matrixWorldInverse).z);
 assert(minDepth>1.15,'actual complete drone envelope beyond corrected near plane');
 tap('c');for(let i=0;i<12;i++)step(100);const close=projection(.075);
 tap('c');for(let i=0;i<12;i++)step(100);const firstPerson=projection(.075);
 tap('c');for(let i=0;i<20;i++)step(100);projection(1);
 console.log(JSON.stringify({stage:'actual-high-profiles-pass',high,close,first:firstPerson,minDroneForwardDepth:minDepth}));
 // Reuse a real surveyed tower box for the near-volume exclusion rule.
 // Deliberately isolate the guard from altitude eligibility; this direct
 // geometric case is not claimed as a flown collision trajectory.
 const {aerialDepthNear}=await server.ssrLoadModule('/assets/drone/aerial-depth.js');
 const tower=globalThis.__qaCameraSolids.filter(b=>[b.minX,b.maxX,b.minY,b.maxY,b.minZ,b.maxZ].every(Number.isFinite)&&b.maxY-b.minY>12).sort((a,b)=>(b.maxY-b.minY)-(a.maxY-a.minY))[0];
 assert(tower,'actual surveyed tower box available');
 const eye=[tower.maxX+1.05,(tower.minY+tower.maxY)/2,(tower.minZ+tower.maxZ)/2],pose={position:eye,target:[eye[0]+8,eye[1],eye[2]],hideOwn:false};
 const input={previous:1,phase:'flying',mode:'drone',cameraMode:0,transitioning:false,pose,player:[eye[0]+7,eye[1],eye[2]],agl:120,cameraAGL:120,fov:72,aspect:3.2};
 assert.equal(aerialDepthNear({...input,boxes:[]}),1);
 assert.equal(aerialDepthNear({...input,boxes:[tower]}),.075,'actual tower corner-volume forces old near plane');
 console.log(JSON.stringify({stage:'actual-tower-guard-pass',tower:{minX:tower.minX,maxX:tower.maxX,minY:tower.minY,maxY:tower.maxY,minZ:tower.minZ,maxZ:tower.maxZ},eye,near:.075,isolatedGuard:true}));

 const options=[[-130,380],[-150,390],[-220,355],[-285,330],[-250,405],[-100,420],[-350,350]];
 const open=options.map(([x,z])=>({x,z,...globalThis.__qaFlightProbe({x,z})})).find(a=>a.water?.kind==='sea'&&a.placed.y<81&&!a.boxes.some(b=>b.maxY>1&&b.minY<125));
 assert(open,'unobstructed actual open sea');aim(open.x,open.z);for(let i=0;i<12;i++)step(100);projection(1);
 const probe=globalThis.__qaFlightProbe(lastState),sea=probe.water?.level;assert(Number.isFinite(sea));
 assert(!probe.boxes.some(b=>b.maxY>1&&b.minY<125),'actual flight column has no collider');
 assert.equal(probe.descendingTarget.y,120,'placement preserves actual high position');assert.equal(probe.descendingTarget.height,80,'placement no longer resets an unobstructed lower target');
 const stateCopy=()=>({x:lastState.x,y:lastState.y,z:lastState.z,height:lastState.height,rideMode:lastState.rideMode,phase:globalThis.__qaControls.phase});
 const settle=(n=15)=>{for(let i=0;i<n;i++)step(100)};
 const first=stateCopy();let held=0;
 down('q');
 for(;held<200&&lastState.height>sea+84;held++){step(100);if(held%25===0)console.log(JSON.stringify({stage:'held-Q',frame:held,state:stateCopy(),active:globalThis.__qaControls.active}));}
 up('q');settle();
 const middle=stateCopy(),midProjection=projection(1);
 assert(held<200&&middle.y-sea>70&&middle.y-sea<90,JSON.stringify({first,middle,held,sea}));
 assert(first.height-middle.height>20&&first.y-middle.y>20,'sustained actual descent, not tiny per-frame easing');
 console.log(JSON.stringify({stage:'sea-Q-pass',first,middle,held,probe,midProjection}));
 // A real touch hold, not a fabricated internal target or tap burst.
 const lower=q('[data-down]');assert(lower&&!lower.hidden);
 const pointer=(type)=>lower.dispatchEvent(new win.PointerEvent(type,{pointerId:17,pointerType:'touch',button:0,bubbles:true,cancelable:true}));
 // Hostless Happy DOM has no physical capture in some versions. Supply a
 // harmless capture surface if missing; all controller handlers are real.
 if(typeof lower.setPointerCapture!=='function')lower.setPointerCapture=()=>{};
 if(typeof lower.releasePointerCapture!=='function')lower.releasePointerCapture=()=>{};
 pointer('pointerdown');step(100);assert.equal(globalThis.__qaControls.heightButton,-1,'actual touch Lower is held');
 let touchFrames=0;for(;touchFrames<150&&lastState.height>sea+57;touchFrames++)step(100);
 pointer('pointerup');step(100);assert.equal(globalThis.__qaControls.heightButton,0,'actual touch release clears input');
 settle();const low=stateCopy(),lowProjection=projection(.075);
 assert(touchFrames<150&&low.y-sea<65&&middle.y-low.y>15,JSON.stringify({middle,low,touchFrames}));
 // Actual accessible Lower click adjusts target once and settles.
 const clickStart=stateCopy();lower.dispatchEvent(new win.MouseEvent('click',{bubbles:true,detail:0}));settle(20);
 assert(Math.abs(lastState.height-(clickStart.height-.8))<.05&&lastState.y<clickStart.y,'accessible Lower preserves commanded altitude');
 console.log(JSON.stringify({stage:'sea-touch-pass',middle,low,touchFrames,lowProjection,accessibleClick:stateCopy()}));

 // A real retained coastal shelf tests corrected render-only ground/contact
 // shadow and the already verified Goldie physical placement.
 aim(-65,335);const shelfFloor=h(lastState);let shelfFrames=0;
 down('q');for(;shelfFrames<180&&lastState.height>shelfFloor+11;shelfFrames++)step(100);up('q');settle(20);
 projection(.075);assert(shelfFrames<180&&lastState.y-shelfFloor<13);
 const shadow=globalThis.__qaDroneShadow,shadowFloor=h(lastState);assert(shadow?.visible,'actual coastal contact shadow remains visible');assert(Math.abs(shadow.position.y-shadowFloor-.085)<.002,JSON.stringify({state:lastState,shadowY:shadow.position.y,shadowFloor}));
 console.log(JSON.stringify({stage:'actual-shadow-pass',shadowY:shadow.position.y,shadowFloor,state:stateCopy()}));
 const beforeWalk=stateCopy();tap('f');for(let i=0;i<10;i++){await sleep(0);step(100)}
 assert.equal(lastState.rideMode,'walk');projection(.075);assert(Math.hypot(lastState.x-beforeWalk.x,lastState.z-beforeWalk.z)<10);
 const correctFloor=h(lastState);assert(Math.abs(lastState.y-correctFloor-.025)<.07);
 const start=stateCopy();turn(-Math.PI/2);down('w');for(let i=0;i<25;i++)step(100);up('w');settle(10);
 assert(Math.hypot(lastState.x-start.x,lastState.z-start.z)>2);assert(Math.abs(lastState.y-h(lastState)-.025)<.09);
 let goldie;for(let i=0;i<100;i++){await sleep(15);step(100);rendererStats.scene.traverse(o=>{if(o.name?.startsWith('Goldie')&&o.userData.character)goldie=o});if(goldie?.visible&&goldie.userData.character.mesh?.visible)break;}
 assert(goldie?.visible,'Goldie visible in actual outdoor scene');const gp=goldie.position;assert(Math.abs(gp.y-h(gp))<.22);assert(rendererStats.camera.position.y>h(rendererStats.camera.position));
 console.log(JSON.stringify({stage:'actual-walk-goldie-pass',beforeWalk,start,walk:stateCopy(),goldie:gp.toArray(),goldieFloor:h(gp),camera:rendererStats.camera.position.toArray()}));
 tap('f');assert.equal(lastState.rideMode,'drone');
 // Return naturally to the proven dry landing location, then descend and land.
 aim(-55,321);const dryFloor=h(lastState),dryStart=stateCopy();
 let dryFrames=0;down('q');for(;dryFrames<180&&lastState.height>dryFloor+6;dryFrames++)step(100);up('q');settle(20);
 const preLand=stateCopy();assert(dryFrames<180&&preLand.y<dryFloor+9&&preLand.y>dryFloor+2,JSON.stringify({dryFloor,dryStart,preLand,dryFrames}));
 const land=q('[data-land]');assert(land&&!land.hidden&&!land.disabled,JSON.stringify({dryFloor,preLand,button:land?.textContent}));land.click();settle(70);
 assert.equal(q('.drone-interface').dataset.playerMode,'drone');
 const landedFloor=h(lastState);assert(Math.abs(lastState.y-landedFloor-SKID_CLEARANCE)<.30,JSON.stringify({state:lastState,landedFloor,landButton:land.textContent}));
 assert(land.textContent.includes('Take off'),'actual landing completed on dry terrain');projection(.075);
 console.log(JSON.stringify({stage:'dry-landing-pass',dryStart,preLand,dryFrames,landed:stateCopy(),landedFloor,button:land.textContent}));
 click('.flight-quick [data-exit]');stop=null;assert(!q('.drone-interface'));
 }finally{stop?.();await server.close();win.happyDOM.cancelAsync();}
