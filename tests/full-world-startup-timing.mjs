// Actual entry fallback and live world DOM/Three CPU scene at emulated iPhone
// landscape/portrait or desktop cadence (--desktop). Renderer is an instrumented
// CPU double; ideal RAF timestamps test scheduling, not GPU or device FPS.
import assert from 'node:assert/strict';
import * as T from 'three';
import {Window} from 'happy-dom';
import {createServer} from 'vite';
import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';
installGLTFTestTransport();
const desktop=process.argv.includes('--desktop'),target=desktop?60:30,cancelAt=Number(process.argv.find(x=>x.startsWith('--cancel-at='))?.split('=')[1]||0);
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
 assert(q('#drone-entry-status').textContent.includes('WebGL 2 is unavailable'));assert(!q('.drone-interface'));assert(!q('[data-drone-entry]').disabled);
 // CPU renderer double only; use the same asset guards across compared commits.
 const importStarted=performance.now();
 const {startDrone}=await server.ssrLoadModule('/assets/drone/world.js');
 const importMs=performance.now()-importStarted;
 const rendererStats={r:0,w:0,h:0,renders:0,maxNear:0,scene:null};let lastState=null;
 const renderer={setPixelRatio(v){rendererStats.r=v},setSize(w,h){rendererStats.w=w;rendererStats.h=h},shadowMap:{},render(scene,cam){rendererStats.renders++;rendererStats.scene=scene;rendererStats.maxNear=Math.max(rendererStats.maxNear,cam.near)},dispose(){},forceContextLoss(){}};
 const audio={radio(){},mute(){},volume(){},visible(){},motor(){},ambient(){},effect(){},close(){}};
 const memBefore=process.memoryUsage();const initStarted=performance.now(),stages=[];let cancelled=false;
 let done=false,initError;const launched=startDrone({entry:q('#entry'),onExit:()=>{},runtime:{forceLow:true,skipStartHub:true,createRenderer:()=>renderer,createAudio:()=>audio}}).then(v=>{stop=v;done=true},e=>{initError=e;done=true});
 const startupDeadline=Date.now()+240000;
 while(!done&&Date.now()<startupDeadline){await sleep(10);const progress=q('.flight-loading progress');const value=Number(progress?.value);if(value&&stages.at(-1)?.value!==value)stages.push({value,label:q('[data-loading]').textContent,ms:performance.now()-initStarted});if(cancelAt&&value>=cancelAt&&!cancelled){cancelled=true;click('.flight-loading [data-exit]')}else if(q('[data-skip-launch]')&&!q('[data-skip-launch]').disabled)q('[data-skip-launch]').click();step()}
 assert(done,"full world did not finish within test deadline");await launched;if(initError)throw initError;if(cancelAt){assert(cancelled,'requested stage reached: '+JSON.stringify({stages,returned:typeof stop,error:q('[data-error]')?.textContent,progress:q('progress')?.value}));assert.equal(stop,null);assert(!q('.drone-interface'));assert(!q('main').inert);assert.equal(rendererStats.renders,0);assert.equal(callbacks.size,0);console.log(JSON.stringify({cancelAt,stages,midStartupExit:'PASS'}));process.exitCode=0;}else{assert.equal(typeof stop,'function');const initMs=performance.now()-initStarted;
 const overlay=q('.drone-interface');assert(overlay);assert.equal(overlay.style.getPropertyValue('--flight-vp-width'),'812px');assert.equal(overlay.style.getPropertyValue('--flight-vp-left'),'47px');assert.equal(doc.body.style.position,'fixed');assert.equal(rendererStats.w,812);assert.equal(rendererStats.h,375);if(desktop){assert(rendererStats.r<=1);assert(812*375*rendererStats.r**2<=750001)}else{assert(rendererStats.r<.88);assert(812*375*rendererStats.r**2<=250001)}assert.equal(renderer.shadowMap.enabled,false);
 for(let i=0;i<22;i++)step();if(q('[data-skip-sweep]')&&!q('.sweep-label').hidden)q('[data-skip-sweep]').click();if(q('[data-skip-zone]')&&!q('.zone-cinematic').hidden)q('[data-skip-zone]').click();



 // Actual full-world renderer-double path, with no alternate scene constructor.
 // Do not turn wall-clock timings into hardware FPS; use identical conditions.
 const readyMs=performance.now()-initStarted;
 const s1=q('[data-air-debug]').textContent;
 assert(s1.includes('World streaming active'),s1);
 assert(rendererStats.renders>0);
 let objects=0,meshes=0;rendererStats.scene.traverse(o=>{objects++;if(o.isMesh)meshes++});
 const memAfter=process.memoryUsage();const stats={importMs,initMs,readyMs,stages,objects,meshes,renders:rendererStats.renders,heapDeltaBytes:memAfter.heapUsed-memBefore.heapUsed,debug:s1,fullWorld:true,renderer:'CPU double',tier:'low',desktop};
 console.log(JSON.stringify(stats));
 click('.flight-quick [data-exit]');stop=null;assert(!q('.drone-interface'));assert(!q('main').inert);console.log('Full-world startup and Exit PASS');}
}finally{stop?.();await server.close();win.happyDOM.cancelAsync();}
