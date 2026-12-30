// Actual entry fallback and live world DOM/Three CPU scene at emulated iPhone
// landscape/portrait or desktop cadence (--desktop). Renderer is an instrumented
// CPU double; ideal RAF timestamps test scheduling, not GPU or device FPS.
import assert from 'node:assert/strict';
import {Window} from 'happy-dom';
import fs from 'node:fs/promises';import path from 'node:path';import {fileURLToPath} from 'node:url';
import {createServer} from 'vite';
import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';
import {DESERT_SITE} from '../assets/drone/continent-zoning.js';
installGLTFTestTransport();
// Vite SSR glob asset imports can resolve to exact file URLs. Serve only
// explicitly checked-in licensed Rocketbox GLBs in this harness, as the
// production browser receives their hashed Vite URLs. No fake meshes.
const fetchAsset=globalThis.fetch,assetRoot=path.resolve(process.cwd(),'assets/drone/humans');
globalThis.fetch=async(input,opts)=>{const raw=typeof input==='string'?input:input.url||String(input),u=new URL(raw,'https://air.test');let f=u.protocol==='file:'?fileURLToPath(u):u.hostname==='air.test'&&u.pathname.startsWith('/@fs/')?decodeURIComponent(u.pathname.slice(4)):null;if(f&&path.dirname(path.resolve(f))===assetRoot&&f.endsWith('.glb')){const bytes=await fs.readFile(f);return new Response(bytes,{status:200,headers:{'Content-Type':'model/gltf-binary','Content-Length':String(bytes.length)}});}if(raw.includes('Male_Adult')||raw.includes('Female_Adult')||raw.includes('rocketbox-anims'))console.log('harness licensed asset request',u.protocol,u.pathname);return fetchAsset(input,opts);};
const desktop=process.argv.includes('--desktop'),target=desktop?60:30;
const site=DESERT_SITE;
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
 const renderer={setPixelRatio(v){rendererStats.r=v},setSize(w,h){rendererStats.w=w;rendererStats.h=h},shadowMap:{},render(scene,cam){rendererStats.renders++;rendererStats.scene=scene;rendererStats.maxNear=Math.max(rendererStats.maxNear,cam.near)},dispose(){},forceContextLoss(){}};
 const audio={radio(){},mute(){},volume(){},visible(){},motor(){},ambient(){},effect(){},close(){}};
 let done=false,initError;const launched=startDrone({entry:q('#entry'),onExit:()=>{},runtime:{forceLow:true,skipStartHub:true,createRenderer:()=>renderer,createAudio:()=>audio}}).then(v=>{stop=v;done=true},e=>{initError=e;done=true});
 for(let i=0;i<80&&!done;i++){await sleep(0);if(q('[data-skip-launch]')&&!q('[data-skip-launch]').disabled)q('[data-skip-launch]').click();step()}
 await launched;if(initError)throw initError;assert.equal(typeof stop,'function');
 const overlay=q('.drone-interface');assert(overlay);assert.equal(overlay.style.getPropertyValue('--flight-vp-width'),'812px');assert.equal(overlay.style.getPropertyValue('--flight-vp-left'),'47px');assert.equal(doc.body.style.position,'fixed');assert.equal(rendererStats.w,812);assert.equal(rendererStats.h,375);if(desktop){assert(rendererStats.r<=1);assert(812*375*rendererStats.r**2<=750001)}else{assert(rendererStats.r<.88);assert(812*375*rendererStats.r**2<=250001)}assert.equal(renderer.shadowMap.enabled,false);
 for(let i=0;i<22;i++)step();if(q('[data-skip-sweep]')&&!q('.sweep-label').hidden)q('[data-skip-sweep]').click();if(q('[data-skip-zone]')&&!q('.zone-cinematic').hidden)q('[data-skip-zone]').click();


 // Actual integrated game, public existing Places initial arrival only.
 const state=()=>{const txt=q('[data-air-debug]').textContent,m=txt.match(/XYZ ([-\d.]+) \/ ([-\d.]+) \/ ([-\d.]+)/);return {x:Number(m?.[1]),y:Number(m?.[2]),z:Number(m?.[3]),rideMode:q('.drone-interface').dataset.playerMode};};
 const down=k=>q('.flight-canvas').dispatchEvent(new win.KeyboardEvent('keydown',{key:k,bubbles:true})),up=k=>q('.flight-canvas').dispatchEvent(new win.KeyboardEvent('keyup',{key:k,bubbles:true}));
 const heading=()=>Number(q('[data-regional-player]').getAttribute('transform').match(/rotate\(([-\d.]+)\)/)?.[1]);
 const diff=(a,b)=>((a-b+540)%360)-180;
 function face(target){let h=heading();for(let i=0;i<160&&Math.abs(diff(target,h))>4.5;i++){const key=diff(target,h)>0?'d':'a';down(key);step(17);up(key);step(17);const n=heading();if(Math.abs(diff(target,n))>Math.abs(diff(target,h))+.1){const alt=key==='d'?'a':'d';down(alt);step(34);up(alt);step(17);}h=heading();}assert(Math.abs(diff(target,h))<5,'map heading '+target+':'+h);}
 click('[data-menu]');click('[data-places]');click('[data-place='+site.id+']');if(!q('[data-travel-skip]').hidden)click('[data-travel-skip]');for(let i=0;i<15;i++)step(130);
 assert.equal(q('.drone-interface').dataset.playerPhase,'flying');console.log('Actual Sandstone Places arrival',state());assert(Math.hypot(state().x-site.x,state().z-site.z)<1);
 assert(rendererStats.scene.getObjectByName('Sandstone actual expanded courtyard street and public market'));
 // Fly down the existing central approach to the actual new highway junction.
 face(0);down('w');for(let i=0;i<220&&state().z>19970.5;i++)step(65);up('w');for(let i=0;i<12;i++)step(65);for(let j=0;j<10&&Math.abs(state().z-19960)>1.8;j++){const key=state().z>19960?'w':'s';down(key);for(let i=0;i<4;i++)step(65);up(key);for(let i=0;i<15;i++)step(65);}const junction=state();console.log('Actual original highway junction',junction);assert(Math.abs(junction.z-19960)<4&&Math.abs(junction.x-20000)<3);
 face(-90);click('[data-menu]');click('[data-ride]');click('[data-ride-id=car]');for(let i=0;i<15;i++)step(130);assert.equal(state().rideMode,'car');const carStart=state();
 // Real keys only. Follow the actual connected local junction and west market
 // lane with reduced speed near turning points. No direct state writes.
 function carFace(target){let h=heading();for(let i=0;i<160&&Math.abs(diff(target,h))>3;i++){const key=diff(target,h)>0?'d':'a';down(key);step(130);up(key);h=heading();}assert(Math.abs(diff(target,h))<6,'stationary actual keyboard car heading '+target+':'+h);}
 function carTo(x,z,radius=3.0){for(let pass=0;pass<18;pass++){let p=state(),d=Math.hypot(x-p.x,z-p.z);if(d<radius)return;const target=Math.atan2(x-p.x,-(z-p.z))*180/Math.PI;carFace(target);if(d>11){down('w');for(let i=0;i<160;i++){step(130);p=state();const remain=Math.hypot(x-p.x,z-p.z);if(remain<8||remain>d+2)break;}}else{down('w');for(let i=0;i<Math.max(3,Math.min(10,Math.floor(d*1.0)));i++)step(130);}up('w');for(let i=0;i<12;i++)step(130);p=state();d=Math.hypot(x-p.x,z-p.z);console.log('car progress',x,z,p,Math.round(d),heading());if(d<radius+0.2)return;}
  assert(false,'actual car route target missed '+JSON.stringify({x,z,p:state()}));}
 carTo(19958,19960);carTo(19958,19975);carTo(19919,19975);const driven=state();console.log('Actual car in artisan district',carStart,driven);assert(driven.x<19929&&driven.x-carStart.x<-65&&Math.abs(driven.z-19975)<5.5);assert(q('[data-zone]').textContent.includes('Sandstone Artisan Lanes'));
 // A parked ride remains a genuine obstacle: walk along the adjacent
 // side of the vehicle to the clear lane centre, then down the lane.
 let talkResult='not requested';if(process.argv.includes('--talk')){try{
 click('[data-menu]');click('[data-ride]');click('[data-ride-id=walk]');for(let i=0;i<12;i++)step(130);assert.equal(state().rideMode,'walk');const walkStart=state();console.log('Walk side spawn',walkStart);
 function walkTo(x,z,r=2.4){for(let pass=0;pass<8;pass++){let p=state(),d=Math.hypot(x-p.x,z-p.z);if(d<r)return true;face(Math.atan2(x-p.x,-(z-p.z))*180/Math.PI);down('w');for(let i=0;i<Math.max(2,Math.min(25,Math.floor((d-1.0)/.36)));i++)step(130);up('w');for(let i=0;i<7;i++)step(130);p=state();const after=Math.hypot(x-p.x,z-p.z);if(after<r)return true;if(after>d-.25&&pass>1)return false;}return false;}
 assert(walkTo(19917.5,walkStart.z,1.7),'parked ride side approach blocked '+JSON.stringify(state()));assert(walkTo(19917.5,19994,2.8),'actual neighborhood lane walk blocked '+JSON.stringify(state()));console.log('Actual neighborhood walker',walkStart,state());
 const people=rendererStats.scene.getObjectByName('AIR local regional Rocketbox residents');assert(people);for(let i=0;i<80;i++){await sleep(20);step(130);if(people.children.some(o=>o.userData.character?.realMesh))break;}
 let resident=people.children.find(o=>o.userData.character?.realMesh);assert(resident,'no real neighborhood licensed resident loaded');rendererStats.scene.updateMatrixWorld(true);const p=state();resident=people.children.filter(o=>o.userData.character?.realMesh).sort((a,b)=>{const A=a.getWorldPosition(a.position.clone()),B=b.getWorldPosition(b.position.clone());return Math.hypot(A.x-p.x,A.z-p.z)-Math.hypot(B.x-p.x,B.z-p.z)})[0]||resident;
 let w=resident.getWorldPosition(resident.position.clone());console.log('Actual resident location',w.x,w.z,state());if(Math.hypot(w.x-p.x,w.z-p.z)>4.0){const gap=[19993.5,20006.5,20017.5].sort((a,b)=>Math.abs(a-w.z)-Math.abs(b-w.z))[0];assert(walkTo(19917.5,gap,2.1),'lane to gap blocked');walkTo(w.x,gap,2.6);rendererStats.scene.updateMatrixWorld(true);w=resident.getWorldPosition(resident.position.clone());walkTo(w.x,w.z,3.2);}
 click('[data-menu]');click('[data-talk]');assert(!q('[data-dialog]').hidden);const dialog=q('[data-dialog-title]').textContent;console.log('Actual neighborhood Talk',dialog);assert(/Stone artisan|Courtyard host/i.test(dialog),dialog);click('[data-dialog-close]');talkResult='passed';
 }catch(e){talkResult='failed: '+e.message;console.log('Optional actual neighborhood Walk/Talk',talkResult,state());if(!q('[data-dialog]').hidden)click('[data-dialog-close]');}}
 click('[data-menu]');click('[data-reset]');for(let i=0;i<8;i++)step(130);assert.equal(state().rideMode,'drone');click('.flight-quick [data-exit]');stop=null;assert(!q('.drone-interface'));console.log('Sandstone new Artisan Lane UI: highway car entry, Reset and Exit PASS; Walk/Talk '+talkResult+'; CPU renderer double only.');if(talkResult.startsWith('failed'))throw Error(talkResult);
}finally{stop?.();await server.close();win.happyDOM.cancelAsync();}
