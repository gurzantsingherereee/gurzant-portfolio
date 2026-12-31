// Actual mountain-to-capital rail interchange proof at emulated iPhone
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
 const deadline=Date.now()+240000;while(!done&&Date.now()<deadline){await sleep(10);if(q('[data-skip-launch]')&&!q('[data-skip-launch]').disabled)q('[data-skip-launch]').click();step()}
 assert(done,'full startup timeout');await launched;if(initError)throw initError;assert.equal(typeof stop,'function');
 const overlay=q('.drone-interface');assert(overlay);assert.equal(overlay.style.getPropertyValue('--flight-vp-width'),'812px');assert.equal(overlay.style.getPropertyValue('--flight-vp-left'),'47px');assert.equal(doc.body.style.position,'fixed');assert.equal(rendererStats.w,812);assert.equal(rendererStats.h,375);if(desktop){assert(rendererStats.r<=1);assert(812*375*rendererStats.r**2<=750001)}else{assert(rendererStats.r<.88);assert(812*375*rendererStats.r**2<=250001)}assert.equal(renderer.shadowMap.enabled,false);
 for(let i=0;i<22;i++)step();if(q('[data-skip-sweep]')&&!q('.sweep-label').hidden)q('[data-skip-sweep]').click();if(q('[data-skip-zone]')&&!q('.zone-cinematic').hidden)q('[data-skip-zone]').click();


 // Actual public-entry UI, station approach, scheduled ride and platform exit.
 const state=()=>{const txt=q('[data-air-debug]').textContent,m=txt.match(/XYZ ([-\d.]+) \/ ([-\d.]+) \/ ([-\d.]+)/);return {x:Number(m?.[1]),y:Number(m?.[2]),z:Number(m?.[3]),rideMode:q('.drone-interface').dataset.playerMode};};
 click('[data-menu]');click('[data-metro]');assert(!q('[aria-label="Metro destination station"]'));click('[data-dialog-close]');
 click('[data-places]');assert(q('[data-place=rail-north-ridge-westbound]'),'new physical station must be in Places');click('[data-place=rail-north-ridge-westbound]');if(!q('[data-travel-skip]').hidden)click('[data-travel-skip]');for(let i=0;i<20;i++)step(130);assert.equal(overlay.dataset.playerPhase,'flying');
 const arrival=state();console.log('actual Places arrival',arrival);assert(Math.hypot(arrival.x+117.9047,arrival.z+2612)<1);
 const rail=rendererStats.scene.getObjectByName('AIR North Quarter – Mountain Overlook – Sylvan through railway');assert(rail,'actual new regional line mounted');
 // Reconstruct the actual authored 2.2m-wide walkway centreline from each
 // physical pair of strip triangles (not a fixture's guessed coordinates).
 // Positions read from loaded mesh geometry; input simulation remains normal.
 function approachCentreline(mesh){
  const a=mesh.geometry.attributes.position,pts=[],point=i=>new T.Vector3().fromBufferAttribute(a,i).applyMatrix4(mesh.matrixWorld);
  assert(a.count%6===0);
  for(let i=0;i<a.count;i+=6){const al=point(i),ar=point(i+3),bl=point(i+1).distanceTo(ar)<.0001?point(i+2):point(i+1),br=point(i+4).distanceTo(bl)<.0001?point(i+5):point(i+4);const start=al.clone().add(ar).multiplyScalar(.5),end=bl.clone().add(br).multiplyScalar(.5);if(i===0)pts.push(start);else assert(pts.at(-1).distanceTo(start)<.004,'ramp continuity');pts.push(end);}
  return pts;
 }
 rail.updateMatrixWorld(true);const approachMeshes=[];rail.traverse(o=>{if(o.isMesh&&o.name==='Physical mountain station approach')approachMeshes.push(o)});assert.equal(approachMeshes.length,12);
 const originApproach=[...approachCentreline(approachMeshes[9]),...approachCentreline(approachMeshes[4])],marketApproach=rail.userData.railSurvey.approaches[5].map(p=>new T.Vector3(p.x,p.y,p.z));assert(Math.hypot(arrival.x-originApproach[0].x,arrival.z-originApproach[0].z)<1,'Places reaches actual approach');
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


 const north={x:-155,z:-2664};walkControls([...originApproach,north],'Actual North Ridge road to westbound island');
 click('[data-menu]');click('[data-metro]');const d=q('[aria-label="Metro destination station"]');assert(d);assert.deepEqual(Array.from(d.options).map(o=>o.value),['rail-north-quarter-interchange','rail-mountain-interchange','rail-westbound-transfer','rail-north-ridge-road','rail-west-ridge-market','rail-west-ridge-sylvan-interchange','rail-sylvan-east-approach','rail-sylvan-west-bank']);d.value='rail-west-ridge-market';const board=Array.from(q('[data-dialog]').querySelectorAll('button')).find(b=>b.textContent==='Board metro');assert(board&&!board.disabled);board.click();if(!q('[data-train-fastwait]').hidden)click('[data-train-fastwait]');let aboard=0;for(let n=0;n<4800;n++){step(130);if(q('[data-train-view=forward]')){aboard++;assert(q('[data-train-arrive]').hidden)}if(overlay.dataset.playerPhase==='flying')break;}assert(aboard>3000,'full actual train motion');assert.equal(overlay.dataset.playerPhase,'flying');for(let i=0;i<8;i++)step(130);const end=state();console.log('Actual West Ridge Market platform exit',end,'aboardFrames',aboard);assert.equal(end.rideMode,'walk');assert(Math.hypot(end.x+18630.24279,end.z+7899.31328)<.7);
 // After the train opens doors at the *real* destination, leave its island,
 // walk every actual ramp segment using keyboard and reach the original town
 // sidewalk. No new Places jump, offset or success threshold.
 walkControls([end,...marketApproach.slice().reverse()],'Actual West Ridge platform to public market sidewalk');
 const exit=avatar().position.clone(),entry=marketApproach[0];assert(Math.hypot(exit.x-entry.x,exit.z-entry.z)<.36);
 rendererStats.scene.updateMatrixWorld(true);const actualSidewalk=[];rendererStats.scene.traverse(o=>{if(o.isMesh&&o.name==='West Ridge actual walk')actualSidewalk.push(o)});assert(actualSidewalk.length>0,'actual West Ridge public sidewalk mounted');
 const ray=new T.Raycaster(new T.Vector3(exit.x,exit.y+4,exit.z),new T.Vector3(0,-1,0));const hit=ray.intersectObjects(actualSidewalk,false)[0];assert(hit&&Math.abs(hit.point.y-exit.y)<.45,'walk exit stands on actual market sidewalk mesh');
 console.log('Actual market public sidewalk',JSON.stringify({player:exit,sidewalkY:hit.point.y,approachMetres:marketApproach.slice(1).reduce((n,p,i)=>n+p.distanceTo(marketApproach[i]),0)}));
 click('[data-menu]');click('[data-reset]');for(let i=0;i<8;i++)step(130);assert.equal(state().rideMode,'drone');click('.flight-quick [data-exit]');stop=null;assert(!q('.drone-interface'));console.log('Actual integrated 19km West Ridge Market service: road access, station-only ride, arrived and walked actual market sidewalk, Reset and Exit PASS (CPU renderer).');
}finally{stop?.();await server.close();win.happyDOM.cancelAsync();}
