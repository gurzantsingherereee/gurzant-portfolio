// Actual startDrone DOM listeners + real CPU Three city. Emulated touch events
// and viewport (happy-dom); not a claim of hardware Safari FPS/layout.
import assert from 'node:assert/strict';
import {Window} from 'happy-dom';
import {createServer} from 'vite';
import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';
installGLTFTestTransport();
const win=new Window({url:'https://air.test/'}),doc=win.document;
for(const [k,v] of Object.entries({window:win,document:doc,navigator:win.navigator,matchMedia:q=>({matches:q.includes('pointer'),addEventListener(){},removeEventListener(){}}),localStorage:win.localStorage}))Object.defineProperty(globalThis,k,{value:v,configurable:true,writable:true});
Object.defineProperty(doc,'hidden',{value:false,configurable:true});
const vv=new win.EventTarget();Object.assign(vv,{width:812,height:375,offsetLeft:47,offsetTop:0});Object.defineProperty(win,'visualViewport',{value:vv,configurable:true});
doc.head.innerHTML='<meta name="viewport" content="width=device-width, initial-scale=1">';
doc.body.innerHTML='<main><button id="entry">Fly drone mode</button></main>';
const grad=()=>({addColorStop(){}}),ctx=new Proxy({createImageData(w,h){return{data:new Uint8ClampedArray(w*h*4)}},createRadialGradient:grad,createLinearGradient:grad,measureText:t=>({width:String(t).length*12})},{get:(o,k)=>k in o?o[k]:()=>{}});
win.HTMLCanvasElement.prototype.getContext=function(t){return t==='2d'?ctx:null};
win.HTMLMediaElement.prototype.pause=function(){};win.HTMLMediaElement.prototype.play=()=>Promise.resolve();win.HTMLMediaElement.prototype.load=function(){};
globalThis.Image=class{constructor(){this.naturalWidth=512;this.naturalHeight=512}set src(v){this._src=v}get src(){return this._src}};
let next=1,now=1000;const callbacks=new Map();globalThis.requestAnimationFrame=cb=>{const id=next++;callbacks.set(id,cb);return id};globalThis.cancelAnimationFrame=id=>callbacks.delete(id);
function step(dt=130){now+=dt;const queue=[...callbacks.values()];callbacks.clear();for(const cb of queue)cb(now)}
const steps=n=>{for(let i=0;i<n;i++)step()},sleep=ms=>new Promise(resolve=>setTimeout(resolve,ms)),q=s=>doc.querySelector(s),click=s=>{assert(q(s),s);q(s).click()};
const visible=s=>{const el=q(s);return !!el&&!el.closest('[hidden]')};
const rect=(left,top,width,height)=>({left,top,width,height,right:left+width,bottom:top+height});
const captured=new Map();let lastState,scene,stop;
function pointer(el,type,id,x,y){
 assert(el);el.dispatchEvent(new win.PointerEvent(type,{pointerId:id,pointerType:'touch',isPrimary:id===1,button:0,buttons:type==='pointerup'||type==='pointercancel'?0:1,clientX:x,clientY:y,bubbles:true,cancelable:true}));
 if(type==='pointerup'||type==='pointercancel'){captured.delete(id)}
}
const yawDelta=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
const server=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'});
try{
 const {startDrone}=await server.ssrLoadModule('/assets/drone/world.js'),{buildScene}=await server.ssrLoadModule('/assets/drone/scene.js');
 const renderer={setPixelRatio(){},setSize(){},shadowMap:{},render(){},dispose(){},forceContextLoss(){}};
 const horns=[];const audio={radio(){},mute(){},volume(){},visible(){},motor(){},ambient(){},effect(){},horn(mode){horns.push(mode);return true},close(){}};
 let done=false,initError;const launched=startDrone({entry:q('#entry'),onExit:()=>{},runtime:{forceLow:true,skipStartHub:true,createRenderer:()=>renderer,createScene:(_r,t,l,low,opts)=>{scene=buildScene(null,t,l,low,opts);const update=scene.update;scene.update=(s,...args)=>{lastState={...s};return update(s,...args)};return scene},createAudio:()=>audio}}).then(v=>{stop=v;done=true},e=>{initError=e;done=true});
 for(let i=0;i<80&&!done;i++){await sleep(0);if(q('[data-skip-launch]')&&!q('[data-skip-launch]').disabled)q('[data-skip-launch]').click();step()}
 await launched;if(initError)throw initError;assert.equal(typeof stop,'function');steps(22);if(visible('.sweep-label'))click('[data-skip-sweep]');if(visible('.zone-cinematic'))click('[data-skip-zone]');steps(2);
 const joy=q('.flight-joystick'),canvas=q('.flight-canvas'),up=q('[data-up]'),down=q('[data-down]');
 for(const el of [joy,canvas,up,down,q('[data-sprint]')]){
  el.setPointerCapture=id=>captured.set(id,el);
  el.hasPointerCapture=id=>captured.get(id)===el;
  el.releasePointerCapture=id=>{if(captured.get(id)===el){captured.delete(id);pointer(el,'lostpointercapture',id,0,0)}};
 }
 joy.getBoundingClientRect=()=>rect(60,255,100,100);canvas.getBoundingClientRect=()=>rect(47,0,812,375);
 const joystick=(type,id,x,z)=>pointer(joy,type,id,110+x*37,305+z*37);
 assert(visible('.flight-joystick')&&visible('.flight-height'));assert.equal(q('.flight-joystick-label').textContent,'Fly');
 assert(visible('[data-land]'));assert.equal(q('[data-land]').firstChild.nodeValue,'Land');assert(!q('[data-land]').textContent.includes('Press Space or tap'));
 // Actual multi-touch flight altitude + yaw: releasing one height pointer
 // must not cancel independent direction from another held finger.
 const altitude=lastState.height,yaw=lastState.yaw;
 pointer(up,'pointerdown',2,780,270);pointer(down,'pointerdown',3,780,324);steps(2);assert(Math.abs(lastState.height-altitude)<.01);
 pointer(down,'pointerup',3,780,324);steps(4);assert(lastState.height>altitude+.5);pointer(up,'pointerup',2,780,270);
 joystick('pointerdown',1,0,-.4);pointer(canvas,'pointerdown',4,560,160);pointer(canvas,'pointermove',4,590,160);steps(2);assert(yawDelta(yaw,lastState.yaw)<-.2,'right-side swipe turns right');pointer(canvas,'pointerup',4,590,160);joystick('pointerup',1,0,0);
 // Travel through the real menu to a wide tested road.
 click('[data-menu]');assert(!visible('.flight-joystick')&&!visible('.flight-height'));click('[data-avenue]');assert(!visible('.flight-joystick'));click('[data-travel-skip]');steps(2);
 const switchMode=mode=>{if(!q('.drone-interface').classList.contains('flight-menu-open'))click('[data-menu]');assert(!visible('.flight-joystick'));click('[data-ride]');assert(!visible('.flight-joystick'));const b=[...doc.querySelectorAll('[data-dialog-content] button')].find(e=>e.textContent===mode||e.textContent===mode+' · active');assert(b,mode);b.click();steps(2);if(visible('.zone-cinematic')){click('[data-skip-zone]');steps(2)}assert(q('[data-dialog]').hidden,'safe spawn '+mode);assert.equal(lastState.rideMode,mode);assert(!q('.drone-interface').classList.contains('flight-menu-open'));assert(visible('.flight-joystick'))};
 switchMode('car');assert(!visible('[data-land]'),'landing control absent in ground mode');assert(!visible('.flight-height'));assert.equal(q('.flight-joystick-label').textContent,'Drive');assert.match(joy.getAttribute('aria-label'),/Steering and throttle/);assert.match(q('.flight-touch-hint').textContent,/Reverse/i);
 assert(visible('.flight-vehicle-actions'));assert(visible('[data-vehicle-action="horn"]'));assert(visible('[data-vehicle-action="left"]'));click('[data-vehicle-action="left"]');assert.equal(q('[data-vehicle-action="left"]').getAttribute('aria-pressed'),'true');click('[data-vehicle-action="hazard"]');assert.equal(q('[data-vehicle-action="hazard"]').getAttribute('aria-pressed'),'true');assert.equal(q('[data-vehicle-action="left"]').getAttribute('aria-pressed'),'false');click('[data-vehicle-action="horn"]');click('[data-vehicle-action="horn"]');assert.deepEqual(horns,['car'],'one actual mode-aware sound, cooldown rejects duplicate');

 const origin={...lastState};
 // Use gentle steering on actual legal road, not a fake physics plane.
 joystick('pointerdown',1,.24,-.92);steps(7);const right={...lastState};assert(right.groundSpeed>0,'touch throttle moves actual car');assert(yawDelta(origin.yaw,right.yaw)<-.025,'right joystick steers RIGHT');assert(Math.hypot(right.x-origin.x,right.z-origin.z)>.35);
 // Verify independent right-side swipe while the car is still moving in the clear
 // before later steering can physically reach the sidewalk props.
 joystick('pointermove',1,0,-.85);pointer(canvas,'pointerdown',4,560,160);pointer(canvas,'pointermove',4,572,160);steps(1);const swipe={...lastState};assert(swipe.groundSpeed>0&&yawDelta(right.yaw,swipe.yaw)<-.015,'moving car preserves right swipe steering');pointer(canvas,'pointerup',4,572,160);
 joystick('pointermove',1,-.25,-.92);steps(7);const left={...lastState};assert(yawDelta(swipe.yaw,left.yaw)>.025,'left joystick steers LEFT');
 // A second finger cannot steal the steering joystick or release the first.
 joystick('pointerdown',5,1,1);joystick('pointerup',5,1,1);assert(q('.flight-stick').style.transform.includes('calc('));joystick('pointermove',1,0,1);steps(14);const reverse={...lastState};assert(reverse.groundSpeed<-.1,'down brakes then reverses actual car');
 joystick('pointercancel',1,0,1);steps(10);assert(Math.abs(lastState.groundSpeed)<.03,'cancel returns to braking / neutral');
 // Opening the menu while a finger is held clears both captured input and speed.
 joystick('pointerdown',1,0,-1);steps(5);click('[data-menu]');assert(!visible('.flight-joystick')&&!visible('.flight-height'));assert.equal(captured.size,0);const stopped={...lastState};steps(4);assert(Math.hypot(lastState.x-stopped.x,lastState.z-stopped.z)<.01);click('[data-menu]');steps(5);assert(Math.abs(lastState.groundSpeed)<.03);
 // A stale pointer event must not move the joystick after close.
 joystick('pointermove',1,0,-1);steps(3);assert(Math.abs(lastState.groundSpeed)<.03);assert.equal(q('.flight-stick').style.transform,'translate(-50%,-50%)');
 // Stop, dismount beside each physical personal ride, retain its scene mesh
 // at exactly the original transform, and enter the same parked ride by tap.
 function parkAndEnter(mode,keyboard=false){const before={...lastState};const key=k=>{for(const type of ['keydown','keyup'])canvas.dispatchEvent(new win.KeyboardEvent(type,{key:k,bubbles:true,cancelable:true}))};if(keyboard)key('e');else{assert.equal(q('[data-interact]').dataset.kind,'exit-ride');click('[data-interact]')}steps(4);assert.equal(lastState.rideMode,'walk');assert.equal(lastState.parkedRide.rideMode,mode);assert(Math.hypot(lastState.parkedRide.x-before.x,lastState.parkedRide.z-before.z)<.01);assert(Math.hypot(lastState.x-before.x,lastState.z-before.z)>.5);
 const mesh=scene.scene.getObjectByName('player-'+mode);assert(mesh?.visible);assert(Math.hypot(mesh.position.x-before.x,mesh.position.z-before.z)<.01);
 assert.equal(q('[data-interact]').dataset.kind,'own-ride');if(keyboard)key('e');else click('[data-interact]');steps(4);assert.equal(lastState.rideMode,mode);assert(!lastState.parkedRide);assert(Math.hypot(lastState.x-before.x,lastState.z-before.z)<.01);
 }
 parkAndEnter('car',true);
 // Walking and all other ride kinds have their own labels and no altitude buttons.
 switchMode('bike');assert.equal(q('[data-vehicle-action="hazard"]').getAttribute('aria-pressed'),'false');parkAndEnter('bike');assert.equal(q('.flight-joystick-label').textContent,'Ride');assert(!visible('.flight-height'));switchMode('cycle');assert(visible('[data-vehicle-action="horn"]'));assert.equal(q('[data-vehicle-action="horn"]').textContent,'Bell');assert(!visible('[data-vehicle-action="left"]'));parkAndEnter('cycle');assert.equal(q('.flight-joystick-label').textContent,'Ride');assert(!visible('.flight-height'));
 switchMode('walk');assert(!visible('.flight-vehicle-actions'));assert.equal(q('.flight-joystick-label').textContent,'Walk');assert(!visible('.flight-height'));const beforeWalk={...lastState};joystick('pointerdown',1,0,-.6);steps(8);joystick('pointerup',1,0,0);assert(Math.hypot(lastState.x-beforeWalk.x,lastState.z-beforeWalk.z)>.1,'walk touch really moves');
 // Jump the actual walker using desktop Space and mobile touch; measure real feet
 // height, landing and context routing (not simply a pose animation).
 steps(6);const jumpBase={...lastState};
 const doJump=fire=>{const before={...lastState};fire();let peak=before.y;for(let i=0;i<11;i++){step(65);peak=Math.max(peak,lastState.y)}steps(6);assert(peak-before.y>.35,'feet physically rise');assert(Math.abs(lastState.y-before.y)<.12,'lands on same surveyed floor');assert.equal(lastState.rideMode,'walk');return +(peak-before.y).toFixed(3)};
 const spaceRise=doJump(()=>{canvas.dispatchEvent(new win.KeyboardEvent('keydown',{key:' ',code:'Space',bubbles:true,cancelable:true}));canvas.dispatchEvent(new win.KeyboardEvent('keyup',{key:' ',code:'Space',bubbles:true,cancelable:true}))});
 const touchRise=doJump(()=>click('[data-player-action="jump"]'));
 console.log(JSON.stringify({actualJumpControls:'PASS',spaceRise,touchRise,origin:[jumpBase.x,jumpBase.y,jumpBase.z],landingY:lastState.y}));
 const sprint=q('[data-sprint]');assert(visible('[data-sprint]'));pointer(sprint,'pointerdown',8,780,340);assert.equal(sprint.getAttribute('aria-pressed'),'true');joystick('pointerdown',1,0,-.6);steps(3);pointer(sprint,'pointercancel',8,780,340);assert.equal(sprint.getAttribute('aria-pressed'),'false');joystick('pointerup',1,0,0);
 // Orientation changes cancel current gestures and retain mode-specific controls.
 joystick('pointerdown',1,0,-.6);Object.assign(vv,{width:393,height:722,offsetLeft:0,offsetTop:18});win.dispatchEvent(new win.Event('orientationchange'));assert.equal(captured.size,0);assert.equal(q('.flight-stick').style.transform,'translate(-50%,-50%)');
 switchMode('drone');assert.equal(q('.flight-joystick-label').textContent,'Fly');assert(visible('.flight-height'));assert(!visible('.flight-error'));click('[data-menu]');click('[data-phone]');assert(!visible('.flight-height')&&!visible('.flight-joystick'));click('[data-dialog-close]');assert(visible('.flight-height')&&visible('.flight-joystick'));
 console.log(JSON.stringify({runtime:'actual startDrone + model; emulated pointer events/CPU renderer only',car:{advance:Math.hypot(right.x-origin.x,right.z-origin.z),rightYaw:yawDelta(origin.yaw,right.yaw),leftYaw:yawDelta(swipe.yaw,left.yaw),swipeYaw:yawDelta(right.yaw,swipe.yaw),reverse:reverse.groundSpeed},flightMultiTouch:'PASS',allRideModeLabels:'PASS',parkAndEnterCarKeyboardBikeCycleTouch:'PASS',menuDialogGestureCancel:'PASS',orientation:'PASS',walking:'PASS',vehicleAuxiliaryControls:'PASS'}));
 stop();stop=null;
}finally{stop?.();await server.close();win.happyDOM.cancelAsync()}
