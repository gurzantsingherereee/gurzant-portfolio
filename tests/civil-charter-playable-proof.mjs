// Actual civilian charter passenger proof at emulated laptop/phone
// landscape/portrait or desktop cadence (--desktop). Renderer is an instrumented
// CPU double; ideal RAF timestamps test scheduling, not GPU or device FPS.
import assert from 'node:assert/strict';
import * as T from 'three';
import {Window} from 'happy-dom';
import {createServer} from 'vite';
import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';
installGLTFTestTransport();
const desktop=process.argv.includes('--desktop'),target=desktop?60:30,outEast=process.argv.includes('--east-outbound'),returnEast=process.argv.includes('--east-return'),westEast=process.argv.includes('--west-east'),eastWest=process.argv.includes('--east-west'),longRoute=outEast||returnEast||westEast||eastWest;
assert([outEast,returnEast,westEast,eastWest].filter(Boolean).length<=1,'run long directions separately');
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
 const renderer={setPixelRatio(v){rendererStats.r=v},setSize(w,h){rendererStats.w=w;rendererStats.h=h},shadowMap:{},render(scene,cam){rendererStats.renders++;rendererStats.scene=scene;rendererStats.camera=cam;rendererStats.maxNear=Math.max(rendererStats.maxNear,cam.near)},dispose(){},forceContextLoss(){}};
 const audio={radio(){},mute(){},volume(){},visible(){},motor(){},ambient(){},effect(){},close(){}};
 let done=false,initError;const launched=startDrone({entry:q('#entry'),onExit:()=>{},runtime:{forceLow:true,skipStartHub:true,createRenderer:()=>renderer,createAudio:()=>audio}}).then(v=>{stop=v;done=true},e=>{initError=e;done=true});
 for(let i=0;i<5000&&!done;i++){await sleep(20);if(q('[data-skip-launch]')&&!q('[data-skip-launch]').disabled)q('[data-skip-launch]').click();step()}
 await launched;if(initError)throw initError;assert.equal(typeof stop,'function');
 const overlay=q('.drone-interface');assert(overlay);assert.equal(overlay.style.getPropertyValue('--flight-vp-width'),'812px');assert.equal(overlay.style.getPropertyValue('--flight-vp-left'),'47px');assert.equal(doc.body.style.position,'fixed');assert.equal(rendererStats.w,812);assert.equal(rendererStats.h,375);if(desktop){assert(rendererStats.r<=1);assert(812*375*rendererStats.r**2<=750001)}else{assert(rendererStats.r<.88);assert(812*375*rendererStats.r**2<=250001)}assert.equal(renderer.shadowMap.enabled,false);
 for(let i=0;i<22;i++)step();if(q('[data-skip-sweep]')&&!q('.sweep-label').hidden)q('[data-skip-sweep]').click();if(q('[data-skip-zone]')&&!q('.zone-cinematic').hidden)q('[data-skip-zone]').click();


 const root=rendererStats.scene.getObjectByName('AIR surveyed country airports');assert(root);const sites=root.userData.airfieldSummary;assert.equal(sites.length,3);assert.deepEqual(sites.map(s=>s.stats.runway),[2000,1000,1200]);
 const capital=sites[0],west=sites[1],east=sites[2],from=westEast?west:(returnEast||eastWest)?east:capital,to=(outEast||westEast)?east:returnEast?capital:west;console.log('Exact current rail/terrain-reserved airport sites incl taxi elbows',JSON.stringify(sites.map(s=>({id:s.id,x:s.x,z:s.z,stats:s.stats}))));
 const phase=()=>overlay.dataset.playerPhase;
 const avatar=()=>rendererStats.scene.getObjectByName('player-walk'),aircraft=()=>rendererStats.scene.getObjectByName('AIR civil passenger charter');
 const key=(type,k)=>q('.flight-canvas').dispatchEvent(new win.KeyboardEvent(type,{key:k,bubbles:true}));
 const held=new Set(),set=(k,v)=>{if(v&&!held.has(k)){key('keydown',k);held.add(k)}else if(!v&&held.has(k)){key('keyup',k);held.delete(k)}};
 const menu=()=>{if(!overlay.classList.contains('flight-menu-open'))click('[data-menu]');};
 const dialog=()=>{menu();click('[data-charter-menu]');assert(!q('[data-dialog]').hidden);};
 dialog();assert(!q('[data-charter-board]'),'cannot board remotely in drone');assert(q('[data-dialog-content]').textContent.includes('only on foot'));click('[data-dialog-close]');
 menu();click('[data-places]');click('[data-place='+from.id+']');if(!q('[data-travel-skip]').hidden)click('[data-travel-skip]');for(let i=0;i<20;i++)step();assert.equal(phase(),'flying');
 menu();click('[data-ride]');click('[data-ride-id=walk]');for(let i=0;i<12;i++)step();assert.equal(overlay.dataset.playerMode,'walk');assert(avatar());
 dialog();assert(!q('[data-charter-board]'),'cannot board from landside road');click('[data-dialog-close]');
 function basis(s){const [a,b]=s.runway,d=Math.hypot(b.x-a.x,b.z-a.z),dx=(b.x-a.x)/d,dz=(b.z-a.z)/d,off=Math.hypot(s.x-s.stats.roadTie.x,s.z-s.stats.roadTie.z),nx=(s.x-s.stats.roadTie.x)/off,nz=(s.z-s.stats.roadTie.z)/off,pr=s.id==='capital-airport',roadV=pr?-117:-84,v=pr?-38:-25,end=(pr?128:66)/2+17,at=(u,v)=>({x:s.x+dx*u+nx*v,z:s.z+dz*u+nz*v});
  return{stand:at(9,v),path:[s.destination,at(end,roadV),at(end,v),at(9,v)]};}
 function walkPath(path){const targets=[];for(let j=1;j<path.length;j++){const a=path[j-1],b=path[j],n=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/5);for(let i=1;i<=n;i++)targets.push({x:a.x+(b.x-a.x)*i/n,z:a.z+(b.z-a.z)*i/n})}
  let moved=0,passed=0;for(const t of targets){let reached=false;for(let i=0;i<160;i++){const m=avatar(),pos=m.position,dx=t.x-pos.x,dz=t.z-pos.z,d=Math.hypot(dx,dz);if(d<.45){reached=true;break;}const yaw=m.userData.controlYaw;assert(Number.isFinite(yaw));const aim=Math.atan2(-dx,-dz),a=Math.atan2(Math.sin(aim-yaw),Math.cos(aim-yaw)),before=pos.clone();set('a',a>.12);set('d',a<-.12);set('w',Math.abs(a)<.30);set('shift',d>2&&Math.abs(a)<.14);step(d>1.4&&Math.abs(a)<.14?130:65);moved+=Math.hypot(avatar().position.x-before.x,avatar().position.z-before.z);}
   for(const k of [...held])set(k,false);step(65);assert(reached,'physical foot approach blocked '+JSON.stringify({target:t,pos:avatar().position}));passed++;
  }console.log('Actual terminal→apron walk',JSON.stringify({moved,passed,end:avatar().position}));
 }
 walkPath(basis(from).path);assert(Math.hypot(avatar().position.x-basis(from).stand.x,avatar().position.z-basis(from).stand.z)<1.0);
 function board(id){dialog();const select=q('[aria-label="Charter destination airport"]');assert(select,'actual charter selection at marked apron: '+q('[data-dialog-content]').textContent);assert([...select.options].some(o=>o.value===id),'safe route missing '+q('[data-dialog-content]').textContent+' '+JSON.stringify(root.userData.charterDiagnostics));select.value=id;const b=q('[data-charter-board]');assert(b&&!b.disabled);b.click();assert.equal(phase(),'air-charter');assert(aircraft(),'actual model');return aircraft().userData.charterService;}
 const before=avatar().position.clone();let info=board(to.id);click('[data-charter-cancel]');assert.equal(phase(),'flying');for(let i=0;i<5;i++)step();assert(Math.hypot(avatar().position.x-before.x,avatar().position.z-before.z)<.4,'ground boarding cancel preserves exact apron');
 const ray=new T.Raycaster(),down=new T.Vector3(0,-1,0),results=[],terrainRoot=rendererStats.scene.getObjectByName('AIR continuous continental terrain stream');assert(terrainRoot);
 function gearProof(plane,site){const mount=root.children.find(o=>o.name==='Physical airport '+site.id);assert(mount,'airport streamed for ground flight');rendererStats.scene.updateMatrixWorld(true);const surfaces=mount.children.filter(o=>o.name==='Airport physical paved surface'||o.name==='Airport concrete apron');assert(surfaces.length>=2);const {x,y,z}=plane.position,yaw=plane.rotation.y,dx=-Math.sin(yaw),dz=-Math.cos(yaw);let n=0,err=0;
  for(const a of [-2.4,0,2.4])for(const b of [-1.1,0,1.1]){const px=x+dx*a+dz*b,pz=z+dz*a-dx*b;ray.set(new T.Vector3(px,y+8,pz),down);const hit=ray.intersectObjects(surfaces,false)[0];assert(hit,'actual plane gear over missing pavement '+JSON.stringify({site:site.id,x:px,z:pz,stage:plane.userData.charterStage}));err=Math.max(err,Math.abs(hit.point.y-y));assert(Math.abs(hit.point.y-y)<.12,'invalid gear surface height');n++;}
  return{n,err};
 }
 function fly(from,to){const service=board(to.id);console.log('Actual charter surveyed plan',JSON.stringify(service));assert(service.stats.airProbes>100&&service.stats.gearProbes>1000&&service.stats.minAirClearance>=55-1e-5);
  let prior=aircraft().position.clone(),distance=0,frames=0,gear=0,maxGearErr=0,maxStep=0,cameraChecks=0,terrainRays=0,minTerrainGap=Infinity,minCameraGap=Infinity,maxTiles=0,maxHorizon=0,maxHeap=0,stages=new Set(),checkedNoExit=false,checkedView=false,lastPos=prior.clone();
  for(let i=0;i<Math.ceil((service.duration+12)/.13);i++){
   step(130);if(phase()!=='air-charter')break;
   const plane=aircraft();assert(plane&&plane.visible);const stage=plane.userData.charterStage;stages.add(stage);const p=plane.position,delta=Math.hypot(p.x-prior.x,p.z-prior.z,p.y-prior.y);assert(delta<19.1,'noncontinuous trip '+delta);distance+=delta;maxStep=Math.max(maxStep,delta);prior=p.clone();lastPos=p.clone();frames++;
   if(i%8===0&&stage!=='Scenic flight'){const site=stage==='Taxi to terminal'||stage==='Landing roll'?to:from,proof=gearProof(plane,site);gear+=proof.n;maxGearErr=Math.max(maxGearErr,proof.err);}
   const cam=rendererStats.camera.position;assert([cam.x,cam.y,cam.z].every(Number.isFinite));const tiles=terrainRoot.children.filter(o=>o.name.startsWith('Continental physical tile')),horizon=terrainRoot.children.filter(o=>o.name.startsWith('Continental aerial horizon strip'));maxTiles=Math.max(maxTiles,tiles.length);maxHorizon=Math.max(maxHorizon,horizon.length);// Astra's four horizon strips can each be split into one fine and four outer rectangles. Only these named explicit strips may exceed the old pre-Astra limit.
   const astraStrips=horizon.filter(o=>o.name.includes('-astra')||o.name.includes('-outer-'));assert(tiles.length<=55&&horizon.length<=20&&(!astraStrips.length?horizon.length<=4:astraStrips.length<=20),'unbounded streamed region '+JSON.stringify({tiles:tiles.length,horizon:horizon.map(o=>o.name),pose:{...p}}));
   if(longRoute&&stage==='Scenic flight'&&i%60===0){
     rendererStats.scene.updateMatrixWorld(true);
     for(const [kind,point] of [['aircraft',p],['camera',cam]]){ray.set(new T.Vector3(point.x,point.y+10,point.z),down);const hit=ray.intersectObjects(tiles,true)[0];assert(hit,'actual terrain tile absent under '+kind);const gap=point.y-hit.point.y;assert(gap>=-.06,'terrain intersection under '+kind+' '+gap);if(kind==='aircraft')minTerrainGap=Math.min(minTerrainGap,gap);else minCameraGap=Math.min(minCameraGap,gap);terrainRays++;}
   }
   if(i%1000===0){const heap=process.memoryUsage().heapUsed;maxHeap=Math.max(maxHeap,heap);console.log('Long continuous route progress',JSON.stringify({frame:i,stage,remaining:plane.userData.charterRemaining,pose:{...p},tiles:tiles.length,horizon:horizon.length,heapMiB:Math.round(heap/1048576)}));}
   for(const s of sites)for(const b of s.solid)assert(!(cam.x>b.minX&&cam.x<b.maxX&&cam.y>b.minY&&cam.y<b.maxY&&cam.z>b.minZ&&cam.z<b.maxZ),'camera inside airport solid');cameraChecks++;
   if(!checkedNoExit&&stage==='Scenic flight'){assert(q('[data-charter-cancel]').hidden);key('keydown','Escape');key('keyup','Escape');assert.equal(phase(),'air-charter','no midair cancel');checkedNoExit=true;}
   if(!checkedView&&stage==='Scenic flight'&&frames>100){click('[data-charter-view]');checkedView=true;}
  }
  assert.equal(phase(),'flying','actual safe arrival');assert.equal(overlay.dataset.playerMode,'walk');assert(!aircraft(),'aircraft released');for(let i=0;i<10;i++)step();const expected=basis(to).stand,actual=avatar().position;assert(Math.hypot(expected.x-actual.x,expected.z-actual.z)<.7,'correct destination apron');assert(frames*.13>=service.duration-.5&&checkedNoExit&&checkedView);assert.equal(stages.size,5);assert(gear>120);assert(distance>=service.length*.97&&distance<service.length*1.05);const result={id:service.id,duration:service.duration,length:service.length,stats:service.stats,frames,gear,maxGearErr,maxStep,distance,cameraChecks,terrainRays,minTerrainGap:Number.isFinite(minTerrainGap)?minTerrainGap:null,minCameraGap:Number.isFinite(minCameraGap)?minCameraGap:null,maxTiles,maxHorizon,maxHeapMiB:Math.round(maxHeap/1048576),stages:[...stages],arrival:{...actual},arrivalLastPose:{...lastPos}};results.push(result);console.log('Actual charter trip PASSED',JSON.stringify(result));
 }
 fly(from,to);if(!longRoute)fly(west,capital);
 menu();click('[data-reset]');for(let i=0;i<10;i++)step();assert.equal(overlay.dataset.playerMode,'drone');click('.flight-quick [data-exit]');stop=null;assert(!q('.drone-interface'));
 console.log(JSON.stringify({status:longRoute?'actual public long charter direction PASS':'actual public bidirectional civil charter PASS',results,desktop,rendererFrames:rendererStats.renders,resetExit:true,test:'CPU renderer only, not physical hardware FPS'}));
}finally{stop?.();await server.close();win.happyDOM.cancelAsync();}
