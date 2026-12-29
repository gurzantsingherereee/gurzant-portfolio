// Actual entry fallback and live world DOM/Three CPU scene at emulated iPhone
// landscape/portrait or desktop cadence (--desktop). Renderer is an instrumented
// CPU double; ideal RAF timestamps test scheduling, not GPU or device FPS.
import assert from 'node:assert/strict';
import {Window} from 'happy-dom';
import {createServer} from 'vite';
import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';
installGLTFTestTransport();
const desktop=process.argv.includes('--desktop'),target=desktop?60:30;
const win=new Window({url:'https://air.test/'}),doc=win.document;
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
 const renderer={setPixelRatio(v){rendererStats.r=v},setSize(w,h){rendererStats.w=w;rendererStats.h=h},shadowMap:{},render(scene,cam){rendererStats.renders++;rendererStats.scene=scene;rendererStats.maxNear=Math.max(rendererStats.maxNear,cam.near)},dispose(){},forceContextLoss(){}};
 const audio={radio(){},mute(){},volume(){},visible(){},motor(){},ambient(){},effect(){},close(){}};
 let done=false,initError;const launched=startDrone({entry:q('#entry'),onExit:()=>{},runtime:{forceLow:true,skipStartHub:true,createRenderer:()=>renderer,createScene:(_r,t,l,low,opts)=>{const m=buildScene(null,t,l,low,opts),u=m.update;m.update=(s,...args)=>{lastState={...s};return u(s,...args)};return m},createAudio:()=>audio}}).then(v=>{stop=v;done=true},e=>{initError=e;done=true});
 for(let i=0;i<80&&!done;i++){await sleep(0);if(q('[data-skip-launch]')&&!q('[data-skip-launch]').disabled)q('[data-skip-launch]').click();step()}
 await launched;if(initError)throw initError;assert.equal(typeof stop,'function');
 const overlay=q('.drone-interface');assert(overlay);assert.equal(overlay.style.getPropertyValue('--flight-vp-width'),'812px');assert.equal(overlay.style.getPropertyValue('--flight-vp-left'),'47px');assert.equal(doc.body.style.position,'fixed');assert.equal(rendererStats.w,812);assert.equal(rendererStats.h,375);if(desktop){assert(rendererStats.r<=1);assert(812*375*rendererStats.r**2<=750001)}else{assert(rendererStats.r<.88);assert(812*375*rendererStats.r**2<=250001)}assert.equal(renderer.shadowMap.enabled,false);
 for(let i=0;i<22;i++)step();if(q('[data-skip-sweep]')&&!q('.sweep-label').hidden)q('[data-skip-sweep]').click();if(q('[data-skip-zone]')&&!q('.zone-cinematic').hidden)q('[data-skip-zone]').click();

 // Enter actual AIR, load original boat lazily, fly to the dry shore at
 // full cinematic duration and switch to on-foot movement.
 click('[data-menu]');click('[data-ride]');click('[data-boat-option]');
 const dl=Date.now()+16000;while(!q('[data-boat-guide]')&&Date.now()<dl){await sleep(50);step(130)}
 assert(q('[data-boat-guide]'),'original boat loaded');click('[data-boat-guide]');
 for(let i=0;i<42;i++)step(130);
 assert(q('.fast-travel').hidden);assert(lastState.x<-235&&Math.abs(lastState.z-82)<2,'actual shore flight');assert.equal(lastState.rideMode,'drone');
 const input=(type,key)=>q('.flight-canvas').dispatchEvent(new win.KeyboardEvent(type,{key,bubbles:true}));
 const down=k=>input('keydown',k),up=k=>input('keyup',k);
 down('f');up('f');step(130);assert.equal(lastState.rideMode,'walk');
 // Westward on the dry shore then physically onto the original pontoon.
 down('w');for(let i=0;i<85&&lastState.x>-254.2;i++)step(100);up('w');
 for(let i=0;i<3;i++)step(60);
 console.log('Actual walker at marina',JSON.stringify(lastState));
 assert(Math.abs(lastState.x+254.1167)<1.1,'walk onto Marina dock without teleport');assert(Math.abs(lastState.z-82)<.5);
 // Existing E interaction boards only beside the physical dock/gangway.
 down('e');up('e');step(130);step(130);assert.equal(lastState.rideMode,'boat');
 assert(rendererStats.scene.getObjectByName('Original AIR motor launch').visible);assert(rendererStats.scene.getObjectByName('Western sea').material.uniforms.airFlowField?.value?.isDataTexture,'actual water shader uses authored directional current texture');assert(q('polyline[stroke="#d6f8ef"]').getAttribute('display')==='inline');assert.equal(q('.flight-joystick-label').textContent,'Sail');assert(q('.flight-height').hidden);
 const berth={...lastState};
 const joy=q('.flight-joystick'),captured=new Set();joy.getBoundingClientRect=()=>({x:60,y:255,left:60,top:255,width:100,height:100,right:160,bottom:355});
 joy.setPointerCapture=id=>captured.add(id);joy.hasPointerCapture=id=>captured.has(id);joy.releasePointerCapture=id=>captured.delete(id);
 const stick=(type,x,z)=>joy.dispatchEvent(new win.PointerEvent(type,{bubbles:true,pointerId:7,pointerType:'touch',button:0,clientX:110+x*37,clientY:305+z*37}));
 if(desktop)down('w');else stick('pointerdown',0,-1);for(let i=0;i<52;i++)step(100);assert(rendererStats.scene.getObjectByName('Boat wake pool').count>0,'actual pooled wake appears behind moving source boat');if(desktop)up('w');else stick('pointerup',0,0);for(let i=0;i<40;i++)step(100);
 console.log('Actual boat after throttle',JSON.stringify(lastState));assert(lastState.x<berth.x-6);assert(lastState.y<0);assert.equal(lastState.rideMode,'boat');
 // At sea F must not cause a land snap; stay in the actual boat state.
 down('f');up('f');step(100);assert.equal(lastState.rideMode,'boat');
 // Steer both ways at idle and return to the same heading, then reverse to
 // the original berth. Slow approach checks the full hull against the dock.
 const oldYaw=lastState.yaw;down('a');for(let i=0;i<9;i++)step(100);up('a');const left=lastState.yaw;assert(Math.abs(left-oldYaw)>.05);
 down('d');for(let i=0;i<17;i++)step(100);up('d');down('a');for(let i=0;i<9;i++)step(100);up('a');for(let i=0;i<12;i++)step(100);
 // Align heading towards open water, within a small angle before reversing.
 // Use a very slight seaward reverse angle so the stern cannot
 // drift toward the pontoon's real side during this close-quarters test.
 const targetYaw=Math.PI/2-.012;
 for(let i=0;i<40&&Math.abs(lastState.yaw-targetYaw)>.01;i++){const k=lastState.yaw<targetYaw?'a':'d';down(k);step(50);up(k);}
 for(let i=0;i<5;i++)step(50);
 down('s');for(let i=0;i<240&&lastState.x<berth.x-.44;i++)step(100);up('s');for(let i=0;i<20;i++)step(100);
 console.log('Actual return boat',JSON.stringify(lastState));
 assert(Math.hypot(lastState.x-berth.x,lastState.z-berth.z)<.65,'must return to real berth');
 assert(Math.abs(lastState.speed)<.22);down('f');up('f');step(130);assert.equal(lastState.rideMode,'walk');
 assert(Math.abs(lastState.x+254.1167)<.2&&lastState.z>83,'actual measured disembark');click('[data-menu]');click('.flight-quick [data-exit]');stop=null;assert(!q('.drone-interface'));
 console.log(JSON.stringify({actualAIRBoat:'PASS',sourceModel:true,shoreTravel:true,dockWalk:true,boarding:true,touchThrottle:!desktop,keyboardThrottle:desktop,routeMap:true,wake:true,reverse:true,bothTurns:true,midSeaDisembarkRejected:true,returnAndExit:true,gpuOrDeviceFPS:'not measured'}));
}finally{stop?.();await server.close();win.happyDOM.cancelAsync();}
