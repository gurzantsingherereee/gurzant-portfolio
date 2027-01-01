// Actual entry fallback and live world DOM/Three CPU scene at emulated iPhone
// landscape/portrait or desktop cadence (--desktop). Renderer is an instrumented
// CPU double; ideal RAF timestamps test scheduling, not GPU or device FPS.
import assert from 'node:assert/strict';
import {Window} from 'happy-dom';
import {createServer} from 'vite';
import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';
installGLTFTestTransport();
const desktop=process.argv.includes('--desktop'),target=desktop?60:30;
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
 assert(q('#drone-entry-status').textContent.includes('WebGL 2 is unavailable'));assert(!q('.drone-interface'));assert(!q('[data-drone-entry]').disabled);console.log('public-entry fallback PASS');
 const {startDrone}=await server.ssrLoadModule('/assets/drone/world.js'),{buildScene}=await server.ssrLoadModule('/assets/drone/scene.js');
 const rendererStats={r:0,w:0,h:0,renders:0,maxNear:0,scene:null};let lastState=null;
 const renderer={setPixelRatio(v){rendererStats.r=v},setSize(w,h){rendererStats.w=w;rendererStats.h=h},shadowMap:{},render(scene,cam){rendererStats.renders++;rendererStats.scene=scene;rendererStats.maxNear=Math.max(rendererStats.maxNear,cam.near)},dispose(){},forceContextLoss(){}};
 const effects=[];const audio={radio(){},mute(){},volume(){},visible(){},motor(){},ambient(){},effect(name,info){if(name==='impact')effects.push(info)},close(){}};
 let done=false,initError;const launched=startDrone({entry:q('#entry'),onExit:()=>{},runtime:{forceLow:true,skipStartHub:true,createRenderer:()=>renderer,createAudio:()=>audio}}).then(v=>{stop=v;done=true},e=>{initError=e;done=true});
 for(let i=0;i<80&&!done;i++){await sleep(0);if(q('[data-skip-launch]')&&!q('[data-skip-launch]').disabled)q('[data-skip-launch]').click();step()}
 await launched;if(initError)throw initError;assert.equal(typeof stop,'function');console.log('actual world ready');
 const overlay=q('.drone-interface');assert(overlay);assert.equal(overlay.style.getPropertyValue('--flight-vp-width'),'812px');assert.equal(overlay.style.getPropertyValue('--flight-vp-left'),'47px');assert.equal(doc.body.style.position,'fixed');assert.equal(rendererStats.w,812);assert.equal(rendererStats.h,375);if(desktop){assert(rendererStats.r<=1);assert(812*375*rendererStats.r**2<=750001)}else{assert(rendererStats.r<.88);assert(812*375*rendererStats.r**2<=250001)}assert.equal(renderer.shadowMap.enabled,false);
 for(let i=0;i<22;i++)step();if(q('[data-skip-sweep]')&&!q('.sweep-label').hidden)q('[data-skip-sweep]').click();if(q('[data-skip-zone]')&&!q('.zone-cinematic').hidden)q('[data-skip-zone]').click();


 // Actual integrated game with the real procedural terrain and menu route.
 const state=()=>{const txt=q('[data-air-debug]').textContent,m=txt.match(/XYZ ([-\d.]+) \/ ([-\d.]+) \/ ([-\d.]+)/);return {x:Number(m?.[1]),y:Number(m?.[2]),z:Number(m?.[3]),rideMode:q('.drone-interface').dataset.playerMode};};
 click('[data-menu]');click('[data-places]');click('[data-place=apex-expressway]');
 if(!q('[data-travel-skip]').hidden)click('[data-travel-skip]');for(let i=0;i<15;i++)step(130);
 assert.equal(q('.drone-interface').dataset.playerPhase,'flying');
 const arrived=state();assert(arrived.z<-1300&&arrived.z>-1400,JSON.stringify(arrived));
 click('[data-menu]');click('[data-ride]');click('[data-ride-id=car]');for(let i=0;i<10;i++)step(130);
 assert.equal(state().rideMode,'car');const before=state();console.log('actual car ready',JSON.stringify(before));const down=k=>q('.flight-canvas').dispatchEvent(new win.KeyboardEvent('keydown',{key:k,bubbles:true})),up=k=>q('.flight-canvas').dispatchEvent(new win.KeyboardEvent('keyup',{key:k,bubbles:true}));
 function speed(){return Number(q('[data-core-status]').textContent.match(/(\d+) km\/h/)?.[1]||0);}
 const joy=q('.flight-joystick');joy.getBoundingClientRect=()=>({left:60,top:255,width:100,height:100,right:160,bottom:355});
 joy.setPointerCapture=()=>{};joy.releasePointerCapture=()=>{};joy.hasPointerCapture=()=>true;
 const pointer=(type,v)=>joy.dispatchEvent(new win.PointerEvent(type,{pointerId:1,pointerType:'touch',isPrimary:true,button:0,buttons:type==='pointerup'?0:1,clientX:110,clientY:305+v*37,bubbles:true,cancelable:true}));
 assert(!desktop?!joy.hidden:true);
 let peak=0,highwayFrames=0,fullSpeedFrames=0;if(desktop)down('w');else pointer('pointerdown',-1);
 for(let i=0;i<180;i++){step(130);peak=Math.max(peak,speed());if(q('[data-core-status]').textContent.includes('highway speed'))highwayFrames++;if(i%30===29)console.log('actual normal throttle',i+1,peak,speed(),JSON.stringify(state()));fullSpeedFrames=speed()>=299?fullSpeedFrames+1:0;if(fullSpeedFrames>=3)break;}
 const accelerated=state();assert(peak>=299&&peak<=301&&highwayFrames>0,JSON.stringify({peak,accelerated,core:q('[data-core-status]').textContent}));assert(before.z-accelerated.z>500&&fullSpeedFrames>=3);assert(speed()>=295,'must be moving at full speed when brake starts: '+q('[data-core-status]').textContent);
 assert(!q('[data-core-status]').textContent.includes('arcade boost'));
 if(desktop){up('w');down('s');}else pointer('pointermove',1);
 let brakeUntil=0;while(speed()>3&&brakeUntil++<70)step(130);
 if(desktop)up('s');else pointer('pointerup',0);for(let i=0;i<10;i++)step(130);
 const braked=speed(),stopped=state(),brakeDistance=accelerated.z-stopped.z;assert(brakeUntil>0&&braked<=1&&brakeDistance>10&&brakeDistance<350,JSON.stringify({braked,brakeUntil,brakeDistance,state:stopped}));console.log('actual brake result',JSON.stringify({brakeUntil,brakeDistance,stopped}));
 // Diagnostic continuation across the location reached at the end of the
 // first long run. Do not conceal a stopped car: log visible notice and
 // actual impact callbacks if the normal controller stops.
 let continuation=null;
 if(process.argv.includes('--continued')){
  const from=state(),effectsBefore=effects.length;if(desktop)down('w');else pointer('pointerdown',-1);
  let frames=0,lastSpeed=0,drop=null;const junctionKmh=[];for(;frames<340&&(state().z>-2850||lastSpeed<200);frames++){
   step(130);const kmh=speed();
   if(lastSpeed>40&&kmh<10){drop={frame:frames,priorKmh:lastSpeed,kmh,at:state(),notice:q('.photo-notice').textContent,impacts:effects.slice(effectsBefore)};break;}
   lastSpeed=kmh;const z=state().z;if(z<=-2730&&z>=-2800)junctionKmh.push(kmh);
   if(frames%15===14)console.log('actual continuation',frames+1,kmh,JSON.stringify(state()),q('.photo-notice').textContent);
  }
  if(desktop)up('w');else pointer('pointerup',0);
  continuation={from,to:state(),frames,lastSpeed,drop,junctionKmh,impactEvents:effects.slice(effectsBefore)};
  console.log('continuation evidence',JSON.stringify(continuation));assert(!drop&&junctionKmh.length>0&&Math.max(...junctionKmh)<=90&&state().z<=-2850&&lastSpeed>=200&&effects.length===effectsBefore,'junction approach and continuation failed '+JSON.stringify(continuation));
 }
 click('[data-menu]');click('[data-reset]');for(let i=0;i<8;i++)step(130);assert.equal(state().rideMode,'drone');
 click('.flight-quick [data-exit]');stop=null;assert(!q('.drone-interface'));
 console.log(JSON.stringify({status:'actual integrated AIR normal no-boost controls PASS',test:'CPU renderer double only, no GPU or physical hardware FPS claim',before,accelerated,peakKmh:peak,highwayFrames,control:desktop?'keyboard':'touch',brakeUntil,brakeDistance,afterBrakeKmh:braked,distance:before.z-accelerated.z,continuation,reset:true,exit:true}));
}finally{stop?.();await server.close();win.happyDOM.cancelAsync();}
