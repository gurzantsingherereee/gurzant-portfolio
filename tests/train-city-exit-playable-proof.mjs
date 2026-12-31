/* Test actual Drone Mode DOM setup, transitions and controls using CPU Three scenes
   with a renderer double. This is NOT a real WebGL or FPS benchmark. */
import assert from 'node:assert/strict';
import * as T from 'three';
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
let mediaPlays=0;win.HTMLMediaElement.prototype.pause=function(){};win.HTMLMediaElement.prototype.play=function(){assert(this.isConnected&&!this.closest('[hidden]'),'all campaign clips play only from visible attached native video');assert(this.muted&&this.playsInline);mediaPlays++;return Promise.resolve()};win.HTMLMediaElement.prototype.load=function(){};
globalThis.Image=class{constructor(){this.naturalWidth=320;this.naturalHeight=240;}set src(v){this._src=v}get src(){return this._src}};
const server=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'});
const click=s=>{const el=document.querySelector(s);assert(el,s);el.click()};
const visible=s=>{const el=document.querySelector(s);return !!el&&!el.hidden&&!el.closest('[hidden]')};
const change=(s,value)=>{const e=document.querySelector(s);assert(e,s);e.value=value;e.dispatchEvent(new win.Event('change',{bubbles:true}))};
let actualScene=null,liveState=null,lastState=null,cam=null;
let stop;
try{
 const {startDrone}=await server.ssrLoadModule('/assets/drone/world.js');
 const {buildScene}=await server.ssrLoadModule('/assets/drone/scene.js');
 const {METRO_STATIONS,metroWalkSurface}=await server.ssrLoadModule('/assets/drone/metro-network.js');
 const {metroBoardingSpot,planMetroJourney}=await server.ssrLoadModule('/assets/drone/metro-service.js');
 const renderer={setSize(){},setPixelRatio(){},shadowMap:{},render(scene,camera){cam=camera},dispose(){},forceContextLoss(){}};
 let done=false,err=null;const starting=startDrone({entry:document.querySelector('#entry'),onExit(){},runtime:{forceLow:true,skipStartHub:true,createRenderer:()=>renderer,createScene:(_r,t,l,low,o)=>{const m=buildScene(null,t,l,low,o),update=m.update;actualScene=m;m.update=(s,...rest)=>{liveState=s;lastState={...s};return update(s,...rest)};return m},createAudio:()=>({radio(){},mute(){},volume(){},visible(){},motor(){},ambient(){},effect(){},close(){}})}}).then(s=>{stop=s;done=true},e=>{err=e;done=true});
 const deadline=Date.now()+240000;while(!done&&Date.now()<deadline){await pause(10);if(visible('[data-skip-launch]')&&!document.querySelector('[data-skip-launch]').disabled)click('[data-skip-launch]');step()}
 assert(done);await starting;if(err)throw err;assert.equal(typeof stop,'function');steps(25);if(visible('.sweep-label'))click('[data-skip-sweep]');steps(3);
 if(visible('[data-start-explore]')){click('[data-start-explore]');steps(2);}
 const overlay=document.querySelector('.drone-interface');
 if(!overlay.classList.contains('flight-menu-open'))click('[data-menu]');
 click('[data-walk]');steps(2);
 const from=METRO_STATIONS[0],entry={...from.access,rideMode:'walk',y:from.access.y+.025},spot=metroBoardingSpot(entry,{floorAt:(x,z,o)=>metroWalkSurface(x,z,o)||{y:from.access.y}});
 // Same surveyed entrance setup used by the existing public smoke proof.
 // Every subsequent control, journey and platform arrival is real game.
 Object.assign(liveState,{...entry,vx:0,vz:0});steps(1);
 let to,expected;
 for(const candidate of METRO_STATIONS.filter(s=>s!==from)){
  const j=planMetroJourney(spot,candidate.zone,0),next=j?.stops.slice(0,-1).map(z=>METRO_STATIONS.find(s=>s.zone===z)).find(s=>s?.side===j.track.direction);
  if(next){to=candidate;expected=next;break;}
 }
 assert(to&&expected);click('[data-metro]');assert(visible('[data-dialog]'));change('[data-dialog-content] select',to.zone);
 const board=[...document.querySelectorAll('[data-dialog-content] button')].find(b=>b.textContent==='Board metro');assert(board);board.click();click('[data-train-fastwait]');
 let requested=false,moving=0,frames=0;
 for(let n=0;n<1200&&visible('.metro-window');n++){
  steps(1);if(!visible('[data-train-view=forward]'))continue;frames++;
  assert(!visible('[data-train-arrive]'));
  if(Math.hypot(lastState.x-from.x,lastState.z-from.z)>7)moving++;
  if(!requested&&moving>3){
   click('[data-train-view=outside]');steps(1);assert.equal(cam.fov,72);assert(cam.position.y-lastState.y>5.5);
   assert('outsideView'in document.querySelector('.metro-window').dataset);click('[data-train-view=forward]');steps(1);assert.equal(cam.fov,60);
   click('[data-train-alight]');steps(1);
   assert(overlay.dataset.playerPhase==='metro');assert(document.querySelector('[data-train-status]').textContent.includes('next safe platform'));requested=true;
   console.log('Actual city metro exit queued while moving from '+from.name+' to '+to.name);
  }
 }
 assert(requested);steps(2);assert.equal(overlay.dataset.playerPhase,'flying');assert.equal(lastState.rideMode,'walk');
 assert(Math.hypot(lastState.x-expected.x,lastState.z-expected.z)<6);assert.equal(metroWalkSurface(lastState.x,lastState.z,{priorY:lastState.y})?.kind,'metro platform');assert(!visible('.metro-window'));
 console.log('Actual city metro early safe platform '+expected.name,{frames,state:{x:lastState.x,y:lastState.y,z:lastState.z}});
 click('.flight-quick [data-exit]');assert(!document.querySelector('.drone-interface'));stop=null;
 console.log('Actual city metro outside view, return cab, voluntary next-door platform and Exit PASS (CPU render, surveyed entrance setup).');
}finally{stop?.();await server.close();win.happyDOM.cancelAsync();}
