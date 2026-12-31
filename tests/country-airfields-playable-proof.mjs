// Actual Cedar to East Country railhead proof at emulated iPhone
// landscape/portrait or desktop cadence (--desktop). Renderer is an instrumented
// CPU double; ideal RAF timestamps test scheduling, not GPU or device FPS.
import assert from 'node:assert/strict';
import * as T from 'three';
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
 for(let i=0;i<5000&&!done;i++){await sleep(20);if(q('[data-skip-launch]')&&!q('[data-skip-launch]').disabled)q('[data-skip-launch]').click();step()}
 await launched;if(initError)throw initError;assert.equal(typeof stop,'function');
 const overlay=q('.drone-interface');assert(overlay);assert.equal(overlay.style.getPropertyValue('--flight-vp-width'),'812px');assert.equal(overlay.style.getPropertyValue('--flight-vp-left'),'47px');assert.equal(doc.body.style.position,'fixed');assert.equal(rendererStats.w,812);assert.equal(rendererStats.h,375);if(desktop){assert(rendererStats.r<=1);assert(812*375*rendererStats.r**2<=750001)}else{assert(rendererStats.r<.88);assert(812*375*rendererStats.r**2<=250001)}assert.equal(renderer.shadowMap.enabled,false);
 for(let i=0;i<22;i++)step();if(q('[data-skip-sweep]')&&!q('.sweep-label').hidden)q('[data-skip-sweep]').click();if(q('[data-skip-zone]')&&!q('.zone-cinematic').hidden)q('[data-skip-zone]').click();


 const root=rendererStats.scene.getObjectByName('AIR surveyed country airports');assert(root);
 const sites=root.userData.airfieldSummary;console.log('Actual complete railway reserve and terrain accepted airports',JSON.stringify(sites.map(s=>({id:s.id,x:s.x,z:s.z,stats:s.stats,dest:s.destination}))));
 assert.equal(sites.length,3,'all three actual sites must pass final rail/road/terrain reservation');
 assert.deepEqual(sites.map(s=>s.stats.runway),[2000,1000,1200]);
 const state=()=>{const txt=q('[data-air-debug]').textContent,m=txt.match(/XYZ ([-\d.]+) \/ ([-\d.]+) \/ ([-\d.]+)/);return {x:Number(m?.[1]),y:Number(m?.[2]),z:Number(m?.[3]),rideMode:overlay.dataset.playerMode};};
 const held=new Set(),down=k=>q('.flight-canvas').dispatchEvent(new win.KeyboardEvent('keydown',{key:k,bubbles:true})),up=k=>q('.flight-canvas').dispatchEvent(new win.KeyboardEvent('keyup',{key:k,bubbles:true})),set=(k,v)=>{if(v&&!held.has(k)){down(k);held.add(k)}else if(!v&&held.has(k)){up(k);held.delete(k)}};
 const car=()=>rendererStats.scene.getObjectByName('player-car');
 function openSite(s){if(overlay.classList.contains('flight-menu-open'))click('[data-menu]');click('[data-menu]');click('[data-places]');const b=q('[data-place='+s.id+']');assert(b,'actual physical destination');assert(b.textContent.includes('physical runway'));b.click();if(!q('[data-travel-skip]').hidden)click('[data-travel-skip]');for(let i=0;i<20;i++)step();assert.equal(overlay.dataset.playerPhase,'flying');const actual=state();assert(Math.hypot(actual.x-s.destination.x,actual.z-s.destination.z)<1.2,JSON.stringify(actual));assert(q('[data-map-site='+s.id+']')?.getAttribute('data-planned')==='false');return actual;}
 const ray=new T.Raycaster(),downV=new T.Vector3(0,-1,0);
 function rayProof(s,mount){rendererStats.scene.updateMatrixWorld(true);const surface=mount.children.find(n=>n.name==='Airport physical paved surface');assert(surface);let samples=0,maxDiff=0;
  function check(a,b,width,L=Math.hypot(b.x-a.x,b.z-a.z)){const dx=(b.x-a.x)/L,dz=(b.z-a.z)/L,n=Math.ceil(L/11);for(let i=0;i<=n;i++)for(const offset of [-width*.4,0,width*.4]){const t=(.1+(L-.2)*i/n)/L,x=a.x+(b.x-a.x)*t+dz*offset,z=a.z+(b.z-a.z)*t-dx*offset;ray.set(new T.Vector3(x,500,z),downV);const hit=ray.intersectObject(surface,false)[0];assert(hit,'missing pavement '+JSON.stringify({id:s.id,x,z}));const y=a.y+(b.y-a.y)*t;if(width>25)maxDiff=Math.max(maxDiff,Math.abs(hit.point.y-y));assert(hit.point.y>0);for(const o of s.solid)assert(!(x>o.minX&&x<o.maxX&&z>o.minZ&&z<o.maxZ),'pavement overlap with building '+o.id);samples++;}}
  // Mathematical corners are exactly on triangle boundaries; Float32
  // roundoff can place a query micrometres outside. Interior rays exercise
  // all width/length; separately confirm all four endpoint corners exist
  // as actual surface vertices, with submillimetre tolerance.
  const [a,b]=s.runway,L=Math.hypot(b.x-a.x,b.z-a.z),dx=(b.x-a.x)/L,dz=(b.z-a.z)/L,verts=surface.geometry.attributes.position,wp=new T.Vector3();for(const p of [a,b])for(const sign of [-1,1]){const x=p.x+dz*sign*s.stats.width/2,z=p.z-dx*sign*s.stats.width/2;let best=Infinity;for(let k=0;k<verts.count;k++){wp.fromBufferAttribute(verts,k).applyMatrix4(surface.matrixWorld);best=Math.min(best,Math.hypot(wp.x-x,wp.z-z,wp.y-p.y));}assert(best<.0002,'actual runway corner absent '+best);}
  check(...s.runway,s.stats.width);check(...s.roadPaths[0],8);assert(maxDiff<.004,'runway ray grade mismatch '+maxDiff);return {samples,maxDiff};
 }
 const res=[];
 for(const s of sites){const arrived=openSite(s),mount=root.children.find(n=>n.name==='Physical airport '+s.id);assert(mount,'same scene streamed actual airport');assert.equal(root.children.length,1,'only nearby airport mounted');
  const rays=rayProof(s,mount);console.log('Actual airport arrival and pavement rays',s.id,arrived,rays);
  click('[data-menu]');click('[data-ride]');click('[data-ride-id=car]');for(let i=0;i<12;i++)step();assert.equal(state().rideMode,'car');assert(car(),'actual car mesh');
  const start=car().position.clone(),toward=s.roadPaths[0].slice().reverse(),tie=s.stats.roadTie;
  // Real car controller, no injected state; follow the full surveyed access
  // centreline, then the retained highway seam. CPU cadence is simulated.
  const from=toward[0],to=toward[1],L=Math.hypot(to.x-from.x,to.z-from.z),n=Math.ceil(L/12),targets=[];for(let i=1;i<=n;i++)targets.push({x:from.x+(to.x-from.x)*i/n,z:from.z+(to.z-from.z)*i/n});targets.push({x:tie.x,z:tie.z});
  let moved=0,reachedCount=0,maxCross=0;
  for(const t of targets){let reached=false;for(let i=0;i<150;i++){const c=car(),old=c.position.clone(),dx=t.x-old.x,dz=t.z-old.z,d=Math.hypot(dx,dz);if(d<1.3){reached=true;break;}const aim=Math.atan2(-dx,-dz),yaw=c.userData.controlYaw??c.rotation.y,angle=Math.atan2(Math.sin(aim-yaw),Math.cos(aim-yaw));set('a',angle>.11);set('d',angle<-.11);set('w',Math.abs(angle)<.42);step(d>3&&Math.abs(angle)<.15?130:65);moved+=Math.hypot(car().position.x-old.x,car().position.z-old.z);const next=car().position;assert(Number.isFinite(next.y)&&next.y>0,'invalid ground height');}
   for(const k of ['a','d','w'])set(k,false);step(65);assert(reached,'blocked airport access '+JSON.stringify({id:s.id,target:t,pose:car().position,yaw:car().rotation.y}));reachedCount++;
  }
  const end=car().position.clone();assert(Math.hypot(end.x-tie.x,end.z-tie.z)<2.3);
  res.push({id:s.id,rays,moved,reachedCount,start,end});console.log('Actual car left airport on original highway',JSON.stringify(res.at(-1)));
  click('[data-menu]');click('[data-reset]');for(let i=0;i<12;i++)step();assert.equal(state().rideMode,'drone');
 }
 click('.flight-quick [data-exit]');stop=null;assert(!q('.drone-interface'));console.log(JSON.stringify({status:'actual three airport public transport and surface proof PASS',desktop,res,rendererFrames:rendererStats.renders,resetExit:true,test:'CPU renderer only, no physical FPS'}));
}finally{stop?.();await server.close();win.happyDOM.cancelAsync();}
