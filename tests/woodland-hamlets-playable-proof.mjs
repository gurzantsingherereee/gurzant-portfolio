// Actual entry fallback and live world DOM/Three CPU scene at emulated iPhone
// landscape/portrait or desktop cadence (--desktop). Renderer is an instrumented
// CPU double; ideal RAF timestamps test scheduling, not GPU or device FPS.
import assert from 'node:assert/strict';
import {Window} from 'happy-dom';
import {createServer} from 'vite';
import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';
installGLTFTestTransport();
// Exact local licensed human GLBs only: SSR new-URL yields file://, unlike
// deployed browser HTTP. No synthetic humanoid or remote fetch substitution.
const priorFetch=globalThis.fetch,{readFile}=await import('node:fs/promises'),{fileURLToPath}=await import('node:url'),path=await import('node:path');
const licensed=new Set(['Female_Adult_05.glb','Male_Adult_08.glb','Wood_Male_01.glb','Medical_Male_03.glb','Medical_Female_02.glb','rocketbox-anims-female.glb','rocketbox-anims-male.glb','Delivery_Male_01.glb'].map(n=>path.resolve(process.cwd(),'assets/drone/humans',n)));
globalThis.fetch=async(input,init)=>{const raw=typeof input==='string'?input:input?.url||String(input);if(raw.startsWith('file:')){const p=fileURLToPath(raw);if(licensed.has(p)){const b=await readFile(p);return new Response(b,{status:200,headers:{'Content-Type':'model/gltf-binary','Content-Length':String(b.length)}})}}return priorFetch(input,init)};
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


 // Actual existing AIR entry, Places and normal UI controls. The initial
 // Place only gets to the same physical region, not to a separate world.
 globalThis.WebGL2RenderingContext=class{}; // Enable the actual lazy woodland resident only, after city launch.
 const A={x:-52307.69230769231,z:-390083.11538461543};
 const state=()=>{const txt=q('[data-air-debug]').textContent,m=txt.match(/XYZ ([-\d.]+) \/ ([-\d.]+) \/ ([-\d.]+)/);return {x:Number(m?.[1]),y:Number(m?.[2]),z:Number(m?.[3]),rideMode:q('.drone-interface').dataset.playerMode};};
 click('[data-menu]');click('[data-places]');click('[data-place=woodland-lakeside]');if(!q('[data-travel-skip]').hidden)click('[data-travel-skip]');for(let i=0;i<18;i++)step(130);const arrived=state();assert(Math.abs(arrived.x-(A.x+150))<1&&Math.abs(arrived.z-(A.z+45))<1,JSON.stringify(arrived));
 const root=rendererStats.scene.getObjectByName('Pinewatch and Willow Bay · physically linked woodland villages');assert(root?.children.length);assert(q('[data-air-debug]').textContent.match(/Woodland villages (?:3[0-9]|40) buildings/));console.log('Arrived Willow',arrived);
 const down=k=>q('.flight-canvas').dispatchEvent(new win.KeyboardEvent('keydown',{key:k,bubbles:true})),up=k=>q('.flight-canvas').dispatchEvent(new win.KeyboardEvent('keyup',{key:k,bubbles:true}));
 const heading=()=>Number(q('[data-regional-player]').getAttribute('transform').match(/rotate\(([-\d.]+)\)/)?.[1]),diff=(target,h)=>((target-h+540)%360)-180;
 const joy=q('.flight-joystick');joy.getBoundingClientRect=()=>({left:60,top:255,width:100,height:100,right:160,bottom:355});joy.setPointerCapture=()=>{};joy.hasPointerCapture=()=>false;joy.releasePointerCapture=()=>{};
 const pointer=(type,x,z)=>joy.dispatchEvent(new win.PointerEvent(type,{pointerId:1,pointerType:'touch',isPrimary:true,button:0,buttons:type==='pointerup'?0:1,clientX:110+x*37,clientY:305+z*37,bubbles:true,cancelable:true}));
 function walkTo(x,z,max=65){for(let tries=0;tries<max;tries++){const p=state(),dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz);if(d<.28)return;const a=heading()*Math.PI/180,f=(dx*Math.sin(a)-dz*Math.cos(a))/d,r=(dx*Math.cos(a)+dz*Math.sin(a))/d,m=Math.max(.18,Math.min(.62,d*.30));pointer('pointerdown',r*m,-f*m);for(let j=0;j<Math.min(9,Math.max(1,Math.floor(d/(2.8*m*.13))));j++)step(130);pointer('pointerup',0,0);for(let j=0;j<8;j++)step(130);}assert(Math.hypot(state().x-x,state().z-z)<.45,'walk target '+JSON.stringify({x,z,state:state()}));}
 click('[data-menu]');click('[data-ride]');click('[data-ride-id=walk]');for(let i=0;i<10;i++)step(130);assert.equal(state().rideMode,'walk');
 // Await validated real licensed rig if available in this CPU transport. The
 // actor never appears or collides before realMesh is mounted.
 for(let i=0;i<100;i++){step(130);const host=rendererStats.scene.getObjectByName('Lake café host · game fiction');if(host?.userData.character.realMesh?.parent)break;await sleep(30);}
 const host=rendererStats.scene.getObjectByName('Lake café host · game fiction');assert(host?.userData.character.realMesh?.parent,'actual license rig not mounted');console.log('Real host mounted',state(),q('.drone-interface').className,q('[data-dialog]').hidden,q('.flight-panel').hidden,q('.flight-hud').hidden,heading());
 host.updateWorldMatrix(true,false);let hx=host.getWorldPosition(host.position.clone()).x;down('s');for(let i=0;i<90&&state().x>hx+3.1;i++){step(130);host.updateWorldMatrix(true,false);hx=host.getWorldPosition(host.position.clone()).x;}up('s');for(let i=0;i<8;i++)step(130);host.updateWorldMatrix(true,false);hx=host.getWorldPosition(host.position.clone()).x;console.log('backward host approach',state(),hx,heading());assert(Math.abs(state().x-hx)<4.4);for(let i=0;i<5;i++)step(130);click('[data-menu]');click('[data-talk]');if(!q('[data-resident-dialogue=willow-host]')){const btn=[...q('[data-dialog-content]').querySelectorAll('button')].find(b=>b.textContent==='Talk to Café host');btn?.click();}assert(q('[data-resident-dialogue=willow-host]'),'actual host Talk panel');click('[data-resident-choice=city]');assert(q('[data-resident-dialogue=willow-host]').textContent.includes('Pinewatch Ranger Station'));console.log('Host Talk actual UI PASS');click('[data-dialog-close]');
 // Bypass host's physical collision via the open pedestrian margin; walk
 // into the café through its real ramp, porch and doorway without teleport.
 walkTo(state().x,A.z+47.0);walkTo(A.x+122,A.z+47.0);walkTo(A.x+122,A.z+34.5);const inside=state();assert(Math.abs(inside.x-(A.x+122))<1.0&&Math.abs(inside.z-(A.z+34.5))<1.0);console.log('Café interior actual game walk',inside);
 walkTo(A.x+122,A.z+45);assert(state().z>A.z+44);click('[data-menu]');click('[data-reset]');for(let i=0;i<8;i++)step(130);assert.equal(state().rideMode,'drone');click('.flight-quick [data-exit]');stop=null;assert(!q('.drone-interface'));console.log(JSON.stringify({status:'actual integrated woodland hamlet UI PASS',arrived,inside,hostTalk:true,reset:true,exit:true,renderer:'CPU double; original model decoded'}));
}finally{stop?.();await server.close();win.happyDOM.cancelAsync();}
