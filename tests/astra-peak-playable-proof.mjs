// Full actual production world with a CPU renderer double. Test-only in-memory
// instrumentation exposes finalized plan APIs and places the fixture at
// sampled starting points, not a gameplay teleport or production debug hook.
// Every movement after setup uses the public keyboard + ride controller.
// NOT a hardware FPS claim; full 10.3km hike isn't simulated end to end.
import assert from 'node:assert/strict';
import * as T from 'three';
import {Window} from 'happy-dom';
import {createServer} from 'vite';
import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';
import {ASTRA_PEAK,astraTrailPoint,astraDistance} from '../assets/drone/astra-peak-geography.js';
installGLTFTestTransport();
const desktop=process.argv.includes('--desktop'),rate=desktop?60:30,surveyOnly=process.argv.includes('--survey-only');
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
const server=await createServer({configFile:false,server:{middlewareMode:true,hmr:false,preTransformRequests:false},optimizeDeps:{noDiscovery:true,include:[]},appType:'custom',plugins:[{name:'read-only-astra-full-world-proof',enforce:'pre',transform(src,id){if(!id.endsWith('/assets/drone/world.js'))return;const a='if(westCorridor){astraShoulder=planAstraShoulder',b='regionMap=createContinentMap(';assert.equal(src.split(a).length,2);assert.equal(src.split(b).length,2);return src.replace(a,'const astraProofOriginalProfile=extended;'+a).replace(b,'globalThis.__astraProof={original:astraProofOriginalProfile,extended,astraShoulder,astraSnow,astraTrail,regionSolids,regionalRoadAt,regionalShuttle,airfields,westCorridor,model,continent,worldTerrain,getCharterPlan,charterCeiling,readState:()=>({...state,rideMode}),placeFixture:(p)=>{if(rideMode!=="drone")setRide("drone");clearInput();automatic=null;cruiseTarget=null;Object.assign(state,{...p,height:p.y,yaw:p.yaw??0,vx:0,vz:0,walking:false});firstFrame=true;continent.prepare(state);continent.update(state);},baselineCharter:(from,to)=>{const old=continent,baseline=createContinentalTerrain(new T.Scene(),{profile:astraProofOriginalProfile,tier:"low",photoFoliage:false});try{continent=baseline;return planCharter(from,to,astraProofOriginalProfile,{ceilingAt:charterCeiling});}finally{continent=old;baseline.dispose();}}};'+b);}}]});
let stop;
try{
 const {startDrone}=await server.ssrLoadModule('/assets/drone/world.js');
 const {CHARTER_VERIFIED_ROUTES}=await server.ssrLoadModule('/assets/drone/civil-charter.js');
 const rendererStats={r:0,w:0,h:0,renders:0,scene:null,camera:null};
 const renderer={setPixelRatio(v){rendererStats.r=v},setSize(w,h){rendererStats.w=w;rendererStats.h=h},shadowMap:{},render(scene,cam){rendererStats.renders++;rendererStats.scene=scene;rendererStats.camera=cam},dispose(){},forceContextLoss(){}};
 const audio={radio(){},mute(){},volume(){},visible(){},motor(){},ambient(){},effect(){},close(){}};
 let done=false,initError;const launched=startDrone({entry:q('#entry'),onExit:()=>{},runtime:{forceLow:true,skipStartHub:true,createRenderer:()=>renderer,createAudio:()=>audio}}).then(v=>{stop=v;done=true},e=>{initError=e;done=true});
 const startupDeadline=Date.now()+240000;while(!done&&Date.now()<startupDeadline){await sleep(10);if(q('[data-skip-launch]')&&!q('[data-skip-launch]').disabled)q('[data-skip-launch]').click();step()}
 await launched;if(initError)throw initError;assert.equal(typeof stop,'function');for(let i=0;i<15;i++)step();if(q('[data-skip-sweep]')&&!q('.sweep-label').hidden)q('[data-skip-sweep]').click();if(q('[data-skip-zone]')&&!q('.zone-cinematic').hidden)q('[data-skip-zone]').click();
 const data=globalThis.__astraProof;assert(data&&data.astraShoulder,'actual finalized road shoulder passed');assert(data.extended.astraPeak);
 const {astraShoulder:ramp,original,extended:p}=data;
 console.log('actual shoulder ramp',JSON.stringify({grade:ramp.maxGrade,length:ramp.length,width:ramp.width,start:ramp.start,end:ramp.end,triangles:ramp.triangles.length}));
 assert(ramp.maxGrade<=.17&&ramp.width===3&&ramp.length===4.5);
 assert.equal(p.heightAt(ASTRA_PEAK.x,ASTRA_PEAK.z),1450);
 let n=0,gmax=0,cross=0,last,length=0;for(let r=ASTRA_PEAK.radius;r>=0;r--){const a=astraTrailPoint(r),y=p.heightAt(a.x,a.z);assert(!p.waterAt(a.x,a.z,1.5));assert(!data.regionalShuttle.reserve(a.x,a.z,1.5));assert(!data.airfields.near(a.x,a.z,1.5));n++;if(last){const d=Math.hypot(a.x-last.x,a.z-last.z),dx=(a.x-last.x)/d,dz=(a.z-last.z)/d;gmax=Math.max(gmax,(y-last.y)/d);length+=d;cross=Math.max(cross,Math.abs(p.heightAt(a.x-dz*1.5,a.z+dx*1.5)-p.heightAt(a.x+dz*1.5,a.z-dx*1.5))/3)}last={...a,y}}
 assert(gmax<.25&&cross<.025);console.log('actual full trail surface sample',JSON.stringify({n,gmax,cross,length}));
 for(const r of CHARTER_VERIFIED_ROUTES){const from=data.airfields.sites.find(s=>s.spec.id===r.from),to=data.airfields.sites.find(s=>s.spec.id===r.to),plan=data.getCharterPlan(from,to),prior=data.baselineCharter(from,to);assert(plan&&prior);assert.deepEqual(plan.legs,prior.legs);assert.deepEqual(plan.stats,prior.stats);console.log('exact charter preserved',JSON.stringify({route:plan.id,duration:plan.duration,clearance:plan.stats.minAirClearance}));}
 assert.equal(doc.querySelectorAll('[data-map-site="astra-snow-peak"][data-planned="false"]').length,1);assert.equal(doc.querySelectorAll('[data-map-site="astra-peak-trailhead"][data-planned="false"]').length,1);assert.equal(doc.querySelectorAll('[data-atlas-summit-relief] polygon').length,6);
 if(surveyOnly){console.log('Astra actual finalized ramp/terrain/charters/map survey PASS');}else{
 const held=new Set(),down=k=>q('.flight-canvas').dispatchEvent(new win.KeyboardEvent('keydown',{key:k,bubbles:true})),up=k=>q('.flight-canvas').dispatchEvent(new win.KeyboardEvent('keyup',{key:k,bubbles:true})),set=(k,v)=>{if(v&&!held.has(k)){held.add(k);down(k)}else if(!v&&held.has(k)){held.delete(k);up(k)}};
 const state=()=>data.readState(),heading=()=>state().yaw,diff=(target,h)=>Math.atan2(Math.sin(target-h),Math.cos(target-h));
 function walkMode(){click('[data-menu]');click('[data-ride]');click('[data-ride-id=walk]');for(let i=0;i<10;i++)step();assert.equal(state().rideMode,'walk')}
 function walkTo(target,radius=.5){
  let steps=0;while(steps++<1200){const s=state(),d=Math.hypot(target.x-s.x,target.z-s.z);if(d<radius)break;
   const yaw=Math.atan2(-(target.x-s.x),-(target.z-s.z)),e=diff(yaw,heading());
   if(Math.abs(e)>.12){set('w',false);set(e>0?'a':'d',true);step(1000/rate+.2);set('a',false);set('d',false);}
   else {set('w',true);step(130);}
  }
  for(const k of [...held])set(k,false);for(let j=0;j<5;j++)step();
  const result=state();assert(Math.hypot(target.x-result.x,target.z-result.z)<radius+.35,JSON.stringify({target,result,steps}));
  assert.equal(result.rideMode,'walk');return result;
 }
 // Lower test setup starts on the existing road, then actual UI walks over
 // the new ramp and onto old natural ground; no simulated jump/teleport.
 const start=ramp.tie,yaw=Math.atan2(-(ramp.end.x-start.x),-(ramp.end.z-start.z));
 data.placeFixture({x:start.x,y:start.y+4,z:start.z,yaw});for(let i=0;i<10;i++)step();walkMode();
 const from=state(),mid=ramp.centerline[4],middle=walkTo(mid,.35),exit=walkTo(ramp.end,.39),after=walkTo({x:ramp.end.x+(ramp.end.x-ramp.start.x),z:ramp.end.z+(ramp.end.z-ramp.start.z)},.5);
 assert(Math.abs(middle.y-ramp.sample(middle.x,middle.z).y)<.12,'supported physical ramp');assert(Math.hypot(after.x-from.x,after.z-from.z)>11);
 console.log('actual pedestrian shoulder and off-road',JSON.stringify({from,middle,exit,after}));
 // A separate public drone segment after a fixture start: actual continuous
 // manual flight from the upper shoulder toward summit, with terrain clearance.
 const flyFrom=astraTrailPoint(80),flyY=p.heightAt(flyFrom.x,flyFrom.z)+8,flyYaw=Math.atan2(-(ASTRA_PEAK.x-flyFrom.x),-(ASTRA_PEAK.z-flyFrom.z));
 data.placeFixture({...flyFrom,y:flyY,yaw:flyYaw});for(let i=0;i<8;i++)step();
 let minGap=Infinity,flightDistance=0,lastFlight=state();set('w',true);
 for(let i=0;i<120&&Math.hypot(state().x-ASTRA_PEAK.x,state().z-ASTRA_PEAK.z)>4;i++){
  step();const s=state(),d=Math.hypot(s.x-lastFlight.x,s.z-lastFlight.z);assert(d<5);flightDistance+=d;minGap=Math.min(minGap,s.y-p.heightAt(s.x,s.z));lastFlight=s;
 }
 set('w',false);for(let i=0;i<5;i++)step();
 assert(flightDistance>65&&minGap>2.4,'actual continuous safe summit flight');
 console.log('actual bounded drone flight',JSON.stringify({flightDistance,minGap}));
 // Separate bounded high-altitude fixture, NOT the whole hike. Follow the
 // terrain using genuine walking controls, verify snow particles.
 const near=astraTrailPoint(38),g=p.heightAt(near.x,near.z),next=astraTrailPoint(30),ayaw=Math.atan2(-(next.x-near.x),-(next.z-near.z));
 data.placeFixture({x:near.x,y:g+4,z:near.z,yaw:ayaw});for(let i=0;i<10;i++)step();walkMode();
 const highStart=state();for(const r of [30,22,14,7,0])walkTo(astraTrailPoint(r),.5);
 const summit=state();assert(Math.hypot(summit.x-ASTRA_PEAK.x,summit.z-ASTRA_PEAK.z)<1.2);assert(Math.abs(summit.y-1450)<.25);assert(data.astraSnow.stats.active);assert(data.astraSnow.stats.draws===1);
 console.log('actual upper bounded walk and snow',JSON.stringify({highStart,summit,snow:data.astraSnow.stats,rendererFrames:rendererStats.renders}));
 click('[data-menu]');click('[data-reset]');for(let i=0;i<10;i++)step();assert.equal(state().rideMode,'drone');assert.equal(data.astraSnow.stats.draws,0);click('.flight-quick [data-exit]');stop=null;assert(!q('.drone-interface'));console.log('Astra full runtime bounded proof PASS (CPU renderer double)');}
}finally{stop?.();await server.close();win.happyDOM.cancelAsync();}
