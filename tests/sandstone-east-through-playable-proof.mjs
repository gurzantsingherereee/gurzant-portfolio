// Actual Sandstone–East Reach through railway proof at emulated iPhone
// landscape/portrait or desktop cadence (--desktop). Renderer is an instrumented
// CPU double; ideal RAF timestamps test scheduling, not GPU or device FPS.
import assert from 'node:assert/strict';
import {Window} from 'happy-dom';
import {createServer} from 'vite';
import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';
installGLTFTestTransport();
const desktop=process.argv.includes('--desktop'),target=desktop?60:30,short=process.argv.includes('--short'),all=process.argv.includes('--all'),eastWalk=process.argv.includes('--east-walk'),startIndex=eastWalk?3:all?0:1;assert(Number(short)+Number(all)+Number(eastWalk)<=1);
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
 let done=false,initError;const launched=startDrone({entry:q('#entry'),onExit:()=>{},runtime:{forceLow:true,skipStartHub:true,coordinatedRailReview:process.argv.includes('--review'),createRenderer:()=>renderer,createAudio:()=>audio}}).then(v=>{stop=v;done=true},e=>{initError=e;done=true});
 for(let i=0;i<80&&!done;i++){await sleep(0);if(q('[data-skip-launch]')&&!q('[data-skip-launch]').disabled)q('[data-skip-launch]').click();step()}
 await launched;if(initError)throw initError;assert.equal(typeof stop,'function');
 const overlay=q('.drone-interface');assert(overlay);assert.equal(overlay.style.getPropertyValue('--flight-vp-width'),'812px');assert.equal(overlay.style.getPropertyValue('--flight-vp-left'),'47px');assert.equal(doc.body.style.position,'fixed');assert.equal(rendererStats.w,812);assert.equal(rendererStats.h,375);if(desktop){assert(rendererStats.r<=1);assert(812*375*rendererStats.r**2<=750001)}else{assert(rendererStats.r<.88);assert(812*375*rendererStats.r**2<=250001)}assert.equal(renderer.shadowMap.enabled,false);
 for(let i=0;i<22;i++)step();if(q('[data-skip-sweep]')&&!q('.sweep-label').hidden)q('[data-skip-sweep]').click();if(q('[data-skip-zone]')&&!q('.zone-cinematic').hidden)q('[data-skip-zone]').click();


 // Actual integrated world UI: no injected state. Follow input-controlled
 // walker mesh position along the surveyed physical regional ramp.
 const state=()=>{const txt=q('[data-air-debug]').textContent,m=txt.match(/XYZ ([-\d.]+) \/ ([-\d.]+) \/ ([-\d.]+)/);return {x:Number(m?.[1]),y:Number(m?.[2]),z:Number(m?.[3]),rideMode:q('.drone-interface').dataset.playerMode};};
 click('[data-menu]');click('[data-metro]');assert(!q('[aria-label="Metro destination station"]'));click('[data-dialog-close]');
 const startPlace=eastWalk?'rail-east-reach-approach':all?'rail-east-country-onward':'rail-sandstone-approach';click('[data-places]');assert(q(`[data-place=${startPlace}]`),'physical origin station exists');click(`[data-place=${startPlace}]`);
 if(!q('[data-travel-skip]').hidden)click('[data-travel-skip]');for(let i=0;i<15;i++)step(130);
 assert.equal(overlay.dataset.playerPhase,'flying');const access=state();console.log('Actual Places arrival over unchanged origin road mouth',access);
 const rail=rendererStats.scene.getObjectByName('AIR East Country – Sandstone – East Reach through railway');assert(rail,'actual assembled East Reach rail');const survey=rail.userData.railSurvey;assert(survey.complete&&survey.length>96800&&survey.length<96810&&survey.roadDistanceRemaining===300);const goal=short?2:3,station=survey.stations[startIndex],farStation=survey.stations[goal],controls=survey.approaches[startIndex],farPath=survey.approaches[goal];assert(farStation.id===(short?'rail-sandstone-east-interchange':'rail-east-reach-approach'));assert(Math.hypot(access.x-station.access.x,access.z-station.access.z)<1.1);console.log('Actual integrated through survey',JSON.stringify({length:survey.length,join:survey.sandstoneEastJoin,stations:survey.stations,approaches:survey.approaches.map(a=>a.length)}));
 click('[data-menu]');click('[data-ride]');click('[data-ride-id=walk]');for(let i=0;i<15;i++)step(130);assert.equal(state().rideMode,'walk');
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



 walkControls([...controls.filter((_,i)=>i%2===0),controls.at(-1),station],'Physical original road entrance to origin platform');
 click('[data-menu]');click('[data-metro]');const dest=q('[aria-label="Metro destination station"]');assert(dest);if(process.argv.includes('--review')){const review=rendererStats.scene.getObjectByName('AIR coordinated national railway · review only');assert(review,JSON.stringify(rendererStats.scene.userData.throughReviewError||{}));assert(survey.stations.filter((_,i)=>i!==startIndex).every(s=>Array.from(dest.options).some(o=>o.value===s.id&&!o.textContent.includes('national through review'))),'existing Eastern local tickets remain available on original shared platform');}else assert.deepEqual(Array.from(dest.options).map(o=>o.value),survey.stations.filter((_,i)=>i!==startIndex).map(s=>s.id));dest.value=eastWalk?survey.stations[0].id:farStation.id;
 const board=Array.from(q('[data-dialog]').querySelectorAll('button')).find(b=>b.textContent==='Board metro');assert(board&&!board.disabled);if(eastWalk){click('[data-dialog-close]');assert(Math.hypot(avatar().position.x-station.x,avatar().position.z-station.z)<.8);console.log('East Reach platform reached on foot, authentic station ticket panel verified',JSON.stringify(state()));}else{board.click();if(!q('[data-train-fastwait]').hidden)click('[data-train-fastwait]');
 let aboard=0,maxChunks=0,trainId=null,crossed=false,stoppedEast=false,stoppedSouth=false;const cameraSamples=[],duration=survey.legTravel.slice(startIndex,goal).reduce((a,b)=>a+b,0)+7*(goal-startIndex-1);
 for(let n=0;n<Math.ceil((duration+30)/.13);n++){step(130);if(q('[data-train-view=forward]')){aboard++;assert(q('[data-train-arrive]').hidden,'no skip during train journey');maxChunks=Math.max(maxChunks,rail.children.filter(o=>o.name.startsWith('Streamed railway physical chunk')).length);const eye=rendererStats.cam.position,groups=rail.children.filter(o=>o.name.startsWith('Actual scenic blue mountain passenger train')).sort((a,b)=>Math.hypot(a.position.x-eye.x,a.position.z-eye.z)-Math.hypot(b.position.x-eye.x,b.position.z-eye.z)),g=groups[0];if(g?.userData.cedarTrainId){if(!trainId)trainId=g.userData.cedarTrainId;assert.equal(g.userData.cedarTrainId,trainId);if(g.position.x>20050&&g.position.x<20140&&g.position.z>19526&&g.position.z<19600)crossed=true;if(g.userData.cedarDwell&&g.userData.cedarStation===2)stoppedEast=true;if(g.userData.cedarDwell&&g.userData.cedarStation===1)stoppedSouth=true;}if(n%500===0){cameraSamples.push({x:g?.position.x,z:g?.position.z,trainId,stoppedEast,stoppedSouth,crossed});console.log('Journey frame',n,cameraSamples.at(-1));}}if(overlay.dataset.playerPhase==='flying')break;}
 assert(aboard*.13>=duration-.5,'actual full scheduled station journey');assert(crossed&&trainId&&(short||stoppedEast)&&(!all||stoppedSouth),'physical connector and same train');assert(maxChunks<=9&&maxChunks>0);assert.equal(overlay.dataset.playerPhase,'flying');for(let i=0;i<8;i++)step(130);
 const arrival=state();console.log('Actual direct station exit',JSON.stringify({arrival,aboard,maxChunks,trainId,crossed,stoppedEast,stoppedSouth,cameraSamples}));assert.equal(arrival.rideMode,'walk');assert(Math.hypot(arrival.x-farStation.x,arrival.z-farStation.z)<.8&&Math.abs(arrival.y-farStation.arrival.y)<.5);
 }
 const farControls=farPath.slice().reverse(),farTie=farStation.access;
 if(overlay.classList.contains('flight-menu-open'))click('[data-menu]');walkControls([farStation,...farControls.filter((_,i)=>i%2===0),farTie],'Actual destination ramp to original highway entrance');assert(Math.hypot(avatar().position.x-farTie.x,avatar().position.z-farTie.z)<.8);
 if(!short){ assert(survey.gatewayWalk.length>120,'actual remaining road to East Reach service');
 walkControls([farTie,...survey.gatewayWalk.filter((_,i)=>i%2===0),survey.gatewayWalk.at(-1)],'Actual remaining highway walk to East Reach service gateway');
 const gateway=survey.gatewayWalk.at(-1);assert(Math.hypot(avatar().position.x-gateway.x,avatar().position.z-gateway.z)<.8);
}
 click('[data-menu]');click('[data-metro]');assert(!q('[aria-label="Metro destination station"]'));click('[data-dialog-close]');
 click('[data-menu]');click('[data-reset]');for(let i=0;i<8;i++)step(130);assert.equal(state().rideMode,'drone');click('.flight-quick [data-exit]');stop=null;assert(!q('.drone-interface'));
 console.log(eastWalk?'Actual East Reach origin road → platform → original highway → service gateway, off-platform rejection, Reset/Exit PASS (CPU renderer)':'Actual origin → direct same train across connector → chosen station, Reset/Exit PASS (CPU renderer)');
}finally{stop?.();await server.close();win.happyDOM.cancelAsync();}
