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
 assert(q('#drone-entry-status').textContent.includes('WebGL 2 is unavailable'));assert(!q('.drone-interface'));assert(!q('[data-drone-entry]').disabled);
 const {startDrone}=await server.ssrLoadModule('/assets/drone/world.js'),{buildScene}=await server.ssrLoadModule('/assets/drone/scene.js');
 const rendererStats={r:0,w:0,h:0,renders:0,maxNear:0,scene:null};let lastState=null;
 const renderer={setPixelRatio(v){rendererStats.r=v},setSize(w,h){rendererStats.w=w;rendererStats.h=h},shadowMap:{},render(scene,cam){rendererStats.renders++;rendererStats.scene=scene;rendererStats.maxNear=Math.max(rendererStats.maxNear,cam.near)},dispose(){},forceContextLoss(){}};
 const audio={radio(){},mute(){},volume(){},visible(){},motor(){},ambient(){},effect(){},close(){}};
 let done=false,initError;const launched=startDrone({entry:q('#entry'),onExit:()=>{},runtime:{forceLow:true,skipStartHub:true,createRenderer:()=>renderer,createAudio:()=>audio}}).then(v=>{stop=v;done=true},e=>{initError=e;done=true});
 for(let i=0;i<80&&!done;i++){await sleep(0);if(q('[data-skip-launch]')&&!q('[data-skip-launch]').disabled)q('[data-skip-launch]').click();step()}
 await launched;if(initError)throw initError;assert.equal(typeof stop,'function');
 const overlay=q('.drone-interface');assert(overlay);assert.equal(overlay.style.getPropertyValue('--flight-vp-width'),'812px');assert.equal(overlay.style.getPropertyValue('--flight-vp-left'),'47px');assert.equal(doc.body.style.position,'fixed');assert.equal(rendererStats.w,812);assert.equal(rendererStats.h,375);if(desktop){assert(rendererStats.r<=1);assert(812*375*rendererStats.r**2<=750001)}else{assert(rendererStats.r<.88);assert(812*375*rendererStats.r**2<=250001)}assert.equal(renderer.shadowMap.enabled,false);
 for(let i=0;i<22;i++)step();if(q('[data-skip-sweep]')&&!q('.sweep-label').hidden)q('[data-skip-sweep]').click();if(q('[data-skip-zone]')&&!q('.zone-cinematic').hidden)q('[data-skip-zone]').click();


 // Optional existing same-world Places flight sets the initial test position.
 // Thereafter actual keyboard/car/walk controls use the real local road and
 // public market pathway; no other travel transition or private state mutation.
 const state=()=>{const txt=q('[data-air-debug]').textContent,m=txt.match(/XYZ ([-\d.]+) \/ ([-\d.]+) \/ ([-\d.]+)/);return {x:Number(m?.[1]),y:Number(m?.[2]),z:Number(m?.[3]),rideMode:q('.drone-interface').dataset.playerMode};};
 click('[data-menu]');click('[data-places]');click('[data-place=west-ridge-market]');if(!q('[data-travel-skip]').hidden)click('[data-travel-skip]');for(let i=0;i<20;i++)step(130);if(q('[data-skip-zone]')&&!q('.zone-cinematic').hidden)q('[data-skip-zone]').click();for(let i=0;i<8;i++)step(130);const arrived=state();assert(Math.abs(arrived.x+18578)<2&&Math.abs(arrived.z+8020)<2,JSON.stringify(arrived));
 const down=k=>q('.flight-canvas').dispatchEvent(new win.KeyboardEvent('keydown',{key:k,bubbles:true})),up=k=>q('.flight-canvas').dispatchEvent(new win.KeyboardEvent('keyup',{key:k,bubbles:true}));
 const heading=()=>Number(q('[data-regional-player]').getAttribute('transform').match(/rotate\(([-\d.]+)\)/)?.[1]),diff=(target,h)=>((target-h+540)%360)-180;
 function turn(target){let h=heading();for(let i=0;i<250&&Math.abs(diff(target,h))>10.2;i++){const key=diff(target,h)>0?'d':'a';down(key);step(130);up(key);step(130);h=heading();}assert(Math.abs(diff(target,h))<10.3,'heading '+h+' target '+target+' HUD '+q('[data-air-debug]').textContent+' modal '+q('[data-dialog]').hidden+' zone '+q('.zone-cinematic').hidden+' class '+overlay.className+' mode '+overlay.dataset.playerMode);}
 const village=rendererStats.scene.getObjectByName('West Ridge actual roadside market');assert(village&&village.children.length>0);for(let i=0;i<100&&!q('[data-air-debug]').textContent.includes('West Ridge 29');i++){await sleep(30);step(130);}assert(q('[data-air-debug]').textContent.includes('West Ridge 29'));
 turn(90);click('[data-menu]');click('[data-ride]');click('[data-ride-id=car]');for(let i=0;i<10;i++)step(130);assert.equal(state().rideMode,'car');const before=state();down('w');for(let i=0;i<60&&state().x<-18555;i++)step(130);up('w');for(let i=0;i<22;i++)step(130);const driven=state();assert(driven.x>before.x+15&&driven.x<-18520&&Math.abs(driven.z+8020)<3.6,JSON.stringify({before,driven}));
 click('[data-menu]');click('[data-walk]');for(let i=0;i<10;i++)step(130);assert.equal(state().rideMode,'walk');const walkStart=state();
 // Move east/west along the road or verge to the real market entrance, then
 // south along its surveyed public footway. Actual UI heading and state only.
 for(let tries=0;tries<20;tries++){const p=state(),dx=-18578-p.x;if(Math.abs(dx)<1.2)break;turn(dx>0?90:270);down('w');for(let j=0;j<Math.min(16,Math.max(1,Math.round(Math.abs(dx)/.36)));j++)step(130);up('w');for(let j=0;j<7;j++)step(130);}
 turn(180);down('w');for(let i=0;i<115&&state().z<-8013;i++)step(130);up('w');for(let i=0;i<8;i++)step(130);const market=state();assert(Math.hypot(market.x+18578,market.z+8012)<4.2,JSON.stringify({walkStart,market}));
 assert(!q('[data-interact]').hidden);assert(/market/i.test(q('[data-context-label]').textContent));down('e');step(130);up('e');for(let i=0;i<4;i++)step(130);assert(!q('[data-dialog]').hidden&&/West Ridge roadside market/.test(q('[data-dialog]').textContent));down('Escape');step(130);up('Escape');
 click('[data-menu]');click('[data-reset]');for(let i=0;i<8;i++)step(130);assert.equal(state().rideMode,'drone');click('.flight-quick [data-exit]');stop=null;assert(!q('.drone-interface'));
 console.log(JSON.stringify({status:'actual public West Ridge market entry / road / market interaction PASS',test:'CPU renderer double only, no physical hardware FPS claim',arrived,before,driven,walkStart,market,reset:true,exit:true}));
}finally{stop?.();await server.close();win.happyDOM.cancelAsync();}
