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
let stopped=0,muted=false,renders=0,liveScene=null,lastWalk=null,motionCamera=null,liveState=null;
try{
 const {startDrone}=await server.ssrLoadModule('/assets/drone/world.js');
 const {createRapierCollisionAdapter}=await server.ssrLoadModule('/assets/drone/rapier-collision.js');let actualPhysicsQueries=0,physicsDisposals=0;
 const {buildScene}=await server.ssrLoadModule('/assets/drone/scene.js');
 const {DISTRICTS,CONTACT}=await server.ssrLoadModule('/assets/drone/flight.js');
 const renderer=()=>({setSize(){},setPixelRatio(){},shadowMap:{},render(){renders++},dispose(){},forceContextLoss(){}});
 const runtime={forceLow:true,createPhysics:async()=>{const p=await createRapierCollisionAdapter(),sweep=p.sweep.bind(p),dispose=p.dispose.bind(p);return {...p,sweep(q){actualPhysicsQueries++;return sweep(q)},dispose(){physicsDisposals++;dispose()}}},createRenderer:renderer,createScene:(_r,t,l,low,opts)=>{const m=buildScene(null,t,l,low,opts),update=m.update;liveScene=m;m.update=(s,...rest)=>{liveState=s;lastWalk={...s};const result=update(s,...rest);if(motionCamera){m.camera.position.copy(motionCamera);m.camera.lookAt(motionCamera.x,motionCamera.y,motionCamera.z-1)}return result};return m},createAudio:()=>({radio(){},mute(v){muted=v},volume(){},visible(){},motor(){},ambient(){},effect(){},close(){}})};
 async function start(rt=runtime){
  let done=false,error=null,result;
  const p=startDrone({entry:document.querySelector('#entry'),onExit(){stopped++},runtime:rt}).then(v=>{done=true;result=v},e=>{done=true;error=e});
  for(let i=0;i<40&&!done;i++){await pause(0);step();}
  await Promise.race([p,pause(2000).then(()=>{if(!done)throw Error('startup hung')})]);
  if(error)throw error;assert.equal(typeof result,'function');return result;
 }
 const exit=await start();
 for(let n=0;n<100&&document.querySelector('.drone-interface')?.dataset.physics==='loading';n++)await pause(25);
 assert.equal(document.querySelector('.drone-interface').dataset.physics,'rapier','actual WASM adapter initialized on game entry');
 assert(visible('.flight-hud'),'HUD mounted after launch');
 assert.equal(document.querySelectorAll('.flight-map-pad').length,7);
 steps(15);if(visible('.sweep-label'))click('[data-skip-sweep]');steps(3);
 assert(visible('[data-start-explore]'),'new mission launch hub is mounted');assert.deepEqual([...document.querySelectorAll('[data-game-choice]')].map(b=>b.dataset.gameChoice),['race','delivery','poster']);click('[data-start-explore]');steps(2);assert(!visible('[data-dialog]'));
 assert(visible('.flight-hud'),'flight controls visible');assert(renders>0);assert.equal(mediaPlays,0,'entry never decodes campaign videos');assert(!visible('[data-native-motion]'),'entry never opens a native motion player');
 click('[data-mute]');assert(muted);click('[data-mute]');assert(!muted);click('[data-camera]');assert.equal(document.querySelector('[data-camera]').textContent,'Close');click('[data-map]');assert(!visible('.flight-map'));click('[data-map]');assert(visible('.flight-map'));
 change('[data-radio]','coast');assert.equal(document.querySelector('[data-radio]').value,'coast');click('[data-audio-settings]');assert(visible('[data-audio-channel="music"]'));const mix=document.querySelector('[data-audio-channel="music"]');mix.value='.45';mix.dispatchEvent(new win.Event('input',{bubbles:true}));mix.dispatchEvent(new win.Event('change',{bubbles:true}));assert.equal(JSON.parse(localStorage.getItem('gurzant-air-v2')).audioMix.music,.45);click('[data-dialog-close]');assert.equal(JSON.parse(localStorage.getItem('gurzant-air-v2')).schemaVersion,1);assert.equal(document.querySelector('.drone-interface').dataset.playerPhase,'flying');
 console.log('Launch, takeoff, skip, HUD, mute, camera, map, and radio controls passed');
 // Actual entry-point free landing: take off, fly away from departure pad,
 // stop above safe terrain, land in place without opening a portfolio panel.
 key('keydown','w');steps(8);key('keyup','w');steps(7);
 assert(visible('[data-land]'),'free landing available away from project pads');
 const freeXY={x:lastWalk.x,z:lastWalk.z};assert(Math.hypot(freeXY.x,freeXY.z-5)>5,'away from departure pad');
 click('[data-land]');steps(20);assert(visible('[data-land]'));assert(document.querySelector('[data-land]').textContent.toLowerCase().includes('take off'));assert(!visible('.flight-panel'),'free landing is not a project-panel visit');
 assert(Math.hypot(lastWalk.x-freeXY.x,lastWalk.z-freeXY.z)<.001,'free landing holds the exact local position');assert(lastWalk.y<1.1,'physical ground contact');
 click('[data-land]');steps(15);assert(lastWalk.y>=2.6,'free takeoff restores flight clearance');assert(Math.hypot(lastWalk.x-freeXY.x,lastWalk.z-freeXY.z)<.001,'vertical takeoff preserves position');
 assert(actualPhysicsQueries>0,'real flight input calls Rapier swept contact path');console.log('Rapier active: real game flight used '+actualPhysicsQueries+' narrow-phase sweeps');
 console.log('Free off-pad ground landing / exact point / no project panel / vertical takeoff passed');
 // Actual entry/UI rooftop regression, using one visible test-only building mesh
 // registered below the airborne drone inside the real assembled scene.
 key('keydown','e');steps(24);key('keyup','e');steps(5);assert(lastWalk.y>9);
 const roofXY={x:lastWalk.x,z:lastWalk.z};const testRoof=new T.Mesh(new T.BoxGeometry(6,6,6),new T.MeshBasicMaterial({color:'#d0b197'}));testRoof.position.set(roofXY.x,3,roofXY.z);testRoof.name='Test-only verified rooftop';liveScene.scene.add(testRoof);
 const support={minX:roofXY.x-3,maxX:roofXY.x+3,minY:0,maxY:6,minZ:roofXY.z-3,maxZ:roofXY.z+3};liveScene.colliders.push(support);steps(4);
 assert(visible('[data-land]')&&document.querySelector('[data-landing-name]').textContent.includes('rooftop'),'visible roof eligible');
 click('[data-land]');steps(35);assert(!visible('.flight-panel'));assert(Math.abs(lastWalk.y-6.23)<.08,'land on actually rendered rooftop, no ground teleport');
 click('[data-land]');steps(15);assert(lastWalk.y>=8.6,'rooftop takeoff above roof, not global ground height');assert(Math.hypot(lastWalk.x-roofXY.x,lastWalk.z-roofXY.z)<.001);
 liveScene.scene.remove(testRoof);liveScene.colliders.splice(liveScene.colliders.indexOf(support),1);testRoof.geometry.dispose();testRoof.material.dispose();
 console.log('Free rooftop actual entry / visible fixture surface / exact elevated takeoff passed');
 // Actual controller: a roof-like collider without a rendered surface passes
 // the inexpensive preview but must fail the exact on-demand roof raycast.
 // Repeated Space must neither restart that work nor produce a popup.
 const phantom={minX:roofXY.x-3,maxX:roofXY.x+3,minY:0,maxY:6,minZ:roofXY.z-3,maxZ:roofXY.z+3};
 liveScene.colliders.push(phantom);steps(4);
 const landingButton=document.querySelector('[data-land]'),notice=document.querySelector('.photo-notice'),beforeNotice=notice.textContent;
 assert(!landingButton.disabled&&document.querySelector('[data-landing-name]').textContent.includes('rooftop'),'optimistic roof preview must allow exact confirmation');
 const updateMatrix=liveScene.scene.updateMatrixWorld;let worldUpdates=0;liveScene.scene.updateMatrixWorld=function(...args){worldUpdates++;return updateMatrix.apply(this,args)};
 click('[data-land]');assert(landingButton.disabled&&landingButton.dataset.ready==='false','failed exact landing disables only that location');assert.equal(worldUpdates,1,'one full-world rooftop proof');
 for(let i=0;i<8;i++){key('keydown',' ');key('keyup',' ');click('[data-land]')}
 assert.equal(worldUpdates,1,'repeated in-place landing attempts do not rescan roof');assert.equal(notice.textContent,beforeNotice,'no warning toast replaces another notice');
 liveScene.scene.updateMatrixWorld=updateMatrix;liveScene.colliders.splice(liveScene.colliders.indexOf(phantom),1);await pause(520);steps(3);
 assert(!landingButton.disabled&&landingButton.dataset.ready==='true','after obstacle clears landing becomes available again');
 assert(!visible('.flight-panel')&&lastWalk.y>=8.6,'unsafe repeated landing never starts descent');
 console.log('Silent denied landing: one failed geometry query, eight repeated keyboard/click attempts suppressed; button recovers when clear.');
 // The first zone title is now passive: a genuine visiting flight can keep
 // turning while the designed title is on screen. Revisiting the same area
 // does not interrupt, and the title never hides the ordinary HUD.
 const saved={...liveState},zone=DISTRICTS.find(d=>d.id==='food');Object.assign(liveState,{x:zone.x,z:zone.z,y:40,height:40,vx:0,vz:0});
 steps(2);assert(visible('.zone-cinematic')&&visible('.flight-hud'),'first district title remains visible without hiding controls');
 const yawBefore=lastWalk.yaw;key('keydown','a');steps(4);key('keyup','a');assert(Math.abs(lastWalk.yaw-yawBefore)>.05,'manual turning stays active under first-visit title');
 steps(16);assert(!visible('.zone-cinematic'));Object.assign(liveState,{x:zone.x+80,z:zone.z,y:40,height:40,vx:0,vz:0});steps(2);
 Object.assign(liveState,{x:zone.x,z:zone.z,y:40,height:40,vx:0,vz:0});steps(3);assert(!visible('.zone-cinematic'),'re-entry never repeats same district title');
 Object.assign(liveState,saved);steps(3);console.log('First district title is non-blocking, manual turn passes, same-district return has no overlay.');


 // Walk from actual street terrain, step via W/S and turn A/D, then context-open the district from on foot.
 assert(document.querySelector('.flight-city-map'));assert([...document.querySelectorAll('.flight-city-map polyline')].filter(el=>(el.getAttribute('points')||'').split(' ').length>30).length>=10);click('[data-walk]');steps(2);assert(document.querySelector('.drone-interface').classList.contains('air-walking'));
 const walkMarker=document.querySelector('.flight-marker'),beginTop=walkMarker.style.top;
 function key(type,k){document.querySelector('.flight-canvas').dispatchEvent(new win.KeyboardEvent(type,{key:k,bubbles:true}))}
 key('keydown','w');steps(12);key('keyup','w');steps(4);assert.notEqual(walkMarker.style.top,beginTop,'walk W moves map marker');
 const beforeHeading=walkMarker.style.transform;key('keydown','a');steps(5);key('keyup','a');steps(2);assert.notEqual(walkMarker.style.transform,beforeHeading,'walk A rotates heading');
 click('[data-camera]');click('[data-camera]');steps(3);click('[data-walk]');steps(3);assert(!document.querySelector('.drone-interface').classList.contains('air-walking'));

 change('[data-district]','food');click('[data-route]');assert(visible('.fast-travel'));click('[data-travel-skip]');steps(2);assert(!visible('.fast-travel'));assert(visible('[data-land]'));console.log('Fast district flight / skip and arrival passed');
 // Aim the instrumented renderer camera at a genuine assembled campaign mount.
 // This tests the actual nearest-art HUD, not physical navigation to that facade.
 const genuineMount=liveScene.cityDetails.campaignMounts.find(r=>r.zone==='food'&&r.item.video);
 assert(genuineMount,'original Haldiram motion facade in the assembled Bazaar');
 motionCamera=new T.Vector3(genuineMount.x+genuineMount.nx*12,genuineMount.y,genuineMount.z+genuineMount.nz*12);steps(3);
 if(visible('.zone-cinematic')){click('[data-skip-zone]');steps(3)}
 const outdoors=document.querySelector('[data-motion-outdoor]');assert(visible('[data-motion-outdoor]'),'contextual Play near real facade');assert.equal(mediaPlays,0,'approaching real art is silent');
 outdoors.click();assert.equal(mediaPlays,1);assert(visible('[data-native-motion]'));const outdoorVideo=document.querySelector('[data-native-slot] video');assert(outdoorVideo.isConnected&&outdoorVideo.src.includes('bhujia'));
 click('[data-native-close]');assert(!visible('[data-native-motion]'));assert(!outdoorVideo.isConnected&&outdoorVideo.getAttribute('src')===null);steps(4);assert.equal(mediaPlays,1,'approach after closing does not restart');
 motionCamera=null;steps(2);console.log('Motion nearby prompt at real Haldiram facade / explicit attached native Play / release / no restart passed');

 click('[data-walk]');steps(3);assert(visible('[data-interact]'),'pad context prompt from on foot');click('[data-interact]');assert(visible('.flight-panel'));assert(document.querySelector('[data-takeoff]').textContent.includes('Return to street'));click('[data-takeoff]');steps(2);assert(document.querySelector('.drone-interface').classList.contains('air-walking'));click('[data-walk]');steps(2);
 // Direct door registration test: insert one fixture into actual scene interaction records at
 // the currently walked safe surface, not a fictional production exterior.
 click('[data-walk]');steps(2);key('keydown','w');steps(24);key('keyup','w');steps(2);
 const door={name:'TEST WALK-IN CAFE',room:'cafe',zone:'launch',x:lastWalk.x,y:lastWalk.y,z:lastWalk.z};
 liveScene.interactionPoints=[...liveScene.interactionPoints,door];steps(2);assert(visible('[data-interact]'));assert(document.querySelector('[data-context-label]').textContent.includes('Enter TEST WALK-IN CAFE'));
 const beforeDoor={x:lastWalk.x,z:lastWalk.z,y:lastWalk.y};click('[data-interact]');assert(visible('.interior-hud'));assert.equal(document.querySelector('[data-room-exit]').textContent,'Exit to street');
 key('keydown','w');steps(3);key('keyup','w');key('keydown','arrowright');steps(2);key('keyup','arrowright');click('[data-room-mute]');assert(muted);click('[data-room-mute]');assert(!muted);click('[data-room-exit]');steps(2);
 assert(document.querySelector('.drone-interface').classList.contains('air-walking'));assert(!visible('.flight-panel'));assert(Math.hypot(lastWalk.x-beforeDoor.x,lastWalk.z-beforeDoor.z)<.001,'return to actual walking entrance');
 liveScene.interactionPoints=liveScene.interactionPoints.filter(p=>p!==door);click('[data-walk]');steps(2);console.log('Direct doorway context / room movement / exact walk return passed (registered test fixture).');
 console.log('Walk controls, street return, true map marker, and contextual district interaction passed');
 click('[data-avenue]');assert(visible('.fast-travel'));click('[data-travel-skip]');steps(3);assert(document.querySelector('[data-zone]').textContent.includes('Palm Avenue'));click('[data-walk]');steps(2);assert(document.querySelector('.drone-interface').classList.contains('air-walking'));click('[data-walk]');steps(2);console.log('Palm Avenue direct review route and actual walkable surface passed');
 // New scenic extension is discoverable through the real ride menu. The skip
 // must arrive above actual elevated ground, not clip through the terrain.
 click('[data-ride]');assert(visible('[data-forest-guide]'));click('[data-forest-guide]');assert(visible('.fast-travel'));click('[data-travel-skip]');steps(3);
 assert(document.querySelector('[data-zone]').textContent.includes('Mountain Lake'));
 assert(lastWalk.z<-390&&lastWalk.y>liveScene.terrainProfile.heightAt(lastWalk.x,lastWalk.z)+2.4);
 assert(liveScene.forestCabin&&liveScene.forestVegetation.stats.placements>=700);
 click('[data-walk]');steps(4);assert(document.querySelector('.drone-interface').classList.contains('air-walking'));
 assert(lastWalk.z<-390&&Math.abs(lastWalk.y-liveScene.terrainProfile.heightAt(lastWalk.x,lastWalk.z))<.6);
 click('[data-walk]');steps(3);click('[data-reset]');steps(3);assert(lastWalk.z>-20);
 console.log('Forest Cabin direct menu travel / elevated safe arrival / walk / reset passed');


 // An actual scheduled train must be boarded at the surveyed station
 // entrance. This fixture places the already walking player at that existing
 // point; the UI and journey thereafter use the real assembled scene.
 const {METRO_STATIONS,metroWalkSurface}=await server.ssrLoadModule('/assets/drone/metro-network.js');
 click('[data-metro]');assert(visible('[data-dialog]'));assert(!document.querySelector('[data-dialog-content] select'),'no remote train boarding');click('[data-dialog-close]');
 click('[data-walk]');steps(2);const stationOrigin=METRO_STATIONS.find(s=>s.zone==='launch'),stationDest=METRO_STATIONS.find(s=>s.zone==='drinks');
 Object.assign(liveState,{...stationOrigin.access,y:stationOrigin.access.y+.025,vx:0,vz:0});steps(1);
 click('[data-metro]');assert(visible('[data-dialog]'));change('[data-dialog-content] select',stationDest.zone);
 const board=[...document.querySelectorAll('[data-dialog-content] button')].find(b=>b.textContent==='Board metro');assert(board);board.click();assert(visible('.metro-window'));click('[data-train-fastwait]');steps(2);
 assert.equal(document.querySelector('.drone-interface').dataset.playerPhase,'metro');assert(!visible('[data-train-arrive]'),'no journey skip once aboard');
 assert(Number.isFinite(lastWalk.metroTime),'passenger follows the actual train timetable');
 for(let i=0;i<1200&&visible('.metro-window');i++)steps(1);
 steps(2);assert(!visible('.metro-window'),'real destination train stop disembarked');assert.equal(document.querySelector('.drone-interface').dataset.playerPhase,'flying');assert.equal(lastWalk.rideMode,'walk');
 assert(Math.hypot(lastWalk.x-stationDest.x,lastWalk.z-stationDest.z)<6);assert.equal(metroWalkSurface(lastWalk.x,lastWalk.z,{priorY:lastWalk.y})?.kind,'metro platform');
 assert(lastWalk.y>5.8,'physical elevated platform, not district teleport');click('[data-walk]');steps(2);click('[data-reset]');steps(2);
 console.log('Station-only boarding, timed real train, physical destination platform passed (surveyed entrance setup fixture).');
 // Original project and room coverage remains independent of train service.
 for(const d of [...DISTRICTS,CONTACT]){
   change('[data-district]',d.id);click('[data-route]');assert(visible('.fast-travel'));click('[data-travel-skip]');steps(2);if(visible('.zone-cinematic'))click('[data-skip-zone]');steps(2);
   assert(visible('[data-land]'),'land prompt '+d.id);click('[data-land]');steps(15);assert(visible('.flight-panel'),'panel '+d.id);assert.equal(document.querySelector('#flight-panel-title').textContent,d.name+'.');
   for(const player of document.querySelectorAll('.flight-motion')){const v=player.querySelector('video'),b=player.querySelector('button');assert.equal(v.getAttribute('src'),null);const before=mediaPlays;assert(visible('.flight-panel .flight-motion button'));b.click();assert.equal(mediaPlays,before+1);assert(v.getAttribute('src'));b.click();assert.equal(v.getAttribute('src'),null);}
   const facilities=[...document.querySelectorAll('.flight-projects article.flight-contact button')].filter(b=>!['Find metro station'].includes(b.textContent));
   for(const b of facilities){const before=mediaPlays;b.click();assert(visible('.interior-hud'),'interior '+b.textContent);steps(2);assert.equal(mediaPlays,before,'room entry must not play a video');if(visible('[data-room-motion]')){click('[data-room-motion]');assert.equal(mediaPlays,before+1);assert(visible('[data-native-motion]'));const first=document.querySelector('[data-native-slot] video');assert(first?.getAttribute('src'));if(visible('[data-room-next-motion]')){click('[data-room-next-motion]');assert.equal(mediaPlays,before+2);assert(!first.isConnected&&first.getAttribute('src')===null)}click('[data-native-close]');assert(!visible('[data-native-motion]'));assert(!document.querySelector('[data-native-slot] video'));assert.equal(document.querySelector('[data-room-motion]').textContent,'Play room motion')}click('[data-room-exit]');assert(visible('.flight-panel'))}
   click('[data-takeoff]');steps(12);console.log('Land / panel / takeoff:',d.name,'rooms:',facilities.length);
 }
 click('[data-phone]');assert(visible('[data-dialog]'));assert(visible('[data-phone-app="wallet"]'));click('[data-phone-app="wallet"]');assert(document.querySelector('[data-dialog-content]').textContent.includes('FICTIONAL GAME MONEY'));assert(document.querySelector('[data-phone-future]').disabled);click('[data-phone-back]');click('[data-phone-app="settings"]');click('[data-phone-reset]');assert(visible('[data-confirm-progress-reset]'));click('[data-dialog-close]');click('[data-phone]');click('[data-phone-app="messages"]');assert(visible('[data-dialog]'));assert(document.querySelector('[data-dialog-content]').textContent.includes('GAME FICTION'));click('[data-dialog-close]');
 click('[data-games]');assert(visible('[data-dialog]'));assert(document.querySelector('[data-dialog-content]').textContent.includes('Ring race'));click('[data-dialog-close]');
 change('[data-district]','food');click('[data-route]');assert(visible('.fast-travel'));click('[data-games]');click('[data-game-choice="race"]');assert(visible('.fast-travel'),'race does not steal active travel');click('[data-travel-skip]');steps(2);assert(!visible('.fast-travel'));click('[data-games]');click('[data-game-choice="race"]');steps(3);assert(visible('.game-hud'));assert(document.querySelector('[data-game-status]').textContent.includes('Ring race'));assert.equal(JSON.parse(localStorage.getItem('gurzant-air-v2')).foundation.active.missionId,'race');assert(visible('[data-objective-arrow]'));assert(document.querySelector('[data-objective-score]').textContent.includes('pts'));click('[data-game-cancel]');steps(2);assert(!visible('.game-hud'));assert.equal(JSON.parse(localStorage.getItem('gurzant-air-v2')).foundation.active,null);click('[data-games]');click('[data-game-choice="delivery"]');steps(3);assert(visible('.game-hud'));assert(document.querySelector('[data-game-status]').textContent.includes('Delivery'));click('[data-game-cancel]');steps(2);click('[data-games]');click('[data-game-choice="poster"]');assert(visible('[data-dialog]'));click('[data-dialog-close]');steps(2);assert(!visible('.game-hud'));click('[data-games]');click('[data-game-choice="poster"]');[...document.querySelectorAll('[data-dialog-content] button')].find(b=>b.textContent==='Start exploring').click();steps(2);assert(visible('.game-hud'));assert(document.querySelector('[data-game-status]').textContent.includes('Poster hunt'));click('[data-game-cancel]');steps(2);
 click('[data-rewards]');assert(visible('[data-dialog]'));click('[data-dialog-close]');
 click('[data-photo]');assert(visible('[data-dialog]'));assert(document.querySelector('[data-dialog-content] select'));click('[data-dialog-close]');
 click('[data-ride]');assert(visible('[data-dialog]'));click('[data-dialog-close]');click('[data-garage]');assert(visible('[data-dialog]'));assert(document.querySelector('[data-dialog-content]').textContent.includes('Original'));change('[data-dialog-content] select','cycle');assert(document.querySelector('[data-dialog-content]').textContent.includes('Existing original orange bicycle'));click('[data-dialog-close]');click('[data-camera-shake]');assert.equal(JSON.parse(localStorage.getItem('gurzant-air-v2')).cameramotion,true);click('[data-camera-shake]');assert.equal(JSON.parse(localStorage.getItem('gurzant-air-v2')).cameramotion,false);
 console.log('Phone, fictional messages, games menu, rewards, photo lab and switch ride passed');
 // Story is optional and reaches original interiors by the same travel / landing path used by visitors.
 click('[data-story]');assert(visible('[data-dialog]'));assert(document.querySelector('[data-dialog-content]').textContent.includes('Where it begins'));
 const storyBtn=txt=>[...document.querySelectorAll('[data-dialog-content] button')].find(b=>b.textContent===txt);
 assert(storyBtn('Start career storyline'));storyBtn('Start career storyline').click();
 const {CAREER_CHAPTERS}=await server.ssrLoadModule('/assets/drone/career-story.js');
 for(const c of CAREER_CHAPTERS){
  assert(visible('.fast-travel'));click('[data-travel-skip]');steps(2);click('[data-land]');steps(15);
  const room=[...document.querySelectorAll('.flight-projects article.flight-contact button')].find(b=>b.textContent===c.place);assert(room,c.place);room.click();
  assert(visible('.interior-hud'));assert(visible('[data-story-archive]'));steps(2);click('[data-story-archive]');
  assert(document.querySelector('[data-dialog-content]').textContent.includes('VERIFIED PORTFOLIO TIMELINE'));
  assert(storyBtn('Complete chapter'));storyBtn('Complete chapter').click();
  const next=CAREER_CHAPTERS[CAREER_CHAPTERS.indexOf(c)+1];if(next){const route=storyBtn('Route to '+next.place);assert(route);route.click()}
 }
 assert(document.querySelector('[data-dialog-content]').textContent.includes('Career route complete'));
 assert.equal(JSON.parse(win.localStorage.getItem('gurzant-air-v2')).career.completed.length,5);
 click('[data-dialog-close]');click('[data-room-exit]');click('[data-takeoff]');steps(12);
 console.log('Five career routes / real timeline archives / original offices / progress persistence passed; opt-in motion controls and silent gallery entry passed.');

 click('.flight-tools [data-exit]');assert(!document.querySelector('.drone-interface'));assert.equal(stopped,1);assert(physicsDisposals>=1,'active adapter disposed on Exit');assert(!document.querySelector('main').inert);
 await start();assert(visible('.flight-hud'));click('.flight-tools [data-exit]');assert(!document.querySelector('.drone-interface'));assert.equal(stopped,2);
 await start({...runtime,createRenderer:()=>{throw Error('simulated renderer failure')}});assert(visible('.flight-error'));click('.flight-error [data-exit]');assert(!document.querySelector('.drone-interface'));assert.equal(stopped,3);
 await assert.rejects(()=>start({...runtime,createAudio:()=>{throw Error('simulated early setup error')}}),/simulated early setup error/);assert(!document.querySelector('.drone-interface'));assert(!document.querySelector('main').inert);assert.equal(document.body.style.overflow,'');
 console.log('Exit / re-entry / GPU-init failure and early setup recovery passed. Renderer was a CPU test double.');
}finally{await server.close();win.happyDOM.cancelAsync()}
