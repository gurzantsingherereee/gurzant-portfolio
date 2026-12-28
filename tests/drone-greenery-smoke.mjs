// Actual compressed GLTFLoader/meshopt CPU parse, LOD safety and fallback regression. No GPU/FPS claim.
import assert from 'node:assert/strict';
import {createServer} from 'vite';
import * as T from 'three';
import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';
installGLTFTestTransport();
function mockCanvas(){return {width:640,height:144,getContext:()=>({fillStyle:'',strokeStyle:'',font:'',lineWidth:1,textAlign:'',textBaseline:'',fillRect(){},strokeRect(){},fillText(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},fill(){},stroke(){},drawImage(){},createImageData(w,h){return{data:new Uint8ClampedArray(w*h*4)}},putImageData(){},createRadialGradient(){return {addColorStop(){}}}})}}
globalThis.document={createElement(tag){if(tag==='canvas')return mockCanvas();if(tag==='video')return {muted:false,loop:false,playsInline:false,src:'',play:()=>Promise.resolve(),pause(){},removeAttribute(){},load(){},addEventListener(){},removeEventListener(){}};return {}},createElementNS(){return{addEventListener(){},removeEventListener(){},set src(v){this._src=v},get src(){return this._src}}}};
const server=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'});
try{
 const {buildScene}=await server.ssrLoadModule('/assets/drone/scene.js');
 const {GREENERY_ROOTS,GREENERY_BUDGETS,createGreeneryLayer}=await server.ssrLoadModule('/assets/drone/greenery.js');
 const {AVENUE,AVENUE_HOUSES,CROSSINGS,BUS_STOP,toWorld}=await server.ssrLoadModule('/assets/drone/avenue/layout.js');
 const {distanceToRoadNetwork}=await server.ssrLoadModule('/assets/drone/traffic-paths.js');
 const {ORGANIC_CITY}=await server.ssrLoadModule('/assets/drone/planning/organic-plan.js');
 const {METRO_LOOP,METRO_ACCESS_PATHS}=await server.ssrLoadModule('/assets/drone/metro-network.js');
 // Actual V3 road widths vary from narrow local streets to expressways. An old fixed
 // centreline offset (11.4m / 8.6m / 5m) is neither necessary nor sufficient.
 // Independently check a true, rotation-independent radial enclosing footprint
 // against continuous full-width road, rail and access segments (+ physical sidewalk).
 function pointSegment(p,a,b){const dx=b.x-a.x,dz=b.z-a.z,den=dx*dx+dz*dz||1,t=Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.z-a.z)*dz)/den));return Math.hypot(p.x-a.x-dx*t,p.z-a.z-dz*t)}
 const sidewalk=r=>r.grade||r.kind==='expressway'||r.kind==='walk'?0:r.id==='existing-palm-avenue'?2.05:r.id.startsWith('existing-downtown-main-')?0:r.id.includes('west-tie')?.2:r.kind==='arterial'?1.85:r.kind==='collector'?1.5:r.kind==='local'?1.12:0;
 function continuousSegments(routes,halfWidth){const out=[];for(const r of routes){const path=r.path?.points||r.points||[];for(let i=1;i<path.length;i++){const a=path[i-1],b=path[i],half=halfWidth(r,i);out.push({a,b,half,id:r.id||r.zone||'path',minX:Math.min(a.x,b.x)-half-8,maxX:Math.max(a.x,b.x)+half+8,minZ:Math.min(a.z,b.z)-half-8,maxZ:Math.max(a.z,b.z)+half+8})}}return out}
 const roadSegments=continuousSegments([...ORGANIC_CITY.roads,...ORGANIC_CITY.pedestrianLinks],(r,i)=>Math.max(r.widthSamples?.[i-1]??r.width,r.widthSamples?.[i]??r.width)/2+sidewalk(r)+.10);
 const railSegments=continuousSegments([{id:'actual-metro',path:METRO_LOOP}],()=>4.9);
 const accessSegments=continuousSegments(METRO_ACCESS_PATHS,(r)=>((r.width||1.45)/2)+.9);
 function clearFootprint(p,radius,segs,label){for(const s of segs){if(p.x<s.minX||p.x>s.maxX||p.z<s.minZ||p.z>s.maxZ)continue;const gap=pointSegment(p,s.a,s.b)-s.half-radius;assert(gap>=.09,p.id+' actual '+label+' footprint overlaps '+s.id+' by '+(-gap).toFixed(3)+'m');}}
 function rootRadius(source,name){const v=new T.Vector3(),inverse=source.matrixWorld.clone().invert(),root=source.getObjectByName(name);let radius=0;root.traverse(o=>{if(!o.isMesh)return;const m=inverse.clone().multiply(o.matrixWorld),pos=o.geometry.attributes.position;for(let i=0;i<pos.count;i++){v.fromBufferAttribute(pos,i).applyMatrix4(m);radius=Math.max(radius,Math.hypot(v.x,v.z));}});return radius;}
 function actualFallbackRadius(mesh,p,i){const v=new T.Vector3(),m=new T.Matrix4(),product=new T.Matrix4();mesh.getMatrixAt(i,m);product.multiplyMatrices(mesh.matrixWorld,m);let rad=0;const a=mesh.geometry.attributes.position;for(let j=0;j<a.count;j++){v.fromBufferAttribute(a,j).applyMatrix4(product);rad=Math.max(rad,Math.hypot(v.x-p.x,v.z-p.z))}return rad;}

 const {projects}=await server.ssrLoadModule('/assets/drone/projects.js');
 const textures=new Map(projects.filter(p=>p.image).map(p=>[p.id,new T.Texture({width:600,height:480})])),logo=new T.Texture({width:193,height:184});
 for(const lite of [false,true]){
  const tier=lite?'low':'high',model=buildScene(null,textures,logo,lite,{deferHDR:true});
  const source=await model.greenery.assets.ready;assert(source,'Actual meshopt-compressed GLB parsed');
  for(const name of GREENERY_ROOTS)assert(source.getObjectByName(name),name);
  assert(await model.avenue.ready,'Existing villa fallback geometry loaded');assert(await model.greenery.avenue.ready);assert(await model.greenery.city.ready);
  const a=model.greenery.avenue,c=model.greenery.city;
  assert(c.placements.length>3,'Generic replacement candidates available');
  source.updateMatrixWorld(true);
  const measured=new Map([...new Set(c.placements.map(p=>p.name))].map(n=>[n,rootRadius(source,n)]));
  const laneSegments=continuousSegments([...model.organicLaneNetwork.lanes,...model.organicLaneNetwork.turns],()=>1.4);
  let oldThresholdFailures=0,minRoad=Infinity,minClear=Infinity;
  for(const p of c.placements){
   const exactRadius=measured.get(p.name)*p.scale;assert(Number.isFinite(p.radius)&&p.radius+1e-5>=exactRadius,p.id+' real decoded canopy exceeds planned radius');
   clearFootprint(p,p.radius,roadSegments,'road/sidewalk');clearFootprint(p,p.radius,railSegments,'rail');clearFootprint(p,p.radius,accessSegments,'station access');clearFootprint(p,p.radius,laneSegments,'directed vehicle lane');
   const d=distanceToRoadNetwork(p);minRoad=Math.min(minRoad,d);if(d<11.4)oldThresholdFailures++;
  }
  // The actual cheap silhouettes remain at every site, so their vertices must fit too.
  model.scene.updateMatrixWorld(true);for(const name of ['generic-tree-fallback-trunk','generic-tree-fallback-crown']){const fallback=model.scene.getObjectByName(name);assert(fallback);assert.equal(fallback.count,model.greenery.sites.length);for(let i=0;i<fallback.count;i++){const p=model.greenery.sites[i],r=actualFallbackRadius(fallback,p,i);assert(r<=p.radius+.02,p.id+' actual fallback geometry exceeds full tree radius');}}
  console.log(JSON.stringify({tier,actualClearanceSites:c.placements.length,obsoleteFixedOffsetRejections:oldThresholdFailures,minRoadCenterline:minRoad,measuredModelRadiuses:Object.fromEntries(measured)}));
  for(const p of a.placements.filter(p=>p.name==='FlowerVerge')){
   assert(Math.abs(p.x)>AVENUE.roadWidth/2+2.0);assert(CROSSINGS.every(z=>Math.abs(z-p.z)>.9));
   assert(AVENUE_HOUSES.every(h=>Math.abs(h.z-p.z)>1.55));
   if(p.x>0)assert(Math.abs(p.z-BUS_STOP.z)>3.3);
  }
  const pos=toWorld(0,0,5);model.camera.position.set(pos.x,5,pos.z+6);model.update(pos,2,model.camera);
  const aSelected=a.selected,oldPlants=model.avenue.root.getObjectByName('avenue-old-greenery');assert(aSelected.size>0);assert(oldPlants);
  const oldTotal=a.placements.filter(p=>p.kind!=='accent').length,oldHidden=a.placements.filter(p=>p.kind!=='accent'&&aSelected.has(p.id)).length;
  assert.equal(oldPlants.userData.visiblePlacements,oldTotal-oldHidden,'Paired old plants disappear only when detailed replacement is active');
  for(const kind of ['palm','tree','hedge','accent'])assert(a.placements.filter(p=>p.kind===kind&&aSelected.has(p.id)).length<=GREENERY_BUDGETS.avenue[tier][kind]);
  let activeMeshes=0,pbr=0;a.root.traverse(m=>{if(m.isInstancedMesh&&m.count>0){activeMeshes++;if(m.material.map&&m.material.normalMap)pbr++}});assert(activeMeshes>0);assert(pbr>0);
  // quality changes at a stationary camera immediately repopulate active matrices.
  model.setGraphics('low');const lowCount=a.selected.size;model.setGraphics('high');const highCount=a.selected.size;assert(highCount>lowCount,'High LOD selects more detailed sites at same position');model.setGraphics(tier);
  const cp=c.placements[0];c.update(cp);assert(c.selected.size>0);assert(c.selected.size<=GREENERY_BUDGETS.city[tier].tree+GREENERY_BUDGETS.city[tier].palm);
  const crowns=model.scene.getObjectByName('generic-tree-fallback-crown');assert.equal(crowns.count,model.greenery.sites.length-c.selected.size);
  c.update({x:1000,z:1000});assert.equal(c.selected.size,0);assert.equal(crowns.count,model.greenery.sites.length,'Far trees stay visible using cheap fallback');
  console.log(JSON.stringify({tier,actualRoots:GREENERY_ROOTS.length,avenueSites:a.placements.length,streetSites:model.greenery.sites.length,streetDetailedCandidates:c.placements.length,highCount,lowCount,activeMeshes,pbr,clearance:'pass',fallback:'pass'}));
  model.dispose();
 }
 // A failed download must leave pre-existing old geometry and selected set unchanged.
 const sc=new T.Scene(),failed=createGreeneryLayer(sc,{ready:Promise.resolve(null)},[{id:'p',name:'PalmCoconut',kind:'palm',x:0,y:0,z:0}],{kind:'city',onSelection(){throw Error('Should not hide fallback on failed source')}});
 failed.update({x:0,z:0});assert.equal(await failed.ready,false);assert.equal(failed.selected.size,0);failed.dispose();
 textures.forEach(t=>t.dispose());logo.dispose();console.log('Greenery compressed source, both quality modes, fallbacks, switching, clearance and disposal passed (CPU).');
}finally{await server.close()}
