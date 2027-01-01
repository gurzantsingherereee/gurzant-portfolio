// Actual Sandstone–East Reach through railway proof at emulated iPhone
// landscape/portrait or desktop cadence (--desktop). Renderer is an instrumented
// CPU double; ideal RAF timestamps test scheduling, not GPU or device FPS.
import assert from 'node:assert/strict';
import {Window} from 'happy-dom';
import {createServer} from 'vite';
import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';
installGLTFTestTransport();
const desktop=process.argv.includes('--desktop'),target=desktop?60:30,short=process.argv.includes('--short'),all=process.argv.includes('--all'),eastWalk=process.argv.includes('--east-walk'),startIndex=2;assert(Number(short)+Number(all)+Number(eastWalk)<=1);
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
 let done=false,initError;const launched=startDrone({entry:q('#entry'),onExit:()=>{},runtime:{forceLow:true,skipStartHub:true,coordinatedRailReview:true,createRenderer:()=>renderer,createAudio:()=>audio}}).then(v=>{stop=v;done=true},e=>{initError=e;done=true});
 for(let i=0;i<80&&!done;i++){await sleep(0);if(q('[data-skip-launch]')&&!q('[data-skip-launch]').disabled)q('[data-skip-launch]').click();step()}
 await launched;if(initError)throw initError;assert.equal(typeof stop,'function');
 const overlay=q('.drone-interface');assert(overlay);assert.equal(overlay.style.getPropertyValue('--flight-vp-width'),'812px');assert.equal(overlay.style.getPropertyValue('--flight-vp-left'),'47px');assert.equal(doc.body.style.position,'fixed');assert.equal(rendererStats.w,812);assert.equal(rendererStats.h,375);if(desktop){assert(rendererStats.r<=1);assert(812*375*rendererStats.r**2<=750001)}else{assert(rendererStats.r<.88);assert(812*375*rendererStats.r**2<=250001)}assert.equal(renderer.shadowMap.enabled,false);
 for(let i=0;i<22;i++)step();if(q('[data-skip-sweep]')&&!q('.sweep-label').hidden)q('[data-skip-sweep]').click();if(q('[data-skip-zone]')&&!q('.zone-cinematic').hidden)q('[data-skip-zone]').click();


 // Actual integrated world UI: no injected state. Follow input-controlled
 // walker mesh position along the surveyed physical regional ramp.
 const state=()=>{const txt=q('[data-air-debug]').textContent,m=txt.match(/XYZ ([-\d.]+) \/ ([-\d.]+) \/ ([-\d.]+)/);return {x:Number(m?.[1]),y:Number(m?.[2]),z:Number(m?.[3]),rideMode:q('.drone-interface').dataset.playerMode};};
 click('[data-menu]');click('[data-metro]');assert(!q('[aria-label="Metro destination station"]'));click('[data-dialog-close]');
 const startPlace='rail-sandstone-east-interchange';click('[data-places]');assert(q(`[data-place=${startPlace}]`),'physical origin station exists');click(`[data-place=${startPlace}]`);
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



 const review=rendererStats.scene.getObjectByName('AIR coordinated national railway · review only');assert(review,JSON.stringify(rendererStats.scene.userData.throughReviewError||{reason:'review root absent'}));const meta=review.userData.throughReview;assert(meta.reviewOnly&&meta.departures===.3&&meta.stations.length===8);walkControls([...controls.filter((_,i)=>i%2===0),controls.at(-1),station],'Actual Sandstone East unchanged road entrance to original shared platform');
 click('[data-menu]');click('[data-metro]');const dest=q('[aria-label="Metro destination station"]');assert(dest);const raw=farStation.id,key='national-through-review:'+raw,oldChoice=Array.from(dest.options).find(o=>o.value===raw),newChoice=Array.from(dest.options).find(o=>o.value===key);assert(oldChoice&&oldChoice.textContent.includes('regional shuttle')&&!oldChoice.textContent.includes('national through review'),'unchanged original local raw option remains');assert(newChoice&&newChoice.textContent.includes('national through review')&&newChoice.textContent.includes('game days'),'actual distinct through service option');assert(q('[data-through-review-notice]')?.textContent.includes('0.3 departures per game day'));console.log('Actual shared station distinct local/through options',JSON.stringify({local:oldChoice.textContent,through:newChoice.textContent}));dest.value=key;const board=Array.from(q('[data-dialog]').querySelectorAll('button')).find(b=>b.textContent==='Board metro');assert(board&&!board.disabled);board.click();const wait=q('[data-train-fastwait]'),cancel=q('[data-train-arrive]'),metroWindow=q('.metro-window');assert(!wait.hidden);click('[data-train-fastwait]');
 const groups=[];review.traverse(o=>{if(o.isGroup&&o.name.startsWith('Inactive national through coach'))groups.push(o)});assert.equal(groups.length,6);let aboard=0,trainId=null,lane=null,travelled=0,maxPhysicalStep=0,lastMiddle=null,cabinFrames=0,stops=new Set(),lastForward=null,lastCabin=null;
 for(let i=0;i<13000;i++){step(130);if(overlay.dataset.playerPhase==='flying'&&aboard)break;if(overlay.dataset.playerPhase==='metro'&&!metroWindow.classList.contains('station-wait')){aboard++;assert(wait.hidden&&cancel.hidden,'no journey skipping after real board');if(aboard===1){lastForward=q('[data-train-view=forward]');lastCabin=q('[data-train-view=cabin]');assert(lastForward&&lastCabin);}if(aboard===5){lastCabin.click();step(130);assert.equal(rendererStats.cam.fov,68);}if(metroWindow.dataset.cabinView!==undefined)cabinFrames++;if(aboard===75){lastForward.click();step(130);assert.equal(rendererStats.cam.fov,60);}const eye=rendererStats.cam.position,visible=groups.filter(g=>g.visible&&g.userData.cedarTrainId?.startsWith('national-through-')).sort((a,b)=>Math.hypot(a.position.x-eye.x,a.position.z-eye.z)-Math.hypot(b.position.x-eye.x,b.position.z-eye.z));if(!trainId&&visible.length){trainId=visible[0].userData.cedarTrainId;lane=Number(trainId.at(-1));}assert(trainId);const current=visible.filter(g=>g.userData.cedarTrainId===trainId);assert.equal(current.length,3);assert(Math.min(...current.map(g=>Math.hypot(g.position.x-eye.x,g.position.z-eye.z)))<100,'camera remains on selected same national consist');const middle=current.find(g=>g.userData.cedarCoachIndex===1);assert(middle);if(lastMiddle){const d=Math.hypot(middle.position.x-lastMiddle.x,middle.position.z-lastMiddle.z);assert(d<25,'no per-frame teleport');travelled+=d;maxPhysicalStep=Math.max(maxPhysicalStep,d);}lastMiddle=middle.position.clone();if(middle.userData.cedarDwell&&Number.isFinite(middle.userData.cedarStation))stops.add(middle.userData.cedarStation);if(aboard%1000===0)console.log('Actual terminal leg checkpoint (not completion)',JSON.stringify({aboard,trainId,travelled,maxPhysicalStep,stops:[...stops],x:eye.x,z:eye.z}));}}
 assert(aboard>9000&&trainId&&travelled>69800&&travelled<70200&&cabinFrames>0&&stops.has(6)&&stops.has(7),JSON.stringify({aboard,trainId,travelled,maxPhysicalStep,cabinFrames,stops:[...stops]}));assert.equal(overlay.dataset.playerPhase,'flying');for(let i=0;i<8;i++)step(130);const arrival=state(),platform=meta.platforms[lane][7];assert.equal(arrival.rideMode,'walk');assert(Math.hypot(arrival.x-platform.arrival.x,arrival.z-platform.arrival.z)<2.3&&Math.abs(arrival.y-platform.arrival.y)<.5,JSON.stringify({arrival,platform}));console.log('Actual final Sandstone East to East Reach through terminal arrival on same three coaches',JSON.stringify({arrival,trainId,lane,aboard,travelled,maxPhysicalStep,stops:[...stops],cabinFrames}));
 const reverse=p=>p.slice().reverse(),samplePath=p=>[...p.filter((_,i)=>i%2===0),p.at(-1)];walkControls([platform.arrival,...samplePath(reverse(meta.eastWalks[lane])),...samplePath(reverse(meta.eastAccess))],'Actual final independent East Reach through platform to unchanged highway mouth');assert(Math.hypot(avatar().position.x-meta.eastAccess[0].x,avatar().position.z-meta.eastAccess[0].z)<.8);click('[data-menu]');click('[data-metro]');assert(!q('[aria-label="Metro destination station"]'));click('[data-dialog-close]');click('[data-menu]');click('[data-reset]');for(let i=0;i<8;i++)step(130);assert.equal(state().rideMode,'drone');click('.flight-quick [data-exit]');stop=null;assert(!q('.drone-interface'));console.log('PASS actual separate Sandstone East to East Reach through terminal leg and physical exit. Not end-to-end Cedar proof; no public activation.');
}finally{stop?.();await server.close();win.happyDOM.cancelAsync();}
