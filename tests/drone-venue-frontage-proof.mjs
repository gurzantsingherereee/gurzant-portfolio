/* Next-phase physical surveyed work courtyard → real room → optional venue event.
   CPU Three.js scene and actual DOM listeners, never synthetic door records or a deploy. */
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
let mediaPlays=0;win.HTMLMediaElement.prototype.pause=function(){};win.HTMLMediaElement.prototype.play=()=>{mediaPlays++;return Promise.resolve()};win.HTMLMediaElement.prototype.load=function(){};
globalThis.Image=class{constructor(){this.naturalWidth=320;this.naturalHeight=240;}set src(v){this._src=v}get src(){return this._src}};
const server=await createServer({configFile:false,logLevel:'error',optimizeDeps:{noDiscovery:true,include:[]},server:{middlewareMode:true,hmr:false,watch:null},appType:'custom'});
const click=s=>{const el=document.querySelector(s);assert(el,s);el.click()};
const visible=s=>{const el=document.querySelector(s);return !!el&&!el.hidden&&!el.closest('[hidden]')};
const change=(s,value)=>{const e=document.querySelector(s);assert(e,s);e.value=value;e.dispatchEvent(new win.Event('change',{bubbles:true}))};
let stopped=0,muted=false,renders=0,liveScene=null,lastWalk=null;
try{
 const {startDrone}=await server.ssrLoadModule('/assets/drone/world.js');
 const {buildScene}=await server.ssrLoadModule('/assets/drone/scene.js');
 const {DISTRICTS,CONTACT}=await server.ssrLoadModule('/assets/drone/flight.js');
 const renderer=()=>({setSize(){},setPixelRatio(){},shadowMap:{},render(sc,cam){renders++;renderedCamera=cam;renderedScene=sc},dispose(){},forceContextLoss(){}});
 const runtime={forceLow:true,skipStartHub:true,campusPrototype:true,createRenderer:renderer,createScene:(_r,t,l,low,opts)=>{const m=buildScene(null,t,l,low,opts),update=m.update;liveScene=m;m.update=(s,...rest)=>{lastWalk=s;return update(s,...rest)};return m},createAudio:()=>({radio(){},mute(v){muted=v},volume(){},visible(){},motor(){},ambient(){},effect(){},close(){}})};
 let renderedCamera=null,renderedScene=null;
 async function start(rt=runtime){
  let done=false,error=null,result;
  const p=startDrone({entry:document.querySelector('#entry'),onExit(){stopped++},runtime:rt}).then(v=>{done=true;result=v},e=>{done=true;error=e});
  for(let i=0;i<40&&!done;i++){await pause(0);step();}
  await Promise.race([p,pause(2000).then(()=>{if(!done)throw Error('startup hung')})]);
  if(error)throw error;assert.equal(typeof result,'function');return result;
 }
 const exit=await start();steps(16);if(visible('.sweep-label'))click('[data-skip-sweep]');steps(4);
 const {resolvePedestrianFloor,prepareWalkObstacles,pedestrianClear,bazaarPropBounds}=await server.ssrLoadModule('/assets/drone/pedestrian.js');
 const {roomForWalkEntrance}=await server.ssrLoadModule('/assets/drone/walk-entrances.js');
 const {VENUE_EVENTS}=await server.ssrLoadModule('/assets/drone/venue-events.js');
 const {projects}=await server.ssrLoadModule('/assets/drone/projects.js');
 const key=(t,k)=>document.querySelector('.flight-canvas').dispatchEvent(new win.KeyboardEvent(t,{key:k,bubbles:true}));
 change('[data-district]','tech');click('[data-route]');click('[data-travel-skip]');steps(6);if(visible('[data-skip-zone]'))click('[data-skip-zone]');
 click('[data-walk]');steps(3);assert.equal(lastWalk.rideMode,'walk');
 const root=liveScene.scene.getObjectByName('AIR Eastbank work courtyard / fictional prototype');assert(root,'actual staged courtyard geometry absent');
 const expected=['tech-park-bestor','tech-park-shftx','highstreet-retail'],doors=[...liveScene.interactionPoints,...liveScene.cityDetails.interactionPoints].filter(p=>expected.includes(p.id));assert.equal(doors.length,3,'three genuine surveyed exterior entries');
 const obstacles=[...prepareWalkObstacles(liveScene.colliders),...bazaarPropBounds];
 const floor=(x,z,opt)=>resolvePedestrianFloor(x,z,opt,{terrain:liveScene.terrainProfile,authoredSurface:liveScene.walkSurface,roadSurface:liveScene.cityLife.roadSurface});
 const report=[];
 for(const id of expected){
  const door=doors.find(d=>d.id===id),event=VENUE_EVENTS.find(e=>e.id===door.interactionId),room=roomForWalkEntrance(door);assert.equal(room,event.room);assert.equal(door.zone,event.zone,'actual physical venue district');
  // The final measured Eastbank site connects the original roadway edge
  // at x177.12 continuously through the new real sidewalk/forecourt.
  const roadX=177.12,roadFloor=floor(roadX,door.z,{priorY:.415});
  assert(roadFloor?.kind==='road',id+' original roadway approach missing');
  const source={x:roadX,z:door.z,y:roadFloor.y+.025,yaw:Math.atan2(door.nx,door.nz)};
  assert(pedestrianClear(source,obstacles),id+' original road edge occupied');
  Object.assign(lastWalk,source,{vx:0,vz:0,walking:true,rideMode:'walk'});steps(2);
  const before={x:lastWalk.x,z:lastWalk.z};assert(Math.hypot(before.x-door.x,before.z-door.z)>2.8);
  assert(document.querySelector('[data-context-label]').textContent!=='Enter '+door.name||!visible('[data-interact]'),id+' false remote doorway prompt');
  // Actual walking from outside the new 2.8m interaction threshold, up the
  // surveyed physical forecourt. No teleport to a doorway or interior.
  const joy=document.querySelector('.flight-joystick'),captured=new Set();
  joy.getBoundingClientRect=()=>({left:12,top:260,width:100,height:100,right:112,bottom:360});
  joy.setPointerCapture=n=>captured.add(n);joy.hasPointerCapture=n=>captured.has(n);joy.releasePointerCapture=n=>captured.delete(n);
  const stick=(type,side,forward)=>joy.dispatchEvent(new win.PointerEvent(type,{pointerType:'touch',pointerId:51,isPrimary:true,button:0,buttons:type==='pointerup'?0:1,clientX:62+37*side,clientY:310-37*forward,bubbles:true,cancelable:true}));
  const touch=id==='highstreet-retail';if(touch)stick('pointerdown',0,1);else key('keydown','w');
  for(let i=0;i<42&&Math.hypot(lastWalk.x-door.x,lastWalk.z-door.z)>1.05;i++)step(82);
  if(touch){stick('pointerup',0,0);captured.clear()}else key('keyup','w');steps(2);
  const walked=Math.hypot(lastWalk.x-before.x,lastWalk.z-before.z);assert(walked>4.5,id+' roadway-to-forecourt locomotion obstructed');
  assert(visible('[data-interact]'));assert.equal(document.querySelector('[data-context-label]').textContent,'Enter '+door.name,id+' real prompt priority');
  const outside={x:lastWalk.x,z:lastWalk.z};key('keydown','e');key('keyup','e');steps(2);
  assert(visible('.interior-hud'));assert.equal(document.querySelector('[data-room-exit]').textContent,'Exit to street');
  assert(renderedScene.getObjectByName('Venue guide '+event.id),'actual room guide exists');
  // Use the original continuous indoor controls. The physical guide sits in
  // the open entry area, not in a scripted launch prompt.
  click('[data-room-reset]');steps(1);
  if(touch){stick('pointerdown',1,0);steps(4);stick('pointermove',0,1);steps(3);stick('pointerup',0,0);captured.clear()}
  else{key('keydown','d');steps(4);key('keyup','d');key('keydown','w');steps(3);key('keyup','w')}
  key('keydown','arrowright');steps(4);key('keyup','arrowright');steps(2);
  assert(visible('[data-room-interact]'),event.id+' physical guide reachable by normal walking');
  const plays=mediaPlays;click('[data-room-interact]');assert(visible('[data-dialog]'));
  const content=document.querySelector('[data-dialog-content]');assert(content.textContent.includes('GAME FICTION'));assert.equal(mediaPlays,plays);
  const verified=event.projects.map(k=>projects.find(p=>p.id===k));assert(verified.every(p=>[...content.querySelectorAll('a')].some(a=>a.getAttribute('href')===p.url)));
  let v=content.querySelector('video');if(v){assert(!v.hasAttribute('src'));content.querySelector('.flight-motion-play').click();assert.equal(mediaPlays,plays+1);assert(v.hasAttribute('src'))}
  const save=[...content.querySelectorAll('button')].find(b=>b.textContent==='Save this discovery');assert(save);save.click();assert(save.disabled);
  click('[data-dialog-close]');if(v)assert(!v.hasAttribute('src'));click('[data-room-exit]');steps(4);
  assert(document.querySelector('.drone-interface').classList.contains('air-walking'));assert(Math.hypot(outside.x-lastWalk.x,outside.z-lastWalk.z)<.001,id+' exact street return');
  report.push({id,room,guide:event.id,input:touch?'analog touch':'keyboard',walked:+walked.toFixed(2)});
 }
 const state=JSON.parse(win.localStorage.getItem('gurzant-air-v2')).venues;assert.equal(state.saved.length,3);assert.equal(state.seen.length,3);
 click('[data-menu]');click('[data-phone]');const notes=document.querySelector('[data-phone-app="notes"]');assert(notes&&notes.getAttribute('aria-label')==='Field notes');notes.click();assert(document.querySelector('[data-dialog-content]').textContent.includes('3 saved discoveries'));click('[data-dialog-close]');
 exit();assert.equal(stopped,1);await start();steps(4);assert.equal(JSON.parse(win.localStorage.getItem('gurzant-air-v2')).venues.saved.length,3);click('.flight-tools [data-exit]');
 console.log('PASS: three actual courtyard sidewalk approaches, validated physical thresholds, original room guides, verified portfolio connections, optional native motion, persisted bookmarks and exact street returns.',JSON.stringify(report));
}finally{await server.close();win.happyDOM.cancelAsync()}
