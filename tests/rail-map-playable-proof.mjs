// Actual entry fallback and live world DOM/Three CPU scene at emulated iPhone
// landscape/portrait or desktop cadence (--desktop). Renderer is an instrumented
// CPU double; ideal RAF timestamps test scheduling, not GPU or device FPS.
import {mkdirSync,writeFileSync} from "node:fs";
import assert from 'node:assert/strict';
import {Window} from 'happy-dom';
import {createServer} from 'vite';
import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';
import {DAM_APPROACH as site,damLocal} from '../assets/drone/planning/mountain-dam-geography.js';
import {MOUNTAIN_ROADS} from '../assets/drone/planning/mountain-geography.js';
import {organicSample} from '../assets/drone/planning/organic-roads.js';
import * as T from 'three';
installGLTFTestTransport();
const desktop=process.argv.includes('--desktop'),target=desktop?60:30;
const siteId=site.id;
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
 const {startDrone}=await server.ssrLoadModule('/assets/drone/world.js'),{buildScene}=await server.ssrLoadModule('/assets/drone/scene.js');
 const rendererStats={r:0,w:0,h:0,renders:0,maxNear:0,scene:null};let lastState=null;
 const renderer={setPixelRatio(v){rendererStats.r=v},setSize(w,h){rendererStats.w=w;rendererStats.h=h},shadowMap:{},render(scene,cam){rendererStats.renders++;rendererStats.scene=scene;rendererStats.cam=cam;rendererStats.maxNear=Math.max(rendererStats.maxNear,cam.near)},dispose(){},forceContextLoss(){}};
 const audio={radio(){},mute(){},volume(){},visible(){},motor(){},ambient(){},effect(){},close(){}};
 let done=false,initError;const launched=startDrone({entry:q('#entry'),onExit:()=>{},runtime:{forceLow:true,skipStartHub:true,createRenderer:()=>renderer,createAudio:()=>audio}}).then(v=>{stop=v;done=true},e=>{initError=e;done=true});
 const deadline=Date.now()+240000;while(!done&&Date.now()<deadline){await sleep(10);if(q('[data-skip-launch]')&&!q('[data-skip-launch]').disabled)q('[data-skip-launch]').click();step()}assert(done,'startup timeout');
 await launched;if(initError)throw initError;assert.equal(typeof stop,'function');
 const overlay=q('.drone-interface');assert(overlay);assert.equal(overlay.style.getPropertyValue('--flight-vp-width'),'812px');assert.equal(overlay.style.getPropertyValue('--flight-vp-left'),'47px');assert.equal(doc.body.style.position,'fixed');assert.equal(rendererStats.w,812);assert.equal(rendererStats.h,375);if(desktop){assert(rendererStats.r<=1);assert(812*375*rendererStats.r**2<=750001)}else{assert(rendererStats.r<.88);assert(812*375*rendererStats.r**2<=250001)}assert.equal(renderer.shadowMap.enabled,false);
 for(let i=0;i<22;i++)step();if(q('[data-skip-sweep]')&&!q('.sweep-label').hidden)q('[data-skip-sweep]').click();if(q('[data-skip-zone]')&&!q('.zone-cinematic').hidden)q('[data-skip-zone]').click();



 // Run the actual map controls, not a fabricated map fixture.
 const map=q('.flight-map'),svg=q('[data-continent-map]'),selector=q('[data-map-zoom]');assert(map&&svg&&selector);
 const out=process.env.MAP_PROOF_DIR||'../map-qa-evidence';mkdirSync(out,{recursive:true});
 const snap=(name,node)=>writeFileSync(out+'/'+name+'.svg',node.outerHTML.replace('<svg ','<svg xmlns="http://www.w3.org/2000/svg" '));
 const capture=mode=>{selector.value=mode;selector.dispatchEvent(new win.Event('change',{bubbles:true}));for(let i=0;i<10;i++)step(130);};
 const worldRail=svg.querySelector('[data-overview-physical-rails]'),network=svg.querySelector('[data-network-physical-rails]'),local=svg.querySelector('[data-local-physical-rails]');
 function counts(layer){return{paths:layer.querySelectorAll('[data-physical-rail-run]').length,stations:layer.querySelectorAll('[data-map-rail-station]').length,ids:Array.from(layer.querySelectorAll('[data-map-rail-station]')).map(n=>n.getAttribute('data-map-rail-station'))}}
 console.log('Integrated rail maps',JSON.stringify({world:counts(worldRail),network:counts(network),local:counts(local)}));assert.deepEqual(counts(network),counts(worldRail));assert.deepEqual(counts(local),counts(worldRail));assert(counts(worldRail).paths>3);assert(counts(worldRail).stations>8);assert(counts(worldRail).ids.includes('rail-north-quarter'));
 if(!overlay.classList.contains('flight-menu-open'))click('[data-menu]');capture('continent');console.log('menu/map',overlay.classList.toString(),selector.value,svg.dataset.mapScale,svg.style.display,svg.getAttribute('style'),'phase',overlay.dataset.playerPhase,'raf',callbacks.size,'debug',q('[data-air-debug]').textContent,'map count',doc.querySelectorAll('[data-continent-map]').length,'legend',q('[data-map-legend]').textContent,'same',svg===q('[data-continent-map]'));assert.equal(svg.dataset.mapScale,'continent');snap('whole-country',svg);assert.equal(svg.style.display,'block');
 capture('rail');assert.equal(svg.dataset.mapScale,'rail');assert.equal(svg.querySelector('[data-regional-player]').getAttribute('data-map-outside'),'false');snap('built-rail-network',svg);
 capture('auto');assert.equal(svg.style.display,'none');const city=map.querySelector('svg:not([data-continent-map])');assert(city);assert.notEqual(city.style.display,'none');assert(city.querySelector('[data-map-city-rail]'));assert(map.querySelector('.flight-map-pad').style.display!=='none');snap('capital',city);
 if(overlay.classList.contains('flight-menu-open'))click('[data-menu]');for(let i=0;i<5;i++)step();assert.equal(svg.style.display,'none');
 click('.flight-quick [data-exit]');stop=null;assert(!q('.drone-interface'));
 console.log('Actual capital public menu map controls, shared roads/rail paths and station IDs PASS (CPU renderer double).');
}finally{stop?.();await server.close();win.happyDOM.cancelAsync();}
