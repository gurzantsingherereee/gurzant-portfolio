/* Test actual Drone Mode DOM setup, transitions and controls using CPU Three scenes
   with a renderer double. This is NOT a real WebGL or FPS benchmark. */
import assert from 'node:assert/strict';
import {Window} from 'happy-dom';
import {createServer} from 'vite';
import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';
installGLTFTestTransport();
const win=new Window({url:'https://air.test/'});
for(const [key,value] of Object.entries({window:win,document:win.document,navigator:win.navigator,matchMedia:()=>({matches:true}),localStorage:win.localStorage}))Object.defineProperty(globalThis,key,{value,configurable:true,writable:true});
Object.defineProperty(document,'hidden',{value:false,configurable:true});
document.body.innerHTML='<main><button id="entry">Fly</button></main>';
let next=1,now=1000;const callbacks=new Map();
globalThis.requestAnimationFrame=fn=>{const id=next++;callbacks.set(id,fn);return id};
globalThis.cancelAnimationFrame=id=>callbacks.delete(id);
function step(dt=130){now+=dt;const current=[...callbacks.values()];callbacks.clear();for(const fn of current)fn(now)}
function steps(n,dt=130){for(let i=0;i<n;i++)step(dt)}
const pause=ms=>new Promise(r=>setTimeout(r,ms));
function context(){return{fillStyle:'',strokeStyle:'',font:'',textAlign:'',textBaseline:'',lineWidth:1,filter:'',fillRect(){},strokeRect(){},fillText(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},fill(){},stroke(){},drawImage(){},createImageData(w,h){return{data:new Uint8ClampedArray(w*h*4)}},putImageData(){},createRadialGradient(){return{addColorStop(){}}}}}
win.HTMLCanvasElement.prototype.getContext=function(kind){return kind==='2d'?context():null};
win.HTMLCanvasElement.prototype.toDataURL=()=> 'data:image/png;base64,AAAA';
win.HTMLCanvasElement.prototype.toBlob=fn=>fn(new win.Blob(['image'],{type:'image/png'}));
win.HTMLMediaElement.prototype.pause=function(){};win.HTMLMediaElement.prototype.play=()=>Promise.resolve();win.HTMLMediaElement.prototype.load=function(){};
globalThis.Image=class{constructor(){this.naturalWidth=320;this.naturalHeight=240;}set src(v){this._src=v}get src(){return this._src}};
const server=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'});
const click=s=>{const el=document.querySelector(s);assert(el,s);el.click()};
const visible=s=>{const el=document.querySelector(s);return !!el&&!el.hidden&&!el.closest('[hidden]')};
const change=(s,value)=>{const e=document.querySelector(s);assert(e,s);e.value=value;e.dispatchEvent(new win.Event('change',{bubbles:true}))};
let stopped=0,muted=false,renders=0;
try{
 const {startDrone}=await server.ssrLoadModule('/assets/drone/world.js');
 const {buildScene}=await server.ssrLoadModule('/assets/drone/scene.js');
 const {DISTRICTS,CONTACT}=await server.ssrLoadModule('/assets/drone/flight.js');
 const {sampleLane}=await server.ssrLoadModule('/assets/drone/planning/organic-lane-network.js');let liveScene,lastState;
 const renderer=()=>({setSize(){},setPixelRatio(){},shadowMap:{},render(){renders++},dispose(){},forceContextLoss(){}});
 const runtime={forceLow:true,skipStartHub:true,createRenderer:renderer,createScene:(_r,t,l,low,opts)=>{liveScene=buildScene(null,t,l,low,opts);const update=liveScene.update;liveScene.update=(s,...args)=>{lastState={...s};return update(s,...args)};return liveScene},createAudio:()=>({radio(){},mute(v){muted=v},volume(){},visible(){},motor(){},ambient(){},effect(){},close(){}})};
 async function start(rt=runtime){
  let done=false,error=null,result;
  const p=startDrone({entry:document.querySelector('#entry'),onExit(){stopped++},runtime:rt}).then(v=>{done=true;result=v},e=>{done=true;error=e});
  for(let i=0;i<40&&!done;i++){await pause(0);step();}
  await Promise.race([p,pause(2000).then(()=>{if(!done)throw Error('startup hung')})]);
  if(error)throw error;assert.equal(typeof result,'function');return result;
 }
 const exit=await start();
 assert(visible('.flight-hud'),'HUD mounted after launch');
 assert.equal(document.querySelectorAll('.flight-map-pad').length,7);
 steps(15);if(visible('.sweep-label'))click('[data-skip-sweep]');steps(3);
 assert(visible('.flight-hud'),'flight controls visible');assert(renders>0);
 click('[data-mute]');assert(muted);click('[data-mute]');assert(!muted);click('[data-camera]');assert.equal(document.querySelector('[data-camera]').textContent,'Close');click('[data-map]');assert(!visible('.flight-map'));click('[data-map]');assert(visible('.flight-map'));
 change('[data-radio]','coast');assert.equal(document.querySelector('[data-radio]').value,'coast');
 console.log('Launch, takeoff, skip, HUD, mute, camera, map, and radio controls passed');
 // Walk from actual street terrain, step via W/S and turn A/D, then context-open the district from on foot.
 assert(document.querySelector('.flight-city-map'));assert([...document.querySelectorAll('.flight-city-map polyline')].filter(el=>(el.getAttribute('points')||'').split(' ').length>30).length>=10);click('[data-walk]');steps(2);assert(document.querySelector('.drone-interface').classList.contains('air-walking'));
 const walkMarker=document.querySelector('.flight-marker'),beginTop=walkMarker.style.top;
 function key(type,k){document.querySelector('.flight-canvas').dispatchEvent(new win.KeyboardEvent(type,{key:k,bubbles:true}))}
 key('keydown','w');steps(12);key('keyup','w');steps(4);assert.notEqual(walkMarker.style.top,beginTop,'walk W moves map marker');
 const beforeHeading=walkMarker.style.transform;key('keydown','a');steps(5);key('keyup','a');steps(2);assert.notEqual(walkMarker.style.transform,beforeHeading,'walk A rotates heading');
 click('[data-camera]');click('[data-camera]');steps(3);click('[data-walk]');steps(3);assert(!document.querySelector('.drone-interface').classList.contains('air-walking'));

 change('[data-district]','food');click('[data-route]');assert(visible('.fast-travel'));click('[data-travel-skip]');steps(2);assert(!visible('.fast-travel'));assert(visible('[data-land]'));console.log('Fast district flight / skip and arrival passed');
 click('[data-walk]');steps(3);assert(visible('[data-interact]'),'pad context prompt from on foot');click('[data-interact]');assert(visible('.flight-panel'));assert(document.querySelector('[data-takeoff]').textContent.includes('Return to street'));click('[data-takeoff]');steps(2);assert(document.querySelector('.drone-interface').classList.contains('air-walking'));click('[data-walk]');steps(2);
 console.log('Walk controls, street return, true map marker, and contextual district interaction passed');
 click('[data-avenue]');assert(visible('.fast-travel'));click('[data-travel-skip]');steps(3);assert(document.querySelector('[data-zone]').textContent.includes('Palm Avenue'));click('[data-walk]');steps(2);assert(document.querySelector('.drone-interface').classList.contains('air-walking'));click('[data-walk]');steps(2);console.log('Palm Avenue direct review route and actual walkable surface passed');


 const marker=document.querySelector('.flight-marker');
 click('[data-ride]');const car=[...document.querySelectorAll('[data-dialog-content] button')].find(b=>b.textContent==='car');assert(car);car.click();steps(2);assert(!visible('[data-dialog]'),'car spawn succeeded');
 const carPosition=[marker.style.left,marker.style.top];
 assert.equal(lastState.rideMode,'car');const net=liveScene.organicLaneNetwork,hit=net.closestLane(lastState,{levelAware:true,priorY:lastState.y-.1,maxDistance:1.6});
 // Deterministic collision fixture: place a real sedan on a legal same-height
 // lane ahead of the actual player entry spawn and let the normal frame loop
 // handle both body damage and autonomous yielding, not a direct damage call.
 if(hit?.lane?.kind==='lane'&&hit.along+7<hit.lane.path.length){
  const npc=liveScene.organicTraffic.vehicles.find(v=>v.type==='sedan'&&v.id!==0),d=hit.along+7,p=sampleLane(hit.lane.path,d);assert(npc);
  Object.assign(npc,{active:true,arc:hit.lane.id,dist:d,wait:10,speed:0,bay:null,damage:null,pose:{...p,visible:true,velocity:0,distance:0}});
  steps(2);key('keydown','w');steps(22);key('keyup','w');steps(3);
  assert(lastState.rideDamage?.total>0,'actual player car visible collision damage');assert(liveScene.scene.getObjectByName('player-car')?.getObjectByName('original-impact-scuffs'),'player damage rendered');assert(npc.damage?.total>0,'actual collided fleet car damage');const rendered=liveScene.cityLife.vehicles.find(v=>v.slot===npc);assert(rendered?.v.getObjectByName('original-impact-scuffs'),'NPC damage rendered');
  console.log('Actual entry collision: both cars damaged and NPC visible scuffs PASS');
 }else{key('keydown','w');steps(18);key('keyup','w');steps(8);console.log('Entry collision fixture not available at this route; only manual movement tested');}

 assert.notDeepEqual([marker.style.left,marker.style.top],carPosition,'real entry-point car moves along road');assert(!visible('.flight-error'));
 click('[data-ride]');assert([...document.querySelectorAll('[data-dialog-content] button')].some(b=>b.textContent==='car · active'),'car is actual active ride');const drone=[...document.querySelectorAll('[data-dialog-content] button')].find(b=>b.textContent==='drone');assert(drone);drone.click();steps(2);if(visible('.zone-cinematic'))click('[data-skip-zone]');steps(2);assert(visible('.flight-hud'));exit();assert(!document.querySelector('.drone-interface'));
 console.log('Actual entry: Palm Avenue car spawn, throttle, coast, switch drone and exit PASS');
}finally{await server.close();await win.happyDOM?.close?.();}
