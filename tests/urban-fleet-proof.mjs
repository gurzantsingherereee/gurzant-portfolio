// Exercise the actual city-life assembly, production loader, instancing-by-sharing,
// wheel orientation, intact traffic OBBs and hit rendering. No headless FPS claim.
import assert from 'node:assert/strict';
import * as T from 'three';
import {createServer} from 'vite';
import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';
import {FLEET_VARIANTS,FLEET_BODY_BOUNDS,makeFleetProxyGeometry} from '../assets/drone/fleet-visuals.js';
import {renderVehicleDamage,clearVehicleDamage} from '../assets/drone/vehicle-damage.js';
import {advanceGroundRide,relativeRideImpact} from '../assets/drone/manual-traffic.js';
import {wheelContactGeometry} from '../assets/drone/vehicle-grounding.js';
installGLTFTestTransport();
function canvas(){return {width:640,height:144,getContext:()=>({fillStyle:'',strokeStyle:'',font:'',lineWidth:1,textAlign:'',textBaseline:'',fillRect(){},strokeRect(){},fillText(){},beginPath(){},moveTo(){},lineTo(){},closePath(){},fill(){},stroke(){},drawImage(){},createImageData(w,h){return{data:new Uint8ClampedArray(w*h*4)}},putImageData(){},createRadialGradient(){return {addColorStop(){}}}})}}
globalThis.document={createElement(tag){if(tag==='canvas')return canvas();return{};}};
const server=await createServer({server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true},appType:'custom'});
const delay=ms=>new Promise(r=>setTimeout(r,ms));
function meshStats(o){const s={meshes:0,triangles:0};o.traverseVisible(m=>{if(m.isMesh){s.meshes++;s.triangles+=(m.geometry.index?.count||m.geometry.attributes.position.count)/3}});return s}
const bg='#798c76';
try{
 for(const [py,ps,ny,ns,want] of [[0,5,0,5,0],[0,5,0,4,.9999999999999999],[0,5,Math.PI,4,9],[0,3,Math.PI/2,4,5],[0,-2,0,3,5]])assert(Math.abs(relativeRideImpact(py,ps,ny,ns)-want)<1e-7);
 const {createFleetVisuals,loadFleet}=await server.ssrLoadModule('/assets/drone/vehicle-assets.js');
 const {createCityLife}=await server.ssrLoadModule('/assets/drone/city-life.js');
 const source=await loadFleet(),counts={},pool=createFleetVisuals();
 for(const [key,a] of Object.entries(FLEET_VARIANTS)){
  assert(source.getObjectByName(key),key);const g=makeFleetProxyGeometry(key,bg),far=new T.Mesh(g,new T.MeshStandardMaterial()),holder=new T.Group();
  assert(g.index.count/3<=530&&g.userData.bodyVertexCount<g.attributes.position.count);
  const close=await pool.closeModel(holder,key,false,bg),second=await pool.closeModel(new T.Group(),key,true,bg);
  assert.equal(close.wheels.length,4);
  const stat=meshStats(close.root);assert(stat.meshes<=7,key+' maximum 3 body + 4 independent wheels');
  assert(Math.abs(far.geometry.boundingBox.min.y-wheelContactGeometry(a.type,true).bottom)<1e-5,key+' far tyre-ground contact');
  const bounds=new T.Box3().setFromObject(close.root,true),size=bounds.getSize(new T.Vector3()),e=FLEET_BODY_BOUNDS[key];
  for(const [actual,limit] of [[size.x,e.w],[size.z,e.l],[bounds.max.y,e.h]]){assert(actual<=limit+.002 && limit-actual<.025,key+' collision dimensions '+actual+' vs '+limit);}
  assert(Math.abs(bounds.min.y-g.boundingBox.min.y)<.0001,key+' same close/far tyre ground');
  const paint=o=>{let p;o.traverse(m=>{if(!p&&m.isMesh&&m.material.name==='FleetPaint')p=m});return p;};
  const orig=paint(close.root),other=paint(second.root),before=orig.geometry;assert.equal(before,other.geometry);assert.equal(orig.material,other.material);
  renderVehicleDamage(holder,{front:.8,left:.28});
  assert.notEqual(orig.geometry,before,key+' panel dent');assert.equal(other.geometry,before,key+' untouched neighbour');const mark=holder.getObjectByName('original-impact-scuffs');assert(mark?.children.length,key+' panel-mapped marks');
  clearVehicleDamage(holder);assert.equal(orig.geometry,before,key+' repair restores shared mesh');assert(!holder.getObjectByName('original-impact-scuffs'));
  // The baked wheel rim/tyre vertices on the single-batch proxy are not dented.
  const sp=new T.Group();sp.add(far);const attrs=g.attributes.position;
  renderVehicleDamage(sp,{front:.85});assert.notEqual(far.geometry,g,key+' far dent');for(let i=g.userData.bodyVertexCount;i<attrs.count;i++){const n=far.geometry.attributes.position;assert.equal(n.getX(i),attrs.getX(i));assert.equal(n.getY(i),attrs.getY(i));assert.equal(n.getZ(i),attrs.getZ(i))}clearVehicleDamage(sp);
  counts[key]={near:stat,farTriangles:g.index.count/3,wheels:4,metres:size.toArray().map(n=>+n.toFixed(2))};g.dispose();far.material.dispose();
 }
 pool.dispose();console.log('Original eight-model pack:',JSON.stringify(counts));
 for(const lite of [true,false]){
  const tier=lite?'low':'high',scene=new T.Scene(),road=new T.Mesh(new T.PlaneGeometry(320,320));road.rotation.x=-Math.PI/2;road.position.set(400,0,330);road.userData.trafficRoadSurface=true;scene.add(road);
  const sequence=['sedan','compact','suv','bus','compact','sedan'];
  const slots=Array.from({length:lite?18:36},(_,i)=>({id:i,type:sequence[i%6],active:true,dist:4,wait:0,speed:1,pose:{visible:i!==17,x:400+(i%6)*4,y:0,z:330+Math.floor(i/6)*9,yaw:0,velocity:2,distance:2.3}}));
  const sim={vehicles:slots,network:{allArcs:new Map()},update(){},reset(){}},life=createCityLife(scene,lite,new Map(),[],sim);
  const tick=(s,t)=>life.update(s,t,{heightAboveGround:s.y,quality:tier,npcBudget:0}),eye={x:400,y:1.4,z:330},air={x:400,y:120,z:330};
  try{
   tick(air,1);await delay(10);tick(air,1.3);assert(!life.vehicles.some(v=>v.fleet||v.fleetLoading),'distant / hidden slots never mounted high mesh');
   for(let i=0;i<30;i++){tick(eye,2+i*.22);if(life.vehicles.some(v=>v.fleet?.root.visible))break;await delay(10)}
   tick(eye,10);const near=life.vehicles.filter(v=>v.fleet?.root.visible),cap=lite?4:10;assert.equal(near.length,cap,tier+' detail budget');assert(!life.vehicles[17].fleet,'hidden slot must stay cold');
   for(const v of near){assert(v.grounding.contact);assert.equal(v.v.userData.wheels.length,4);for(const w of v.fleet.wheels)assert(Math.abs(w.rotation.x-v.pose.distance/wheelContactGeometry(v.type,true).radius)<.00001);for(const f of v.fallback)assert.equal(f.visible,false)}
   const victim=near.find(v=>!v.police),vp=victim.pose;const actor={x:vp.x,y:.1,z:vp.z+6,yaw:0,groundSpeed:4.5,vx:0,vz:-4.5};const target=life.trafficNear(actor).find(v=>v.id===victim.slot.id);assert(target);assert.deepEqual(target.shape,FLEET_BODY_BOUNDS[victim.v.userData.variant]);
   const hit=[];for(let i=0;i<72&&!hit.length;i++)advanceGroundRide(actor,{forward:1},1/30,{surfaceAt:()=>({y:0,kind:'road'}),nearestRoad:()=>({distance:0,yaw:0,lane:{road:{kind:'local'}}}),traffic:[target],onImpact:e=>{hit.push(e);life.impactTraffic(e.other.id,e.npcSide,e.impact)},now:i/30});
   assert(hit.length&&actor.rideDamage?.total>0&&victim.slot.damage?.total>0,'production controller damages both');tick(eye,11);const overlay=victim.v.getObjectByName('original-impact-scuffs');assert(overlay?.children.length,'visible body contact marks');
   tick(air,12);assert(!life.vehicles.some(v=>v.fleet?.root.visible));for(const v of life.vehicles.filter(v=>v.pose.visible)){const stats=meshStats(v.fallback[0]);assert.equal(stats.meshes,1);assert(stats.triangles<=530)}
   tick(eye,13);assert(victim.fleet.root.visible&&victim.v.getObjectByName('original-impact-scuffs')?.children.length,'damage survived LOD return');
   console.log(tier,slots.length+' slots, '+cap+' detailed near, 0 detailed airborne; one draw per distant model; correct four-tyre fit, isolated two-sided crash, LOD/re-entry passed.');
  }finally{life.dispose();road.geometry.dispose();road.material.dispose()}
 }
}finally{await server.close()}
