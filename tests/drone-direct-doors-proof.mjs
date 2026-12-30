/* Actual entry-point interactions at real city doors and existing minigames.
   A renderer/audio double checks scene+input wiring, not physical-device FPS, sound or pixels. */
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
 const runtime={forceLow:true,skipStartHub:true,createRenderer:renderer,createScene:(_r,t,l,low,opts)=>{const m=buildScene(null,t,l,low,opts),update=m.update;liveScene=m;m.update=(s,...rest)=>{lastWalk=s;return update(s,...rest)};return m},createAudio:()=>({radio(){},mute(v){muted=v},volume(){},visible(){},motor(){},ambient(){},effect(){},close(){}})};
 let renderedCamera=null,renderedScene=null;
 async function start(rt=runtime){
  let done=false,error=null,result;
  const p=startDrone({entry:document.querySelector('#entry'),onExit(){stopped++},runtime:rt}).then(v=>{done=true;result=v},e=>{done=true;error=e});
  for(let i=0;i<40&&!done;i++){await pause(0);step();}
  await Promise.race([p,pause(2000).then(()=>{if(!done)throw Error('startup hung')})]);
  if(error)throw error;assert.equal(typeof result,'function');return result;
 }
 const exit=await start();steps(16);if(visible('.sweep-label'))click('[data-skip-sweep]');steps(4);
 const {roomForWalkEntrance}=await server.ssrLoadModule('/assets/drone/walk-entrances.js');
 const {resolvePedestrianFloor,prepareWalkObstacles,pedestrianClear,bazaarPropBounds}=await server.ssrLoadModule('/assets/drone/pedestrian.js');
 const {INTERIORS}=await server.ssrLoadModule('/assets/drone/interiors.js');
 const key=(t,k)=>document.querySelector('.flight-canvas').dispatchEvent(new win.KeyboardEvent(t,{key:k,bubbles:true}));
 const report=[];
 for(const d of [...DISTRICTS,CONTACT]){change('[data-district]',d.id);click('[data-route]');click('[data-travel-skip]');steps(5);if(visible('[data-skip-zone]'))click('[data-skip-zone]');steps(4);}
 const doors=[...liveScene.cityDetails.interactionPoints,...liveScene.interactionPoints].filter(d=>roomForWalkEntrance(d));
 assert.equal(doors.length,6,'all six actual registered entrances');
 click('[data-walk]');steps(5);
 for(const door of doors){
  const room=roomForWalkEntrance(door);const obs=[...prepareWalkObstacles(liveScene.colliders),...bazaarPropBounds];
  const floor=(x,z,opt)=>resolvePedestrianFloor(x,z,opt,{terrain:liveScene.terrainProfile,authoredSurface:liveScene.walkSurface,roadSurface:liveScene.cityLife.roadSurface});
  // Seed only the walking avatar at a legitimate approach point 2–3 metres
  // outside the real threshold, not a synthetic door record or a stub interior.
  let source;
  for(const r of [2.1,2.65,3]){for(let k=0;k<12;k++){
   const a=k*Math.PI/6,dx=Math.sin(a),dz=Math.cos(a),x=door.x+r*dx,z=door.z+r*dz,ground=floor(x,z,{priorY:null});
   if(!ground||!pedestrianClear({x,z,y:ground.y+.025},obs))continue;
   let clear=true;for(let i=.2;i<1.35;i+=.2){const px=x-i*dx,pz=z-i*dz,q=floor(px,pz,{priorY:ground.y+.025});if(!q||!pedestrianClear({x:px,z:pz,y:q.y+.025},obs)){clear=false;break}}
   if(clear){source={x,z,y:ground.y+.025,yaw:Math.atan2(dx,dz)};break}
  }if(source)break}
  assert(source,'reachable real approach '+door.name);Object.assign(lastWalk,source,{vx:0,vz:0,rideMode:'walk',walking:true});steps(3);
  const before={x:lastWalk.x,z:lastWalk.z};key('keydown','w');steps(9,82);key('keyup','w');steps(2);
  const approach=Math.hypot(lastWalk.x-before.x,lastWalk.z-before.z);
  assert(approach>.15,door.name+' approach blocked');assert(Math.hypot(door.x-lastWalk.x,door.z-lastWalk.z)<Math.hypot(door.x-before.x,door.z-before.z),door.name+' walked away');
  assert.equal(document.querySelector('[data-context-label]').textContent,'Enter '+door.name,'actual doorway selected '+door.name);
  const anchor={x:lastWalk.x,z:lastWalk.z};key('keydown','e');key('keyup','e');steps(3);
  assert(visible('.interior-hud'),door.name+' genuine room path opens');assert(document.querySelector('[data-interior-title]').textContent.startsWith(INTERIORS.find(r=>r.id===room).name));
  assert.equal(document.querySelector('[data-room-exit]').textContent,'Exit to street');const p0=renderedCamera.position.clone();
  assert(!document.querySelector('[data-room-forward],[data-room-back],[data-room-left],[data-room-right]'),'no click-only motion controls');
  assert(visible('.room-navigation .flight-joystick'),'same actual analog movement control in room');
  assert(!visible('.flight-height'),'no flight altitude inside');
  key('keydown','w');steps(3);key('keyup','w');assert(renderedCamera.position.distanceTo(p0)>.2,room+' real keyboard first-person walk');
  if(room==='studio'){
   assert.equal(door.interactionId,'studio-screening-demo');const host=renderedScene.getObjectByName('Venue guide studio-screening-demo');assert(host,'existing actual studio entrance has the fictional host');
   // Approach the visible physical guide using the real indoor input handlers.
   click('[data-room-reset]');steps(1);key('keydown','d');steps(4);key('keyup','d');key('keydown','w');steps(3);key('keyup','w');key('keydown','arrowright');steps(4);key('keyup','arrowright');steps(2);
   assert(visible('[data-room-interact]'),'walk into reach and face guide');assert(document.querySelector('[data-room-context-label]').textContent.includes('Design guide'));
   const before=mediaPlays;key('keydown','e');key('keyup','e');steps(1);assert(visible('[data-dialog]'));
   const content=document.querySelector('[data-dialog-content]');assert(content.textContent.includes('GAME FICTION'));assert(content.textContent.includes('Haldiram’s in motion'));
   const link=content.querySelector('a');assert.equal(link.getAttribute('href'),'/projects/haldirams-motion/');const player=content.querySelector('video');assert(player&&!player.hasAttribute('src'));assert.equal(mediaPlays,before);
   content.querySelector('.flight-motion-play').click();assert.equal(mediaPlays,before+1);assert(player.hasAttribute('src'),'deliberate Play uses existing motion');assert(!visible('.flight-joystick'));
   const save=[...content.querySelectorAll('button')].find(b=>b.textContent==='Save this discovery');assert(save);save.click();assert(save.disabled&&save.textContent.includes('Saved'));
   let record=JSON.parse(win.localStorage.getItem('gurzant-air-v2')).venues;assert.deepEqual(record.saved,['studio-screening-demo']);
   click('[data-dialog-close]');assert(!player.hasAttribute('src'),'closing optional event releases video');
   click('[data-field-notes]');const resume=[...document.querySelectorAll('[data-dialog-content] button')].find(b=>b.textContent==='Resume last discovery');assert(resume);resume.click();assert(document.querySelector('[data-dialog-content]').textContent.includes('Saved to Field notes'));assert.equal(mediaPlays,before+1,'resume never autoloads motion');click('[data-dialog-close]');
   console.log('PASS: actual Creative Studio door + keyboard walk to real fictional guide, E, verified source link, opt-in original video/release, optional persisted discovery and resume.');
  }

  if(room==='house'){
   const cam=document.querySelector('.flight-canvas'),joy=document.querySelector('.flight-joystick'),rect=(left,top,width,height)=>({left,top,width,height,right:left+width,bottom:top+height}),captured=new Map();
   cam.getBoundingClientRect=()=>rect(0,0,820,390);joy.getBoundingClientRect=()=>rect(15,270,100,100);
   for(const el of [cam,joy]){el.setPointerCapture=id=>captured.set(id,el);el.hasPointerCapture=id=>captured.get(id)===el;el.releasePointerCapture=id=>captured.delete(id)}
   function point(el,type,id,x,y,pointerType='touch'){el.dispatchEvent(new win.PointerEvent(type,{pointerType,pointerId:id,isPrimary:id===1,button:0,buttons:1,clientX:x,clientY:y,bubbles:true,cancelable:true}));if(['pointerup','pointercancel','lostpointercapture'].includes(type))captured.delete(id)}
   const stick=(type,id,x,z)=>point(joy,type,id,65+x*37,320+z*37),pos=()=>renderedCamera.position.clone(),heading=()=>renderedCamera.getWorldDirection(new T.Vector3());
   const equal=(a,b)=>a.distanceTo(b)<.015;
   click('[data-room-reset]');steps(1);const start=pos(),baseHeading=heading();
   const press=k=>{key('keydown',k);steps(3);key('keyup',k)};
   press('a');assert(pos().x<start.x-.55&&Math.abs(pos().z-start.z)<.05,'keyboard A strafes left, without turning');assert(heading().distanceTo(baseHeading)<.015);
   press('d');assert(Math.abs(pos().x-start.x)<.1,'keyboard D strafes right');press('w');assert(pos().z<start.z-.55);press('s');assert(Math.abs(pos().z-start.z)<.1,'keyboard S backs up');
   // Analog touch supports both axes, diagonal normalisation and independent
   // right-side look gestures; release does not snap the first-person view back.
   stick('pointerdown',1,0,-.92);steps(3);let moved=pos();assert(moved.z<start.z-.5);
   stick('pointermove',1,.82,0);steps(3);assert(pos().x>moved.x+.5);
   stick('pointermove',1,-.82,.75);steps(3);assert(pos().x<moved.x+.45&&pos().z>moved.z+.13,'continuous diagonal strafe/back');
   const beforeLook=heading();point(cam,'pointerdown',2,530,170);point(cam,'pointermove',2,628,146);steps(1);const looked=heading();assert(looked.x>beforeLook.x+.35&&looked.y>beforeLook.y+.05,'right-side swipe changes room yaw and pitch');
   point(cam,'pointerup',2,628,146);stick('pointerup',1,0,0);const settled=pos();steps(4);assert(equal(pos(),settled)&&heading().distanceTo(looked)<.015,'release holds heading and stops locomotion');
   point(cam,'pointerdown',3,510,150,'mouse');point(cam,'pointermove',3,450,150,'mouse');point(cam,'pointerup',3,450,150,'mouse');steps(1);assert(heading().distanceTo(looked)>.3,'desktop mouse drag turns');
   // Modal pause, stale touch and room video pause.
   stick('pointerdown',1,0,-1);steps(1);key('keydown','p');key('keyup','p');assert(visible('[data-dialog]'));assert(!visible('.flight-joystick'));assert.equal(captured.size,0);
   const paused=pos();steps(3);assert(equal(pos(),paused));click('[data-dialog-close]');stick('pointermove',1,0,-1);steps(2);assert(equal(pos(),paused),'stale modal pointer cannot resume moving');
   click('[data-room-reset]');steps(1);assert(equal(pos(),start)&&heading().distanceTo(baseHeading)<.015);
   stick('pointerdown',1,1,0);steps(1);click('[data-room-motion]');assert(visible('[data-native-motion]'));assert(!visible('.flight-joystick'));assert.equal(captured.size,0);const videoPos=pos();steps(3);assert(equal(pos(),videoPos));
   click('[data-native-close]');steps(1);stick('pointermove',1,1,0);steps(2);assert(equal(pos(),videoPos),'stale video pointer cannot move');click('[data-room-reset]');steps(1);
   // Deliberately strafe toward the right enclosed wall / furnishings; long
   // held direction can't escape the physical modeled room.
   stick('pointerdown',1,1,0);steps(34);assert(pos().x<=7.35&&pos().x>=-7.35&&Math.abs(pos().z-start.z)<.12);stick('pointercancel',1,1,0);
   const ended=pos();steps(2);assert(equal(pos(),ended));click('[data-room-reset]');steps(1);
   console.log('PASS: house WASD translation/strafe, continuously dragged analog diagonal, independent 2-finger look/pitch, mouse drag, collision, reset and native video/modal pointer isolation');
  }
  assert.equal(visible('[data-room-journal]'),room==='cafe');if(room==='cafe'){const link=document.querySelector('[data-room-journal]');assert.equal(link.getAttribute('href'),'/blog/');assert.equal(link.target,'_blank')}
  if(room==='house'){
   const dog=renderedScene.getObjectByName('Goldie · illustrative home figure');assert(dog);await dog.userData.character.load();assert.equal(dog.userData.character.status,'realistic','actual room decoded the licensed rig');assert(dog.userData.character.mesh.isSkinnedMesh);
   const count=()=>JSON.parse(win.localStorage.getItem('gurzant-air-v2')||'{}').goldieVisits||0;
   const openGoldie=()=>{click('[data-room-goldie]');assert(visible('[data-dialog]'));assert(!visible('.flight-joystick'));assert.equal(document.querySelector('[data-dialog-title]').textContent,'Goldie');assert.deepEqual([...document.querySelectorAll('[data-goldie-action]')].map(b=>b.dataset.goldieAction),['hello','hop','bow','bark','sit','follow'])};
   openGoldie();assert.equal(count(),0,'opening the action menu is not a greeting');
   click('[data-goldie-action="hello"]');assert.equal(count(),1);assert(!visible('[data-dialog]'));assert(visible('.flight-joystick'));
   openGoldie();click('[data-goldie-action="hop"]');assert.equal(dog.userData.character.action,'hop');assert(!visible('[data-dialog]'));steps(1);
   openGoldie();click('[data-goldie-action="sit"]');assert.equal(dog.userData.character.action,'sit');assert(!visible('[data-dialog]'));
   openGoldie();assert.equal(document.querySelector('[data-goldie-action="follow"]').textContent,'Stand');click('[data-goldie-action="follow"]');assert.equal(dog.userData.character.action,null);assert(!visible('[data-dialog]'));assert.equal(count(),1,'actions do not increase the greeting counter');
   openGoldie();click('[data-dialog-close]');assert(!visible('[data-dialog]'));assert(visible('.flight-joystick'));assert.equal(count(),1);
   console.log('PASS: Goldie home menu, explicit greeting persistence, hop/sit/stand on actual rig, close and movement restoration.');
  }
  if(room==='cafe'||room==='disco'){const played=mediaPlays;click('[data-room-spotify]');const links=[...document.querySelectorAll('[data-dialog-content] a')];assert.equal(links.filter(a=>a.href.startsWith('https://open.spotify.com/track/')).length,4);assert.equal(mediaPlays,played);click('[data-dialog-close]')}
  if(room==='disco'){assert(visible('[data-room-motion]'));click('[data-room-motion]');click('[data-room-motion]');click('[data-room-reset]');steps(1);assert(!visible('[data-room-interact]'),'step session cannot start from entrance');key('keydown','w');steps(16);key('keyup','w');steps(2);assert(visible('[data-room-interact]'));assert(document.querySelector('[data-room-context-label]').textContent.includes('Start step session'));key('keydown','e');key('keyup','e');assert(visible('[data-dance-hud]'));assert(!visible('[data-dialog]'));const {DANCE_BEAT_MS,DANCE_COUNT_IN,DANCE_STEPS,danceDirection}=await server.ssrLoadModule('/assets/drone/dance-session.js');step(DANCE_BEAT_MS*DANCE_COUNT_IN);for(let i=0;i<DANCE_STEPS;i++){click('[data-dance-'+danceDirection(i)+']');if(i<DANCE_STEPS-1)step(DANCE_BEAT_MS);}step(221);assert(document.querySelector('[data-dance-cue]').textContent.includes('Round complete'));assert.equal(JSON.parse(win.localStorage.getItem('gurzant-air-v2')).bestDance,3100);click('[data-dance-replay]');steps(1);click('[data-dance-back]');assert(!visible('[data-dance-hud]'));assert(visible('.room-navigation'));console.log('PASS: real disco street door, keyboard walk onto floor, E step session, 31 actual cue taps, save/replay/cancel.');}
  click('[data-room-exit]');steps(4);assert(document.querySelector('.drone-interface').classList.contains('air-walking'));assert(!visible('.flight-panel'));
  assert(Math.hypot(lastWalk.x-anchor.x,lastWalk.z-anchor.z)<.001,door.name+' exact street return');report.push([door.name,room,+approach.toFixed(2)]);
 }
 console.log('PASS: six real doors; approached on foot, E / enter, room moves, exact walking position restored:',JSON.stringify(report));
 // Confirm the actual walk controls can initiate a drone-only delivery, not
 // leave an invisible parcel stuck to the unoccupied aircraft.
 const game=name=>{click('[data-menu]');click('[data-games]');const b=[...document.querySelectorAll('[data-dialog-content] button')].find(b=>b.textContent===name);assert(b,name);b.click()};
 game('Delivery');steps(3);assert.equal(lastWalk.rideMode,'drone','Delivery must launch its drone when started on foot');
 assert(visible('.game-hud'));change('[data-district]','food');click('[data-route]');click('[data-travel-skip]');steps(4);assert.equal(JSON.parse(win.localStorage.getItem('gurzant-air-v2')).deliveries,1);
 console.log('PASS: on-foot delivery launches the flying carrier, actual destination arrival records one completed delivery.');
 const {RINGS,RACE_START}=await server.ssrLoadModule('/assets/drone/games.js');
 const {canOccupy}=await server.ssrLoadModule('/assets/drone/collision.js');
 for(const ring of RINGS){assert(canOccupy(ring,liveScene.colliders,.5),'blocked actual ring centre');for(let k=0;k<40;k++){const a=k*Math.PI/20,q={x:ring.x+3.7*Math.cos(a),y:ring.y+3.7*Math.sin(a),z:ring.z};assert(canOccupy(q,liveScene.colliders,.15),'actual torus hits a roof');assert(q.y>liveScene.terrainProfile.heightAt(q.x,q.z)+.3)}}
 for(let z=RACE_START.z;z>=RINGS.at(-1).z;z-=.25)assert(canOccupy({x:0,z,y:RACE_START.y},liveScene.colliders,.5),'manual launch-to-finish corridor obstructed');
 game('Ring race');steps(3);key('keydown','w');steps(98,82);key('keyup','w');steps(5);
 const best=JSON.parse(win.localStorage.getItem('gurzant-air-v2')).bestRace;
 assert(best>0,'actual W flight does not complete the eight ring course; '+JSON.stringify({status:document.querySelector('[data-game-status]').textContent,state:[lastWalk.x,lastWalk.y,lastWalk.z]}));
 console.log('PASS: all eight race rings continuously flown from launch and best saved.');
 game('Poster hunt');assert.equal(document.querySelectorAll('[data-dialog-content] li').length,10);click('[data-dialog-close]');
 game('What did you notice first?');const input=document.querySelector('[data-dialog-content] input');input.value='The product silhouette';[...document.querySelectorAll('[data-dialog-content] button')].find(b=>b.textContent==='Save observation').click();assert(Object.values(JSON.parse(win.localStorage.getItem('gurzant-air-v2')).observations).includes('The product silhouette'));click('[data-dialog-close]');
 game('Dance');const fly=[...document.querySelectorAll('[data-dialog-content] button')].find(b=>b.textContent==='Fly to Night District');assert(fly);assert(document.querySelector('[data-dialog-content]').textContent.includes('walk onto the marked dance floor'));assert(!visible('[data-dance-hud]'),'outdoor game menu does not launch a detached dance round');click('[data-dialog-close]');
 console.log('PASS: playable poster menu, saved factual observation, accessible opt-in dance tap.');
 // Real named resident and remembered conversation, not a synthetic dialogue record.
 change('[data-district]','food');click('[data-route]');click('[data-travel-skip]');steps(4);
 if(visible('[data-skip-zone]'))click('[data-skip-zone]');click('[data-walk]');steps(4);
 const resident=liveScene.scene.getObjectByName('NPC chai');assert(resident);const npcPosition=resident.getWorldPosition(new T.Vector3());
 Object.assign(lastWalk,{x:npcPosition.x+.4,z:npcPosition.z+.4,y:npcPosition.y+.025,vx:0,vz:0});steps(2);
 const speaker=liveScene.cityLife.nearest(lastWalk);assert.equal(speaker.id,'chai');
 click('[data-menu]');click('[data-talk]');assert(/GAME FICTION/.test(document.querySelector('[data-dialog-content]').textContent));assert(document.querySelector('[data-dialog-content] a').getAttribute('href').startsWith('/projects/'));click('[data-dialog-close]');
 click('[data-menu]');click('[data-talk]');assert(/Phir milkar achha laga\./.test(document.querySelector('[data-dialog-content]').textContent));click('[data-dialog-close]');
 assert.equal(JSON.parse(win.localStorage.getItem('gurzant-air-v2')).npcVisits.chai,2);assert.equal(JSON.parse(win.localStorage.getItem('gurzant-air-v2')).residentmemory.chai.visits,2);console.log('PASS: real chai resident offers labelled game-fiction dialogue, real work link and a persisted repeat greeting.');
 exit();await start();steps(5);assert(visible('.flight-hud'));click('.flight-tools [data-exit]');assert.equal(stopped,2);
}finally{await server.close();win.happyDOM.cancelAsync()}
