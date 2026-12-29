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
 const rendererStats={r:0,w:0,h:0,renders:0,maxNear:0,scene:null};
 const renderer={setPixelRatio(v){rendererStats.r=v},setSize(w,h){rendererStats.w=w;rendererStats.h=h},shadowMap:{},render(scene,cam){rendererStats.renders++;rendererStats.scene=scene;rendererStats.maxNear=Math.max(rendererStats.maxNear,cam.near)},dispose(){},forceContextLoss(){}};
 const audio={radio(){},mute(){},volume(){},visible(){},motor(){},ambient(){},effect(){},close(){}};
 let done=false,initError;const launched=startDrone({entry:q('#entry'),onExit:()=>{},runtime:{forceLow:true,skipStartHub:true,createRenderer:()=>renderer,createScene:(_r,t,l,low,opts)=>buildScene(null,t,l,low,opts),createAudio:()=>audio}}).then(v=>{stop=v;done=true},e=>{initError=e;done=true});
 for(let i=0;i<80&&!done;i++){await sleep(0);if(q('[data-skip-launch]')&&!q('[data-skip-launch]').disabled)q('[data-skip-launch]').click();step()}
 await launched;if(initError)throw initError;assert.equal(typeof stop,'function');
 const overlay=q('.drone-interface');assert(overlay);assert.equal(overlay.style.getPropertyValue('--flight-vp-width'),'812px');assert.equal(overlay.style.getPropertyValue('--flight-vp-left'),'47px');assert.equal(doc.body.style.position,'fixed');assert.equal(rendererStats.w,812);assert.equal(rendererStats.h,375);if(desktop){assert(rendererStats.r<=1);assert(812*375*rendererStats.r**2<=750001)}else{assert(rendererStats.r<.88);assert(812*375*rendererStats.r**2<=250001)}assert.equal(renderer.shadowMap.enabled,false);
 for(let i=0;i<22;i++)step();if(q('[data-skip-sweep]')&&!q('.sweep-label').hidden)q('[data-skip-sweep]').click();if(q('[data-skip-zone]')&&!q('.zone-cinematic').hidden)q('[data-skip-zone]').click();
 const sample=hz=>{const before=rendererStats.renders;for(let i=0;i<hz;i++)step(1000/hz);const draws=rendererStats.renders-before;assert(Math.abs(draws-target)<=1,`${hz}Hz host must schedule ~${target} draws, observed ${draws}`);return draws};
 assert(overlay.classList.contains(desktop?'air-keyboard':'air-touch'));assert.equal(q('.flight-joystick').hidden,desktop,'input capability, not narrow viewport, chooses joystick');assert.equal(q('.flight-height').hidden,desktop);const actualScheduled=Object.fromEntries([60,90,120,144,165].map(hz=>[hz,sample(hz)]));assert(rendererStats.maxNear<=.075+.00001);
 // A visible blocked callback must produce just one draw and discard its
 // missed slots; tiny subsequent callbacks cannot empty a phantom backlog.
 let before=rendererStats.renders;step(10000);assert.equal(rendererStats.renders,before+1);step(1);step(1);assert.equal(rendererStats.renders,before+1);step(1000/target);assert.equal(rendererStats.renders,before+2);
 // Real visibility handlers suspend draws and restart a fresh cadence.
 doc.hidden=true;doc.dispatchEvent(new win.Event('visibilitychange'));before=rendererStats.renders;step(50000);assert.equal(rendererStats.renders,before);
 doc.hidden=false;doc.dispatchEvent(new win.Event('visibilitychange'));step(1);assert.equal(rendererStats.renders,before+1);step(1);assert.equal(rendererStats.renders,before+1);
 // Switching actual quality controls changes geometry/buffer quality, not
 // the device's frame target and not the accumulated timing phase.
 const quality=q('[data-quality]');quality.value='medium';quality.dispatchEvent(new win.Event('change',{bubbles:true}));const medium=sample(144);
 quality.value='low';quality.dispatchEvent(new win.Event('change',{bubbles:true}));const low=sample(165);assert(!q('.flight-error')||q('.flight-error').hidden);
 // Actual entry also exercises Auto on the phone (not just the pure
 // governor). Earlier forceLow/manual scheduling checks remain unchanged.
 let adaptive=null;
 if(!desktop){
  quality.value='auto';quality.dispatchEvent(new win.Event('change',{bubbles:true}));
  const startingRatio=rendererStats.r;assert.equal(renderer.shadowMap.enabled,false);
  click('[data-menu]');for(let i=0;i<125;i++)step(130);
  assert.equal(renderer.shadowMap.enabled,false,'opened Menu must not collect upgrade evidence');click('[data-menu]');
  let stableSecs=0;while(!renderer.shadowMap.enabled&&stableSecs<17){sample(144);stableSecs++;}
  assert(stableSecs>=13&&stableSecs<=17,'only prolonged active 30Hz cadence begins medium trial');
  assert.equal(quality.value,'auto');assert(q('[data-fps]').textContent.includes('medium'));
  const mediumRatio=rendererStats.r;assert(mediumRatio>startingRatio&&812*375*mediumRatio**2<=400001,'actual medium buffer rises but respects its cap');
  let poorSecs=0;while(renderer.shadowMap.enabled&&poorSecs<5){for(let i=0;i<19;i++)step(1000/19);poorSecs++;}
  assert(poorSecs<=5);assert.equal(renderer.shadowMap.enabled,false);assert(q('[data-fps]').textContent.includes('low'));assert.equal(quality.value,'auto');
  // Even another clean active run immediately after failure must not re-probe.
  for(let i=0;i<16;i++)sample(120);assert.equal(renderer.shadowMap.enabled,false,'cooldown holds after failed probe');
  adaptive={activeSecondsToTrial:stableSecs,ratioLow:startingRatio,ratioMedium:mediumRatio,secondsToRetreat:poorSecs,menuBlocksPromotion:'PASS',cooldownBlocksImmediateRetry:'PASS',autoStayedSelected:'PASS'};
  quality.value='low';quality.dispatchEvent(new win.Event('change',{bubbles:true}));
 }
 // iOS landscape safe-left and visual viewport offset disappear on rotation.
 Object.assign(vv,{width:393,height:722,offsetLeft:0,offsetTop:18});vv.dispatchEvent(new win.Event('resize'));
 assert.equal(rendererStats.w,393);assert.equal(rendererStats.h,722);assert.equal(overlay.style.getPropertyValue('--flight-vp-left'),'0px');assert.equal(overlay.style.getPropertyValue('--flight-vp-top'),'18px');
 click('[data-menu]');assert(overlay.classList.contains('flight-menu-open'));click('.flight-quick [data-exit]');stop=null;assert(!q('.drone-interface'));assert.equal(doc.body.style.position,'');assert.equal(doc.body.style.overflow,'');assert.equal(doc.head.querySelector('meta').content,'width=device-width, initial-scale=1');assert(!q('main').inert);
 console.log(JSON.stringify({entryNoWebGLFallback:'PASS',actualSceneCPU:'PASS',schedule:{target,idealCallbackHzToScheduledDraws:actualScheduled,afterGraphicsChange:{mediumAt144Hz:medium,lowAt165Hz:low},suspendAndResume:'PASS',missedSlotsDiscarded:'PASS',notMeasuredFPS:true},adaptive,portraitBuffer:[rendererStats.w,rendererStats.h],physicalPixelRatio:rendererStats.r,landscapeToPortraitAndMetaRestore:'PASS',renderer:'instrumented CPU test double'}));
}finally{stop?.();await server.close();win.happyDOM.cancelAsync();}
