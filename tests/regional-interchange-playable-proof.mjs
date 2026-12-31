// Actual mountain-to-capital rail interchange proof at emulated iPhone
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


 // Actual integrated world UI: no injected state. Follow input-controlled
 // walker mesh position along the surveyed physical regional ramp.
 const state=()=>{const txt=q('[data-air-debug]').textContent,m=txt.match(/XYZ ([-\d.]+) \/ ([-\d.]+) \/ ([-\d.]+)/);return {x:Number(m?.[1]),y:Number(m?.[2]),z:Number(m?.[3]),rideMode:q('.drone-interface').dataset.playerMode};};
 click('[data-menu]');click('[data-metro]');assert(!q('[aria-label="Metro destination station"]'));click('[data-dialog-close]');
 click('[data-places]');assert(q('[data-place=rail-mountain-interchange]'),'physical new transfer destination exists');click('[data-place=rail-mountain-interchange]');
 if(!q('[data-travel-skip]').hidden)click('[data-travel-skip]');for(let i=0;i<15;i++)step(130);
 assert.equal(overlay.dataset.playerPhase,'flying');
 const access=state();console.log('Actual interchange Places arrival over old Mountain platform mouth',access);assert(Math.hypot(access.x+153.254702,access.z+1183.35)<1.1);
 const rail=rendererStats.scene.getObjectByName('AIR Mountain Overlook – North Quarter physical interchange railway');assert(rail,'actual assembled fourth rail service');
 const slab=rail.children.find(o=>o.name==='Actual two-track elevated bed');assert(slab);
 const MIN=slab.position.x-slab.scale.x/2,MAX=slab.position.x+slab.scale.x/2,Z=slab.position.z,Y=slab.position.y+.32+.91;
 click('[data-menu]');click('[data-ride]');click('[data-ride-id=walk]');for(let i=0;i<15;i++)step(130);assert.equal(state().rideMode,'walk');
 const avatar=()=>rendererStats.scene.getObjectByName('player-walk');assert(avatar());
 const down=k=>q('.flight-canvas').dispatchEvent(new win.KeyboardEvent('keydown',{key:k,bubbles:true})),up=k=>q('.flight-canvas').dispatchEvent(new win.KeyboardEvent('keyup',{key:k,bubbles:true}));
 const held=new Set(),set=(k,v)=>{if(v&&!held.has(k)){down(k);held.add(k)}else if(!v&&held.has(k)){up(k);held.delete(k)}};
 function walkControls(controls,label){
  const pts=[];for(let k=1;k<controls.length;k++){const a=controls[k-1],b=controls[k],n=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/2.4);for(let i=1;i<=n;i++)pts.push({x:a.x+(b.x-a.x)*i/n,z:a.z+(b.z-a.z)*i/n})}
  let distance=0,reachedCount=0;
  for(const target of pts){let reached=false;for(let n=0;n<150;n++){
   const model=avatar(),pos=model.position,dx=target.x-pos.x,dz=target.z-pos.z;if(Math.hypot(dx,dz)<.32){reached=true;break}
   const controlYaw=model.userData.controlYaw;assert(Number.isFinite(controlYaw),'actual player input heading');const aim=Math.atan2(-dx,-dz),angle=Math.atan2(Math.sin(aim-controlYaw),Math.cos(aim-controlYaw)),old=pos.clone();
   set('a',angle>.13);set('d',angle<-.13);set('w',Math.abs(angle)<.28);step(Math.abs(angle)<.12&&Math.hypot(dx,dz)>1.3?130:65);distance+=Math.hypot(avatar().position.x-old.x,avatar().position.z-old.z);
  }for(const k of ['a','d','w'])set(k,false);step(65);assert(reached,label+' blocked '+JSON.stringify({target,pose:avatar().position}));reachedCount++}
  console.log(label,JSON.stringify({position:avatar().position,waypoints:reachedCount,distance}));
 }

 // Fillets coincide with actual transfer surface centreline, not shortcuts
 // through raised guardrails. Controls derived from real assembled bed.
 function rounded(controls){const out=[controls[0]];for(let i=1;i<controls.length-1;i++){
  const a=controls[i-1],c=controls[i],b=controls[i+1],da=Math.hypot(a.x-c.x,a.z-c.z),db=Math.hypot(b.x-c.x,b.z-c.z),r=Math.min(4,da*.38,db*.38),p={x:c.x+(a.x-c.x)*r/da,z:c.z+(a.z-c.z)*r/da},q={x:c.x+(b.x-c.x)*r/db,z:c.z+(b.z-c.z)*r/db};
  for(let k=0;k<=8;k++){const t=k/8,u=1-t;out.push({x:u*u*p.x+2*u*t*c.x+t*t*q.x,z:u*u*p.z+2*u*t*c.z+t*t*q.z})}
 }out.push(controls.at(-1));return out}
 const mouth={x:-153.25470185158184,z:-1183.35},mountainOld={x:mouth.x,z:-1166},west={x:MIN+12,z:Z},east={x:MAX-12,z:Z};
 // Verify being on the old platform does not accidentally offer a
 // cross-line ticket. Transfer by real walking input, no injected state.
 walkControls([mouth,mountainOld],'Walked onto original Mountain Overlook platform');
 click('[data-menu]');click('[data-metro]');const oldOpts=Array.from(q('[aria-label="Metro destination station"]').options).map(o=>o.value);assert(oldOpts.includes('rail-mountain-foothills'));assert(!oldOpts.includes('rail-north-quarter-interchange'));click('[data-dialog-close]');
 const westPath=rounded([mouth,{x:MIN-20,z:mouth.z},{x:MIN-20,z:Z},{x:MIN-5.2,z:Z}]);
 walkControls([mountainOld,...westPath,west],'Physical Mountain Overlook transfer to new island');
 click('[data-menu]');click('[data-metro]');const dest=q('[aria-label="Metro destination station"]');assert(dest,'actual new station boarding dialog');
 assert.deepEqual(Array.from(dest.options).map(o=>o.value),['rail-north-quarter-interchange']);
 dest.value='rail-north-quarter-interchange';const board=Array.from(q('[data-dialog]').querySelectorAll('button')).find(b=>b.textContent==='Board metro');assert(board&&!board.disabled);board.click();
 if(!q('[data-train-fastwait]').hidden)click('[data-train-fastwait]');
 let aboard=0;for(let n=0;n<600;n++){step(130);if(q('[data-train-view=forward]')){aboard++;assert(q('[data-train-arrive]').hidden,'no teleport while aboard')}if(overlay.dataset.playerPhase==='flying')break;}
 assert(aboard>150,'actual scheduled interchange train moved at least 19.5 simulated seconds');assert.equal(overlay.dataset.playerPhase,'flying');for(let i=0;i<8;i++)step(130);
 const arrival=state();console.log('Actual North Quarter interchange train platform exit',arrival);assert.equal(arrival.rideMode,'walk');assert(Math.hypot(arrival.x-east.x,arrival.z-east.z)<.7&&Math.abs(arrival.y-Y)<.40);
 const northStart={x:99.55,z:-1260},eastPath=rounded([northStart,{x:MAX+5.1,z:-1260},{x:MAX+5.1,z:Z}]).reverse();
 if(overlay.classList.contains('flight-menu-open'))click('[data-menu]');
 walkControls([east,...eastPath,{x:120,z:-1260}],'Physical interchange walk to original North Quarter platform');
 click('[data-menu]');click('[data-metro]');const northOpts=Array.from(q('[aria-label="Metro destination station"]').options).map(o=>o.value);assert.deepEqual(northOpts,['rail-east-gardens'],'actual regional service reachable after walking transfer');click('[data-dialog-close]');
 click('[data-menu]');click('[data-reset]');for(let i=0;i<8;i++)step(130);assert.equal(state().rideMode,'drone');click('.flight-quick [data-exit]');stop=null;assert(!q('.drone-interface'));console.log('Original Mountain platform → real walking transfer → new train → original North Quarter platform, Reset and Exit PASS (CPU renderer)');
}finally{stop?.();await server.close();win.happyDOM.cancelAsync();}
