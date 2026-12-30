// Actual entry fallback and live world DOM/Three CPU scene at emulated iPhone
// landscape/portrait or desktop cadence (--desktop). Renderer is an instrumented
// CPU double; ideal RAF timestamps test scheduling, not GPU or device FPS.
import assert from 'node:assert/strict';
import {Window} from 'happy-dom';
import fs from 'node:fs/promises';import path from 'node:path';import {fileURLToPath} from 'node:url';
import {createServer} from 'vite';
import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';
import {DANCE_COUNT_IN,DANCE_BEAT_MS,DANCE_STEPS,FOLK_DANCE_PATTERN} from '../assets/drone/dance-session.js';
installGLTFTestTransport();
// Vite SSR glob asset imports can resolve to exact file URLs. Serve only
// explicitly checked-in licensed Rocketbox GLBs in this harness, as the
// production browser receives their hashed Vite URLs. No fake meshes.
const fetchAsset=globalThis.fetch,assetRoot=path.resolve(process.cwd(),'assets/drone/humans');
globalThis.fetch=async(input,opts)=>{const raw=typeof input==='string'?input:input.url||String(input),u=new URL(raw,'https://air.test');let f=u.protocol==='file:'?fileURLToPath(u):u.hostname==='air.test'&&u.pathname.startsWith('/@fs/')?decodeURIComponent(u.pathname.slice(4)):null;if(f&&path.dirname(path.resolve(f))===assetRoot&&f.endsWith('.glb')){const bytes=await fs.readFile(f);return new Response(bytes,{status:200,headers:{'Content-Type':'model/gltf-binary','Content-Length':String(bytes.length)}});}if(raw.includes('Male_Adult')||raw.includes('Female_Adult')||raw.includes('rocketbox-anims'))console.log('harness licensed asset request',u.protocol,u.pathname);return fetchAsset(input,opts);};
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
 assert(q('#drone-entry-status').textContent.includes('WebGL 2 is unavailable'));assert(!q('.drone-interface'));assert(!q('[data-drone-entry]').disabled);
 globalThis.WebGL2RenderingContext=class {};
 const {startDrone}=await server.ssrLoadModule('/assets/drone/world.js'),{buildScene}=await server.ssrLoadModule('/assets/drone/scene.js');
 const rendererStats={r:0,w:0,h:0,renders:0,maxNear:0,scene:null};let lastState=null;
 const renderer={setPixelRatio(v){rendererStats.r=v},setSize(w,h){rendererStats.w=w;rendererStats.h=h},shadowMap:{},render(scene,cam){rendererStats.renders++;rendererStats.scene=scene;rendererStats.camera=cam;rendererStats.maxNear=Math.max(rendererStats.maxNear,cam.near)},dispose(){},forceContextLoss(){}};
 let muted=false,cues=0,danceMode=false;const audio={radio(){},mute(v){muted=v},volume(){},visible(){},motor(){},ambient(){},danceMode(v){danceMode=v},effect(type){if(type==='dance-beat'&&!muted)cues++},close(){}};
 let done=false,initError;const launched=startDrone({entry:q('#entry'),onExit:()=>{},runtime:{forceLow:true,skipStartHub:true,createRenderer:()=>renderer,createAudio:()=>audio}}).then(v=>{stop=v;done=true},e=>{initError=e;done=true});
 for(let i=0;i<80&&!done;i++){await sleep(0);if(q('[data-skip-launch]')&&!q('[data-skip-launch]').disabled)q('[data-skip-launch]').click();step()}
 await launched;if(initError)throw initError;assert.equal(typeof stop,'function');
 const overlay=q('.drone-interface');assert(overlay);assert.equal(overlay.style.getPropertyValue('--flight-vp-width'),'812px');assert.equal(overlay.style.getPropertyValue('--flight-vp-left'),'47px');assert.equal(doc.body.style.position,'fixed');assert.equal(rendererStats.w,812);assert.equal(rendererStats.h,375);if(desktop){assert(rendererStats.r<=1);assert(812*375*rendererStats.r**2<=750001)}else{assert(rendererStats.r<.88);assert(812*375*rendererStats.r**2<=250001)}assert.equal(renderer.shadowMap.enabled,false);
 for(let i=0;i<22;i++)step();if(q('[data-skip-sweep]')&&!q('.sweep-label').hidden)q('[data-skip-sweep]').click();if(q('[data-skip-zone]')&&!q('.zone-cinematic').hidden)q('[data-skip-zone]').click();


 // Public initial arrival, then actual manual flight and walking, not an
 // artificial stage teleport. The park's marked floor owns the E context.
 const visible=s=>{const a=q(s);return a&&!a.hidden&&!a.closest('[hidden]')},down=k=>q('.flight-canvas').dispatchEvent(new win.KeyboardEvent('keydown',{key:k,bubbles:true})),up=k=>q('.flight-canvas').dispatchEvent(new win.KeyboardEvent('keyup',{key:k,bubbles:true}));const steps=(n,dt=130)=>{for(let i=0;i<n;i++)step(dt)};
 const state=()=>{const m=q('[data-air-debug]').textContent.match(/XYZ ([-\d.]+) \/ ([-\d.]+) \/ ([-\d.]+)/);return{x:+m[1],y:+m[2],z:+m[3],mode:overlay.dataset.playerMode}};
 click('[data-menu]');click('[data-places]');click('[data-place=cedar-junction]');if(visible('[data-travel-skip]'))click('[data-travel-skip]');steps(18);if(visible('[data-skip-zone]'))click('[data-skip-zone]');steps(8);const arrived=state();assert(Math.hypot(arrived.x-780,arrived.z+1160)<2,JSON.stringify(arrived));
 const heading=()=>Number(q('[data-regional-player]').getAttribute('transform').match(/rotate\(([-\d.]+)\)/)?.[1]),diff=(a,b)=>((a-b+540)%360)-180;
 function turn(a){for(let i=0;i<200&&Math.abs(diff(a,heading()))>4;i++){const k=diff(a,heading())>0?'d':'a';down(k);step(65);up(k);step(65);}assert(Math.abs(diff(a,heading()))<6,'heading '+heading()+' target '+a);}
 const target={x:680,z:-1214.2};for(let i=0;i<24;i++){const p=state(),dx=target.x-p.x,dz=target.z-p.z,d=Math.hypot(dx,dz);if(d<2.3)break;turn((Math.atan2(dx,-dz)*180/Math.PI+360)%360);down('w');for(let j=0;j<Math.min(25,Math.max(1,Math.floor(d/4)));j++)step(130);up('w');steps(7);}const approach=state();console.log('Actual flight to park',approach);assert(Math.hypot(approach.x-target.x,approach.z-target.z)<5,JSON.stringify(approach));
 click('[data-menu]');click('[data-ride]');click('[data-ride-id=walk]');steps(9);assert(state().mode==='walk');const walker=()=>rendererStats.scene.getObjectByName('player-walk');
 const joy=q('.flight-joystick');joy.getBoundingClientRect=()=>({left:15,top:270,width:100,height:100,right:115,bottom:370});const captures=new Set();joy.setPointerCapture=id=>captures.add(id);joy.hasPointerCapture=id=>captures.has(id);joy.releasePointerCapture=id=>captures.delete(id);function forward(n){if(desktop){down('w');steps(n);up('w');}else{const ev=(type,y)=>joy.dispatchEvent(new win.PointerEvent(type,{pointerType:'touch',pointerId:14,isPrimary:true,button:0,buttons:1,clientX:65,clientY:y,bubbles:true,cancelable:true}));ev('pointerdown',297);steps(n);ev('pointerup',320);}}

 for(let i=0;i<20&&(!visible('[data-interact]')||!q('[data-context-label]').textContent.includes('courtyard steps'));i++){const p=state(),dx=685-p.x,dz=-1214.2-p.z;if(Math.hypot(dx,dz)<.4)break;turn((Math.atan2(dx,-dz)*180/Math.PI+360)%360);forward(Math.min(12,Math.max(1,Math.round(Math.hypot(dx,dz)/.35))));steps(4);}
 const floor=state();console.log('Actual walk to stage',floor,q('[data-context-label]').textContent);assert(q('[data-context-label]').textContent.includes('courtyard steps')&&visible('[data-interact]'));
 for(let i=0;i<100;i++){const names=[];rendererStats.scene.getObjectByName('Cedar Junction original civic spaces').traverse(o=>{if(o.name.startsWith('AIR-real-human-'))names.push(o.name)});if(names.length>=2)break;await sleep(20);step(130);}
 const names=[];rendererStats.scene.getObjectByName('Cedar Junction original civic spaces').traverse(o=>{if(o.name.startsWith('AIR-real-human-'))names.push(o.name)});assert.equal(names.length,2);
 const startRound=walker().position.clone();if(desktop){down('e');up('e')}else click('[data-interact]');assert(visible('[data-dance-hud]'));assert(q('[data-dance-hud]').textContent.includes('Courtyard Steps'));assert(danceMode);step(DANCE_BEAT_MS*DANCE_COUNT_IN);
 for(let i=0;i<DANCE_STEPS;i++){const dir=FOLK_DANCE_PATTERN[i%8];if(desktop){const k=dir==='left'?'a':'d';down(k);up(k)}else click('[data-dance-'+dir+']');if(i===10){click('[data-dance-mute]');assert(muted);}if(i===18){click('[data-dance-mute]');assert(!muted);}if(i<DANCE_STEPS-1)step(DANCE_BEAT_MS)}
 step(221);assert(q('[data-dance-cue]').textContent.includes('Round complete'));const saved=JSON.parse(win.localStorage.getItem('gurzant-air-v2'));assert.equal(saved.bestFolkDance,3100);assert.equal(saved.bestDance,0);console.log('Stage while dancing',startRound.toArray(),walker().position.toArray(),state());assert(Math.hypot(startRound.x-walker().position.x,startRound.z-walker().position.z)<.12);click('[data-dance-replay]');step(480);assert(danceMode);click('[data-dance-back]');assert(!visible('[data-dance-hud]')&&!danceMode);
 click('[data-menu]');click('[data-reset]');steps(5);click('.flight-quick [data-exit]');stop=null;assert(!q('.drone-interface'));console.log(JSON.stringify({actualOutdoorDance:true,device:desktop?'desktop':'mobile',arrived,approach,floor,score:3100,licensed:names.length,resetExit:true,physicalDeviceFPS:'unmeasured'}));
}finally{stop?.();await server.close();win.happyDOM.cancelAsync();}
