// Actual entry fallback and live world DOM/Three CPU scene at emulated iPhone
// landscape/portrait or desktop cadence (--desktop). Renderer is an instrumented
// CPU double; ideal RAF timestamps test scheduling, not GPU or device FPS.
import assert from 'node:assert/strict';
import {Window} from 'happy-dom';
import fs from 'node:fs/promises';import path from 'node:path';import {fileURLToPath} from 'node:url';
import {createServer} from 'vite';
import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';
import {DANCE_COUNT_IN,DANCE_BEAT_MS,DANCE_STEPS,danceDirection} from '../assets/drone/dance-session.js';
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


 // Existing game menu must guide the visitor to the actual Night District,
 // not open an ungrounded dance session. All subsequent inputs are public UI.
 const visible=s=>{const a=q(s);return a&&!a.hidden&&!a.closest('[hidden]')},down=k=>q('.flight-canvas').dispatchEvent(new win.KeyboardEvent('keydown',{key:k,bubbles:true})),up=k=>q('.flight-canvas').dispatchEvent(new win.KeyboardEvent('keyup',{key:k,bubbles:true}));const steps=(n,dt=130)=>{for(let i=0;i<n;i++)step(dt)};
 click('[data-menu]');click('[data-games]');const guide=[...q('[data-dialog-content]').querySelectorAll('button')].find(b=>b.textContent==='Dance');assert(guide);guide.click();assert(q('[data-dialog-content]').textContent.includes('walk onto the marked dance floor'));assert(!visible('[data-dance-hud]'));const fly=[...q('[data-dialog-content]').querySelectorAll('button')].find(b=>b.textContent==='Fly to Night District');assert(fly);fly.click();if(visible('[data-travel-skip]'))click('[data-travel-skip]');steps(12);if(visible('[data-skip-zone]'))click('[data-skip-zone]');steps(10);click('[data-land]');steps(20);assert(visible('.flight-panel'),'actual Night District landing panel');
 const disco=[...q('.flight-projects').querySelectorAll('article.flight-contact button')].find(b=>b.textContent==='Night District disco');assert(disco);disco.click();steps(4);assert(visible('.interior-hud'));assert(q('[data-interior-title]').textContent.includes('Night District disco'));assert(!visible('[data-room-interact]'),'cannot start dance at room entrance');
 const start=rendererStats.camera.position.clone(),joy=q('.flight-joystick'),rect=(left,top,width,height)=>({left,top,width,height,right:left+width,bottom:top+height});joy.getBoundingClientRect=()=>rect(15,270,100,100);const captured=new Map();joy.setPointerCapture=id=>captured.set(id,joy);joy.hasPointerCapture=id=>captured.get(id)===joy;joy.releasePointerCapture=id=>captured.delete(id);function touch(type,x,z){joy.dispatchEvent(new win.PointerEvent(type,{pointerType:'touch',pointerId:1,isPrimary:true,button:0,buttons:1,clientX:65+x*37,clientY:320+z*37,bubbles:true,cancelable:true}));}
 if(desktop)down('w');else touch('pointerdown',0,-.94);for(let i=0;i<26&&!visible('[data-room-interact]');i++)step(130);if(desktop)up('w');else touch('pointerup',0,0);steps(2);assert(rendererStats.camera.position.distanceTo(start)>3.5,'actual floor walk');assert(visible('[data-room-interact]'));assert(q('[data-room-context-label]').textContent.includes('Start step session'));
 // Real licensed room rigs, no DOM fake or protected tracks. The renderer
 // double exposes the scene solely for verifying actual asset mounting.
 for(let i=0;i<100;i++){const loaded=[];rendererStats.scene.traverse(o=>{if(o.name.startsWith('AIR-real-human-'))loaded.push(o)});if(loaded.length===3)break;await sleep(20);step(130);}const real=[];rendererStats.scene.traverse(o=>{if(o.name.startsWith('AIR-real-human-'))real.push(o)});assert.equal(real.length,3,'licensed disco dancers and DJ mounted');console.log('Actual floor entry',desktop?'desktop':'mobile',rendererStats.camera.position.toArray(),real.map(o=>o.name));
 if(desktop){down('e');up('e')}else click('[data-room-interact]');assert(visible('[data-dance-hud]'));assert(!visible('[data-dialog]'));assert(danceMode);const floor=rendererStats.camera.position.clone();const startBeat=now;step(DANCE_BEAT_MS*DANCE_COUNT_IN);for(let i=0;i<DANCE_STEPS;i++){const dir=danceDirection(i);if(desktop){const k=dir==='left'?'a':'d';down(k);up(k)}else click('[data-dance-'+dir+']');if(i===0){const score=q('[data-dance-score]').textContent;click('[data-dance-'+dir+']');assert.equal(q('[data-dance-score]').textContent,score,'duplicate step cannot farm points');}if(i===10){click('[data-room-mute]');assert(muted);}if(i===18){click('[data-room-mute]');assert(!muted);}if(i<DANCE_STEPS-1)step(DANCE_BEAT_MS);}step(221);assert(q('[data-dance-cue]').textContent.includes('Round complete'));assert.equal(JSON.parse(win.localStorage.getItem('gurzant-air-v2')).bestDance,3100);assert(!danceMode);assert(cues>5&&cues<34);assert(rendererStats.camera.position.distanceTo(floor)<.02,'dance input cannot move player');
 click('[data-dance-replay]');step(480);assert(danceMode&&visible('[data-dance-hud]'));click('[data-dance-back]');assert(!visible('[data-dance-hud]')&&!danceMode);assert.equal(JSON.parse(win.localStorage.getItem('gurzant-air-v2')).bestDance,3100);click('[data-room-reset]');steps(2);assert(rendererStats.camera.position.distanceTo(start)<.05);click('[data-room-exit]');steps(3);assert(visible('.flight-panel'));click('[data-takeoff]');steps(16);click('[data-menu]');click('[data-reset]');steps(5);click('.flight-quick [data-exit]');stop=null;assert(!q('.drone-interface'));console.log(JSON.stringify({actualDiscoUI:true,device:desktop?'desktop keyboard':'mobile touch/joystick',score:3100,licensed:real.length,cues,roundDuration:now-startBeat,resetExit:true,physicalDeviceFPS:'unmeasured; CPU renderer double'}));
}finally{stop?.();await server.close();win.happyDOM.cancelAsync();}
