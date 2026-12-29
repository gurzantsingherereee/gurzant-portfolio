// Actual startDrone entry point with actual CPU Three city and Rapier, synthetic
// RAF and happy-dom pointer+keyboard. No fake game actions or pose mutation;
// software harness does not measure physical GPU FPS.
import assert from 'node:assert/strict';
import {Window} from 'happy-dom';
import {createServer} from 'vite';
import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';
installGLTFTestTransport();
const baseline=process.argv.includes('--baseline');
const desktop=process.argv.includes('--desktop');
const win=new Window({url:'https://air.test/?debug=1'}),doc=win.document;
for(const [k,v] of Object.entries({window:win,document:doc,navigator:win.navigator,matchMedia:q=>({matches:desktop?!q.includes('coarse'):q.includes('coarse'),addEventListener(){},removeEventListener(){}}),localStorage:win.localStorage}))Object.defineProperty(globalThis,k,{value:v,configurable:true,writable:true});
Object.defineProperty(doc,'hidden',{value:false,configurable:true});
const vv=new win.EventTarget();Object.assign(vv,desktop?{width:950,height:700,offsetLeft:0,offsetTop:0}:{width:393,height:722,offsetLeft:0,offsetTop:18});Object.defineProperty(win,'visualViewport',{value:vv,configurable:true});
doc.head.innerHTML='<meta name="viewport" content="width=device-width, initial-scale=1">';
doc.body.innerHTML='<main><button id="entry">Fly drone mode</button></main>';
const grad=()=>({addColorStop(){}}),ctx=new Proxy({createImageData(w,h){return{data:new Uint8ClampedArray(w*h*4)}},createRadialGradient:grad,createLinearGradient:grad,measureText:t=>({width:String(t).length*12})},{get:(o,k)=>k in o?o[k]:()=>{}});
win.HTMLCanvasElement.prototype.getContext=function(t){return t==='2d'?ctx:null};win.HTMLCanvasElement.prototype.toDataURL=()=> 'data:image/png;base64,AAAA';
win.HTMLMediaElement.prototype.pause=function(){};win.HTMLMediaElement.prototype.play=()=>Promise.resolve();win.HTMLMediaElement.prototype.load=function(){};
globalThis.Image=class{constructor(){this.naturalWidth=512;this.naturalHeight=512;}set src(v){this._src=v}get src(){return this._src}};
let next=1,now=performance.now()+1000;const callbacks=new Map();globalThis.requestAnimationFrame=cb=>{const id=next++;callbacks.set(id,cb);return id};globalThis.cancelAnimationFrame=id=>callbacks.delete(id);
const sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms)),q=s=>doc.querySelector(s),qa=s=>[...doc.querySelectorAll(s)],visible=s=>{const el=q(s);return !!el&&!el.closest('[hidden]')},rect=(left,top,width,height)=>({left,top,width,height,right:left+width,bottom:top+height});
function click(s){const el=q(s);assert(el,'missing '+s);assert(!el.disabled,'disabled '+s);el.click()}
function select(s,v){const el=q(s);assert(el,s);el.value=v;el.dispatchEvent(new win.Event('change',{bubbles:true}))}
function step(dt=130){now+=dt;const queue=[...callbacks.values()];callbacks.clear();for(const cb of queue)cb(now)}
const steps=(n,dt=130)=>{for(let i=0;i<n;i++)step(dt)},yawDelta=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
const captured=new Map();let state,scene,stop,exits=0,renders=0,physicsQueries=0,physicsDisposed=0,audioClosed=0;
let canvas,joy,actualCamera,invalidCamera=0,frames=0;
const observedErrors=[],observedWarnings=[];const origErr=console.error,origWarn=console.warn;
console.error=(...args)=>{observedErrors.push(args.map(String).join(' '));origErr(...args)};
console.warn=(...args)=>{observedWarnings.push(args.map(String).join(' '));origWarn(...args)};win.addEventListener('error',e=>{const t=String(e.error?.stack||e.message||e);observedErrors.push(t);origErr('WINDOW_ERROR',t)});win.addEventListener('unhandledrejection',e=>{const t=String(e.reason?.stack||e.reason);observedErrors.push(t);origErr('UNHANDLED_REJECTION',t)});
function pointer(el,type,id,x,y){assert(el);el.dispatchEvent(new win.PointerEvent(type,{pointerId:id,pointerType:'touch',isPrimary:id===1,button:0,buttons:type==='pointerup'||type==='pointercancel'?0:1,clientX:x,clientY:y,bubbles:true,cancelable:true}));if(type==='pointerup'||type==='pointercancel')captured.delete(id)}
function key(type,k){canvas.dispatchEvent(new win.KeyboardEvent(type,{key:k,bubbles:true,cancelable:true}))}
function press(k){key('keydown',k);key('keyup',k)}
function joystick(type,id,x,z){pointer(joy,type,id,67+x*37,605+z*37)}
function menu(){if(!q('.drone-interface').classList.contains('flight-menu-open'))click('[data-menu]')}
function menuAction(s){menu();click(s)}
function closeDialog(){if(visible('[data-dialog]'))click('[data-dialog-close]');steps(2)}
function save(){return JSON.parse(localStorage.getItem('gurzant-air-v2'))}
function coreRewards(){const a=save();return {points:a.points??null,deliveries:a.deliveries,bestRace:a.bestRace,posters:a.posters,completed:a.foundation.completed,ledger:a.foundation.ledger,localLifeReceipts:a.lifeeconomy?.receipts||[],localLifeCollections:a.lifeeconomy?.collections||[]}}
function assertCamera(){assert(actualCamera,'actual scene updated');assert.equal(invalidCamera,0,'finite world camera poses');assert(actualCamera.position.y>state.y-1,'camera above player within constrained profile');assert(renders>0)}
function assertIdleGame(){steps(2);assert(!visible('.game-hud'),'old game HUD hidden');assert(!visible('[data-street-race-hud]'),'street race HUD hidden');assert(!visible('[data-arcade-hud]'),'arcade HUD hidden');assert(!q('.drone-interface').dataset.phase4Mode,'no stale Phase4 mode');assert(!scene.scene.getObjectByName('AIR Ring Circuit · race-only visuals'),'race scene unloaded');assert(!scene.scene.getObjectByName('AIR purely fictional arcade patrols'),'arcade scene unloaded');assert.equal(save().foundation.active,null,'no stale mission');assert.equal(save().foundation.wanted.level,0,'ordinary exploration has no wanted state')}
function goDistrict(id){menu();select('[data-district]',id);click('[data-route]');assert(visible('.fast-travel'),'authored district route');click('[data-travel-skip]');steps(3);if(visible('.zone-cinematic'))click('[data-skip-zone]');steps(2)}
function switchRide(mode){menuAction('[data-ride]');assert(visible('[data-dialog]'));const b=qa('[data-dialog-content] button').find(e=>e.textContent===mode||e.textContent===mode+' · active');assert(b,'ride option '+mode);b.click();steps(4);if(visible('.zone-cinematic'))click('[data-skip-zone]');steps(2);assert.equal(state.rideMode,mode,'actual safe ride '+mode);assert(!visible('[data-dialog]'),'ride dialog dismissed')}
function selectGame(s){menuAction('[data-games]');assert(visible('[data-dialog]'));click(s);steps(2)}
async function waitFor(selector,timeoutMs=7000){const until=Date.now()+timeoutMs;while(!visible(selector)&&Date.now()<until){await sleep(10);step(20)}assert(visible(selector),'Timed out waiting '+selector+'; dialog '+q('[data-dialog-content]')?.textContent+' / notice '+q('[data-toast]')?.textContent)}
function nearestNPC(){return scene.cityLife.nearest(state)}
function approachNPC(){ // Read-only guidance: player only moves with normal key input.
 for(let i=0;i<85;i++){
  if(visible('[data-interact]')&&q('[data-interact]').dataset.kind==='npc')return nearestNPC();
  const n=nearestNPC();assert(n,'a real visible named NPC at selected district');
  const x=n.d.x+n.obj.position.x,z=n.d.z+n.obj.position.z;
  const want=Math.atan2(-(x-state.x),-(z-state.z)),delta=yawDelta(state.yaw,want);
  const k=delta>0?'a':'d';if(Math.abs(delta)>.18){key('keydown',k);steps(1,Math.min(130,Math.max(18,Math.abs(delta)/2.35*1000)));key('keyup',k)}
  else {key('keydown','w');steps(2,100);key('keyup','w')}
 }
 throw Error('Could not physically approach named NPC; last state '+JSON.stringify({x:state.x,z:state.z,yaw:state.yaw,context:q('[data-interact]')?.dataset.kind,npc:nearestNPC()?.distance}))
}
const diagnostic=process.argv.includes('--diagnose');const server=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'});
try{
 const {startDrone}=await server.ssrLoadModule('/assets/drone/world.js'),{buildScene}=await server.ssrLoadModule('/assets/drone/scene.js'),{createRapierCollisionAdapter}=await server.ssrLoadModule('/assets/drone/rapier-collision.js');
 const runtime={forceLow:true,skipStartHub:true,onSaveStatus:status=>{if(diagnostic&&status.kind!=='saved')console.log('QA_SAVE_STATUS',JSON.stringify(status))},onMissionStatus:status=>{if(diagnostic)console.log('QA_MISSION_START',JSON.stringify(status))},createPhysics:async()=>{const p=await createRapierCollisionAdapter(),sweep=p.sweep.bind(p),dispose=p.dispose.bind(p);return {...p,sweep(q){physicsQueries++;return sweep(q)},dispose(){physicsDisposed++;dispose()}}},createRenderer:()=>({setPixelRatio(){},setSize(){},shadowMap:{},render(){renders++},dispose(){},forceContextLoss(){}}),createScene:(_r,t,l,low,opts)=>{scene=buildScene(null,t,l,low,opts);const update=scene.update;scene.update=(s,elapsed,c)=>{state={...s};actualCamera=c;frames++;if(![c.position.x,c.position.y,c.position.z,c.quaternion.x,c.quaternion.y,c.quaternion.z,c.quaternion.w,c.fov].every(Number.isFinite))invalidCamera++;return update(s,elapsed,c)};return scene},createAudio:()=>({radio(){},mute(){},mix(){},volume(){},visible(){},motor(){},ambient(){},effect(){},horn(){return true},close(){audioClosed++}})};
 async function enter(){
  let done=false,initError;const launched=startDrone({entry:q('#entry'),onExit:()=>{exits++},runtime}).then(v=>{stop=v;done=true},e=>{initError=e;done=true});for(let i=0;i<100&&!done;i++){await sleep(0);if(q('[data-skip-launch]')&&!q('[data-skip-launch]').disabled)q('[data-skip-launch]').click();step()}
  await launched;if(initError)throw initError;assert.equal(typeof stop,'function');steps(22);if(visible('.sweep-label'))click('[data-skip-sweep]');if(visible('.zone-cinematic'))click('[data-skip-zone]');steps(2);
  for(let i=0;i<100&&q('.drone-interface').dataset.physics==='loading';i++)await sleep(20);
  assert.equal(q('.drone-interface').dataset.physics,'rapier','actual WASM adapter active');
  canvas=q('.flight-canvas');joy=q('.flight-joystick');
  for(const el of [joy,canvas,q('[data-up]'),q('[data-down]'),q('[data-sprint]')]){el.setPointerCapture=id=>captured.set(id,el);el.hasPointerCapture=id=>captured.get(id)===el;el.releasePointerCapture=id=>{if(captured.get(id)===el){captured.delete(id);pointer(el,'lostpointercapture',id,0,0)}}}
  joy.getBoundingClientRect=()=>rect(17,555,100,100);canvas.getBoundingClientRect=()=>rect(0,18,vv.width,vv.height);
 }
 await enter();assertIdleGame();assertCamera();console.log('Entry idle, actual city + Rapier, default wanted level zero');
 // Ordinary real user path: visit district and walk toward a named NPC.
 goDistrict('village');switchRide('walk');const n=approachNPC();const npcId=n.id;const before=save().npcVisits?.[npcId]||0;
 press('e');assert(visible('[data-dialog]'),'E opens actual nearby NPC');assert.match(q('[data-dialog-content]').textContent,/GAME FICTION/i);assert.equal(save().npcVisits[npcId],before+1);
 if(!baseline){const choices=qa('[data-dialog-content] [data-resident-choice]'); if(!choices.length)throw Error('Expected two new selectable NPC dialogue choices');assert.equal(choices.length,2);assert.equal(q('[data-resident-dialogue]').dataset.residentDialogue,npcId);choices[0].click();assert.equal(choices[0].getAttribute('aria-pressed'),'true');assert.equal(choices[1].getAttribute('aria-pressed'),'false');assert(q('[data-resident-dialogue] [role=status]').textContent.length>0);assert.equal(save().residentmemory[npcId].last,'work');assert.equal(save().npcVisits[npcId],before+1,'answering once does not register duplicate visit');assert(q('[data-resident-dialogue] a').href.endsWith('/about/'),'fictional postman links to actual career, not fictional client')}
 closeDialog();const n2=approachNPC();assert.equal(n2.id,npcId);
 // Use touch event with real context button; no stale modal/interaction double.
 const talk=q('[data-interact]');pointer(talk,'pointerdown',1,100,350);pointer(talk,'pointerup',1,100,350);talk.click();assert(visible('[data-dialog]'));assert.equal(save().npcVisits[npcId],before+2);if(!baseline){assert.match(q('[data-resident-dialogue]').textContent,/Pichhli baar/);const choices=qa('[data-resident-choice]');choices[1].click();assert.equal(save().residentmemory[npcId].last,'city');}const afterTalk=save().npcVisits[npcId];press('e');assert.equal(save().npcVisits[npcId],afterTalk,'E under modal must not activate duplicate world dialogue');
 closeDialog();assertCamera();console.log('Actual named resident '+npcId+' via physical walk, keyboard E and tap; repeat visits exactly one each');
 menuAction('[data-reset]');steps(5);assertIdleGame();
 if(!baseline){
  // No activity or currency until explicit user action, using actual phone UI.
  menuAction('[data-phone]');click('[data-phone-app="wallet"]');click('[data-phone-game-life]');assert(visible('[data-life-toggle]'));assert.match(q('[data-life-toggle]').textContent,/enable|on|off/i);assert.equal(save().foundation.wallet.enabled,false);click('[data-life-toggle]');steps(2);assert.equal(q('[data-life-toggle]').getAttribute('aria-pressed'),'true','game life selected for current session');assert.equal(save().foundation.wallet.enabled,true,'explicit opt-in saved');assert(visible('[data-life-balance]'));assert.match(q('[data-life-balance]').textContent,/0/);click('[data-life-toggle]');steps(2);assert.equal(q('[data-life-toggle]').getAttribute('aria-pressed'),'false','game life disabled in UI');assert.equal(save().foundation.wallet.enabled,false,'opt-out saved');closeDialog();
  selectGame('[data-wildlife-journal]');click('[data-wildlife-start]');steps(2);assert.equal(save().wildlife.active,true);assert.equal(save().foundation.active,null);assert.deepEqual(save().wildlife.seen,[]);selectGame('[data-wildlife-journal]');click('[data-wildlife-start]');steps(2);assert.equal(save().wildlife.active,false);
  selectGame('[data-wildlife-journal]');click('[data-wildlife-start]');steps(2);assert.equal(save().wildlife.active,true);
 }
 // Start/cancel legacy mission first. Does not manipulate progress or fake completion.
 selectGame('[data-game-choice="race"]');assert(visible('.game-hud'));if(!save().foundation.active)console.log('QA_LEGACY_MISSION_SAVE',JSON.stringify({score:q('[data-objective-score]')?.textContent,foundation:save().foundation,lifeeconomy:save().lifeeconomy,warnings:observedWarnings,errors:observedErrors}));assert.equal(save().foundation.active?.missionId,'race','persisted legacy ring run');if(!baseline)assert.equal(save().wildlife.active,false,'ring mission excludes wildlife journal');
 if(baseline){click('[data-game-cancel]');assertIdleGame();menuAction('[data-reset]');steps(4);assertIdleGame();}
 else {
  // New Phase 4 selector contract, agreed with integration owner.
  menuAction('[data-games]');click('[data-street-race]');assert(visible('[data-dialog]'));const beforeRun=coreRewards();
  // A pending import/start cannot activate after its source dialog closes.
  click('[data-street-start]');closeDialog();await sleep(200);steps(3);assert(!q('.drone-interface').dataset.phase4Mode,'stale street start ignored');assert.equal(save().foundation.active?.missionId,'race','cancelled preparation preserves active legacy run');
  menuAction('[data-games]');click('[data-street-race]');click('[data-street-start]');await waitFor('[data-street-race-hud]');steps(2);
  assert(visible('[data-street-race-hud]'),'street race HUD active');assert(!visible('.game-hud'),'legacy HUD not active');assert.equal(save().foundation.active,null,'legacy ring run not left active');assert.equal(q('.drone-interface').dataset.phase4Mode,'street');assert.equal(state.rideMode,'car');
  const raceVisual=scene.scene.getObjectByName('AIR Ring Circuit · race-only visuals');assert(raceVisual?.visible,'actual race presentation mounted');for(let i=1;i<=3;i++){const rival=raceVisual.getObjectByName('street-race-rival-'+i);assert(rival?.visible,'all 3 rival meshes on grid');assert([rival.position.x,rival.position.y,rival.position.z].every(Number.isFinite))}
  const checkpoint=raceVisual.getObjectByName('Current surveyed checkpoint (visual only)');assert(checkpoint?.visible,'surveyed checkpoint gate currently rendered');assert.equal(state.externalTraffic?.length,3,'ambient traffic receives actual three rivals');
  const start={...state};if(desktop){key('keydown','w');steps(4);key('keyup','w')}else {joystick('pointerdown',1,0,-1);steps(4);joystick('pointerup',1,0,0)}
  assert(Math.hypot(state.x-start.x,state.z-start.z)<.05,'countdown owns control, no early throttle');
  steps(31,110);const old={...state};
  if(desktop){key('keydown','w');steps(8);key('keyup','w')}else{joystick('pointerdown',1,0,-1);steps(8);joystick('pointerup',1,0,0)}steps(4);assert(Math.hypot(state.x-old.x,state.z-old.z)>.05,'actual player car responds after countdown');
  assertCamera();menu();const paused={...state};steps(8);assert(Math.hypot(state.x-paused.x,state.z-paused.z)<.03,'menu owns input, no background race movement');
  click('[data-menu]');steps(2);assert(visible('[data-street-race-hud]'));
  // Existing mode-switch and game hub can't silently steal the new session.
  menuAction('[data-walk]');steps(2);assert.equal(state.rideMode,'car');assert.equal(q('.drone-interface').dataset.phase4Mode,'street');if(q('.drone-interface').classList.contains('flight-menu-open'))click('[data-menu]');steps(2);
  menuAction('[data-games]');click('[data-game-choice="delivery"]');steps(3);assert.equal(q('.drone-interface').dataset.phase4Mode,'street');assert.equal(save().foundation.active,null);closeDialog();if(q('.drone-interface').classList.contains('flight-menu-open'))click('[data-menu]');steps(2);
  click('[data-street-restart]');steps(4);assert(visible('[data-street-race-hud]'));assert.equal(state.rideMode,'car');
  click('[data-street-cancel]');steps(4);assertIdleGame();assert.deepEqual(coreRewards(),beforeRun,'cancel + restart cannot award legacy or ledger points');
  console.log('Street race countdown, exclusive old mission cleanup, physical throttle, pause, restart and cancel pass');
  selectGame('[data-street-race]');click('[data-street-start]');await waitFor('[data-street-race-hud]');steps(2);assert(visible('[data-street-race-hud]'));menuAction('[data-reset]');steps(4);assertIdleGame();
  // Actual district landing + existing fictional music interior, not a fabricated door.
  goDistrict('drinks');click('[data-land]');steps(20);assert(visible('.flight-panel'),'Night District real project panel');
  const music=qa('.flight-projects article.flight-contact button').find(b=>b.textContent==='Record & music shop');assert(music,'the existing fictional shop interior');music.click();steps(3);assert(visible('.interior-hud'),'music room opened');
  click('[data-arcade-start]');assert(visible('[data-dialog]'));assert.match(q('[data-dialog-content]').textContent,/fiction/i);assert.equal(save().foundation.wanted.level,0);closeDialog();assert(visible('.interior-hud'),'back remains inside fictional room');assert(!q('.drone-interface').dataset.phase4Mode,'dismissed consent never activates');click('[data-arcade-start]');assert(visible('[data-dialog]'));
  const consent=q('[data-arcade-consent]');assert(consent,'explicit fiction opt-in checkbox');assert(!consent.checked,'fiction opt-in starts unchecked');assert(q('[data-arcade-confirm]').disabled,'requires explicit consent');consent.click();assert(!q('[data-arcade-confirm]').disabled);
  click('[data-arcade-confirm]');await waitFor('[data-arcade-hud]');steps(4);assert(visible('[data-arcade-hud]'),'explicit arcade starts actual game');assert.equal(q('.drone-interface').dataset.phase4Mode,'arcade');assert.equal(save().foundation.active,null);assert(!visible('[data-street-race-hud]'));assert(!visible('.game-hud'));assertCamera();const patrols=scene.scene.getObjectByName('AIR purely fictional arcade patrols');assert(patrols,'actual fictional patrol meshes mounted');assert(patrols.children.some(x=>x.visible),'one or more actual fictional patrol actors present');assert(state.externalTraffic?.length>0,'ordinary traffic sees patrol actors');
  menuAction('[data-walk]');steps(2);assert.equal(state.rideMode,'walk');assert.equal(q('.drone-interface').dataset.phase4Mode,'arcade');if(q('.drone-interface').classList.contains('flight-menu-open'))click('[data-menu]');steps(2);click('[data-arcade-cancel]');steps(4);assertIdleGame();assert.deepEqual(coreRewards(),beforeRun,'cancelled arcade and race never reward');

 }
 menuAction('[data-reset]');steps(5);assertIdleGame();assert.equal(state.rideMode,'drone');assertCamera();
 menuAction('.flight-tools [data-exit]');assert(!q('.drone-interface'));assert.equal(exits,1);assert(!q('main').inert);assert.equal(physicsDisposed,1);assert.equal(audioClosed,1);assert.equal(callbacks.size,0);
 stop=null;await enter();assertIdleGame();assertCamera();menuAction('.flight-tools [data-exit]');stop=null;assert.equal(exits,2);assert.equal(physicsDisposed,2);assert.equal(audioClosed,2);assert.equal(callbacks.size,0);
 assert(physicsQueries>0,'actual Rapier sweeps happened');assert.equal(observedErrors.length,0,'unexpected browser-console error');assert(!observedWarnings.some(x=>x.includes('AIR transition rejected')),'no rejected prepared transitions');
 console.log(JSON.stringify({actualEntry:true,baseline,viewport:desktop?'desktop-emulated':'portrait-touch',physicsQueries,frames,renders,invalidCamera,exitReentry:true,consoleErrors:observedErrors.length,consoleWarnings:observedWarnings,physicalFPS:'unmeasured'}));
}finally{stop?.();await server.close();win.happyDOM.cancelAsync();console.error=origErr;console.warn=origWarn}
