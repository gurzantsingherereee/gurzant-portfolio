// Actual V499 geometry, physical manual ride and terrain proof. NPC lanes are
// still the immutable 292-route urban cache; the five rural roads are real
// manually driven paths, not AI traffic shortcuts.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {gunzipSync} from 'node:zlib';
import * as T from 'three';
import {createServer} from 'vite';
import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';
import {MOUNTAIN_PLAY_BOUNDS,MOUNTAIN_LAKE,RESERVOIR_BOUNDS,LAKE_RESERVOIR_SHORE,FOREST_CABIN_SITE,MOUNTAIN_ROADS,MOUNTAIN_ROAD_LENGTH,reservoirSigned,planMountainForest} from '../assets/drone/planning/mountain-geography.js';
import {grassMeshHeight} from '../assets/drone/grass-detail.js';
import {resolveGroundRideSurface,safeGroundSpawn,advanceGroundRide,makeGroundColliderIndex} from '../assets/drone/manual-traffic.js';
import {resolvePedestrianFloor} from '../assets/drone/pedestrian.js';
import {organicMinimap,organicMapPercent,ORGANIC_CITY} from '../assets/drone/planning/organic-plan.js';
import {LIMITS} from '../assets/drone/flight.js';
installGLTFTestTransport();
const gradient=()=>({addColorStop(){}});globalThis.document={createElement(tag){if(tag==='canvas')return{width:640,height:144,getContext(){return new Proxy({createImageData(w,h){return{data:new Uint8ClampedArray(w*h*4)}},createRadialGradient:gradient,createLinearGradient:gradient,measureText(){return{width:140}}},{get:(o,k)=>k in o?o[k]:()=>{}})}};if(tag==='video')return{play:async()=>{},pause(){},removeAttribute(){},load(){},addEventListener(){},removeEventListener(){}};return {}},createElementNS(){return{addEventListener(){},removeEventListener(){},set src(v){this._src=v},get src(){return this._src}}}};
const laneCache=JSON.parse(gunzipSync(fs.readFileSync(new URL('../assets/drone/planning/organic-lane-cache-data.json.gz',import.meta.url))));
const area=LAKE_RESERVOIR_SHORE.reduce((s,p,i)=>{const q=LAKE_RESERVOIR_SHORE[(i+1)%LAKE_RESERVOIR_SHORE.length];return s+(p[0]*q[1]-p[1]*q[0])/2},0);
assert(area>14000&&MOUNTAIN_ROAD_LENGTH>850&&MOUNTAIN_PLAY_BOUNDS.minZ===LIMITS.far&&LIMITS.far===-575);
assert.equal(ORGANIC_CITY.roads.length,292);assert.equal(ORGANIC_CITY.bounds.minZ,-265);
const fakeDoc={createElementNS(_,name){return{name,attrs:{},children:[],setAttribute(k,v){this.attrs[k]=v},append(...v){this.children.push(...v)}}}};
const map=organicMinimap(fakeDoc).svg;
assert(map.children.some(n=>n.name==='polygon'&&n.attrs.points===LAKE_RESERVOIR_SHORE.map(p=>p.join(',')).join(' ')));
for(const r of MOUNTAIN_ROADS){assert(map.children.some(n=>n.name==='polyline'&&n.attrs.points===r.path.points.map(p=>p.x+','+p.z).join(' ')));for(const p of r.path.points){const q=organicMapPercent(p.x,p.z);assert(Math.hypot(q.left-50,q.top-50)<50);}}
const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,hmr:false,watch:null},optimizeDeps:{noDiscovery:true,include:[]},appType:'custom'});
const mod=n=>server.ssrLoadModule('/assets/drone/'+n+'.js');
const [{buildScene},{projects},roadM,runtime]=await Promise.all(['scene','projects','planning/organic-roads','planning/organic-runtime'].map(mod));
const {organicSample}=roadM;
function pathParts(routes,reverse=false){const pts=[];for(const r of routes){const a=r.path.points;for(const p of reverse?[...a].reverse():a)if(!pts.length||Math.hypot(p.x-pts.at(-1).x,p.z-pts.at(-1).z)>.001)pts.push(p);}return pts;}
const ang=(a,b)=>Math.atan2(Math.sin(a-b),Math.cos(a-b));
function drive(pts,query,boxes,nearestRoad){
 const yaw0=Math.atan2(-(pts[1].x-pts[0].x),-(pts[1].z-pts[0].z));let s=safeGroundSpawn({...pts[0],yaw:yaw0,exact:true},'car',{surfaceAt:query,staticBoxes:[...boxes.nearby(pts[0],10)]});
 assert(s,'could not spawn car on continuous gateway road');let i=1,steps=0,distance=0,lastProgress=0,blocked=0;
 for(;steps<9200;steps++){
  // Deterministic look-ahead steering using exactly the same manual car
  // physics, axle checks and obstacle queries as the live game.
  while(i<pts.length-1&&Math.hypot(s.x-pts[i].x,s.z-pts[i].z)<2.8)i++;
  const target=pts[i],d=Math.hypot(s.x-target.x,s.z-target.z);
  if(i>=pts.length-1&&d<2.0)break;
  const want=Math.atan2(-(target.x-s.x),-(target.z-s.z)),delta=ang(want,s.yaw),turn=Math.max(-1,Math.min(1,delta*2.5)),forward=Math.abs(delta)>.6?.38:.90;
  const prev={x:s.x,z:s.z};advanceGroundRide(s,{forward,turn},.10,{mode:'car',surfaceAt:query,nearestRoad,staticBoxes:[...boxes.nearby(s,12)],traffic:[],now:steps*.1,onRule:k=>{if(k==='step'||k==='surface')blocked++;}});
  const moved=Math.hypot(s.x-prev.x,s.z-prev.z);distance+=moved;if(moved>.005)lastProgress=steps;
  if(steps-lastProgress>100)throw new Error('stalled ground drive at '+JSON.stringify({x:s.x,z:s.z,y:s.y,step:steps,blocked,target,delta}));
 }
 assert(i>=pts.length-1&&Math.hypot(s.x-pts.at(-1).x,s.z-pts.at(-1).z)<2.1,'did not reach continuous route destination');assert(!s.rideCollision,'end on vehicle collision');assert.equal(blocked,0,'unexpected road obstruction');
 return{steps,distance:+distance.toFixed(2),blocked,end:[s.x,s.y,s.z].map(v=>+v.toFixed(2))};
}
try{
 for(const lite of [true,false]){
  const textures=new Map(projects.filter(p=>p.image).map(p=>[p.id,new T.Texture({width:600,height:480})])),logo=new T.Texture({width:193,height:184});let m;
  try{
   m=buildScene(null,textures,logo,lite,{deferHDR:true,laneCache});assert(m.organicLaneNetwork.cacheHit,'old urban lane cache invalidated');
   assert.equal(m.transport.stats.routes,292);assert.equal(m.transport.stats.scenicRoutes,5);assert.equal(m.transport.stats.totalRoutes,297);
   const terrain=m.terrainProfile,surface=m.cityLife.roadSurface,ground=m.organicTerrain.ground,grid=m.organicTerrain.stats.grid;
   assert(terrain.waterAt(MOUNTAIN_LAKE.x,MOUNTAIN_LAKE.z)?.region==='mountain-reservoir');
   assert(!terrain.surfaceAt(MOUNTAIN_LAKE.x,MOUNTAIN_LAKE.z));assert(terrain.waterAt(-140,-69)?.kind==='lake');
   assert(m.scene.getObjectByName('Northern mountain reservoir')?.isMesh);
   const center=terrain.heightAt(FOREST_CABIN_SITE.x,FOREST_CABIN_SITE.z);assert(Math.abs(center-FOREST_CABIN_SITE.y)<.01);
   let visible=0,underwater=0,badShore=0;
   for(let z=RESERVOIR_BOUNDS.minZ;z<=RESERVOIR_BOUNDS.maxZ;z+=2)for(let x=RESERVOIR_BOUNDS.minX;x<=RESERVOIR_BOUNDS.maxX;x+=2){
    const d=reservoirSigned(x,z);if(d>-1.7)continue;underwater++;const y=grassMeshHeight(ground,grid,x,z);if(y<MOUNTAIN_LAKE.level)visible++;if(d<-3&&y>=MOUNTAIN_LAKE.level)badShore++;
   }assert(visible/underwater>.99&&badShore===0,'rendered terrain covers reservoir');
   const forest=planMountainForest(terrain);assert(forest.length>=450&&forest.length<=740);assert(forest.every(p=>!terrain.waterAt(p.x,p.z,p.radius)));
   const query=(x,z,y)=>resolveGroundRideSurface(x,z,y,{surface,terrain,bounds:LIMITS,authored:m.walkSurface});
   let grade=0,samples=0,terrainThroughRoad=0,carWheelProbes=0,errors=[];
   // Activate genuine city props at the gateway before sweeping nearby solid boxes.
   m.camera.position.set(1,12,-216);for(let n=0;n<3;n++)m.update({x:1,y:8,z:-216},n*.15,m.camera);
   await Promise.all([m.infill.ready,m.streetDetails.ready,m.avenue.ready]);
   const boxes=makeGroundColliderIndex();boxes.sync(m.colliders);
   for(const r of MOUNTAIN_ROADS){
    for(let d=.35;d<r.path.length-.35;d+=1.50){const p=organicSample(r,d);if(d<r.path.length-1){const next=organicSample(r,d+1);grade=Math.max(grade,Math.abs(next.y-p.y));}
     for(const off of [-.39,0,.39]){const x=p.x+p.dz*r.width*off,z=p.z-p.dx*r.width*off,g=query(x,z,p.y);samples++;if(!g||!['road','bridge'].includes(g.kind)||Math.abs(g.y-p.y)>.13)errors.push({id:r.id,d,off,g,p});else if(grassMeshHeight(ground,grid,x,z)>g.y+.01)terrainThroughRoad++;}
     if(d>2.5&&d<r.path.length-2.5&&Math.floor(d)%6===0){
      const yaw=Math.atan2(-p.dx,-p.dz),spawn=safeGroundSpawn({...p,yaw,exact:true},'car',{surfaceAt:query,staticBoxes:[...boxes.nearby(p,10)]});carWheelProbes++;if(!spawn)errors.push({id:r.id,d,wholeCarBlocked:true,p});
     }
    }
   }
   console.log(JSON.stringify({tier:lite?'low':'high',area,forest:forest.length,visibleWaterSamples:visible,underwater,roadSamples:samples,terrainThroughRoad,carWheelProbes,grade,errors:errors.slice(0,18),errorsCount:errors.length,terrainTriangles:m.organicTerrain.stats.triangles}));
   assert.deepEqual(errors,[],'physical scenic road missing or obstructed');assert.equal(terrainThroughRoad,0,'terrain rendered above scenic road');
   const routes=[MOUNTAIN_ROADS[3]],outbound=drive(pathParts(routes),query,boxes,runtime.organicRuntimeRoad),returning=drive(pathParts([...routes].reverse(),true),query,boxes,runtime.organicRuntimeRoad);
   console.log(JSON.stringify({tier:lite?'low':'high',outbound,returning}));
  }finally{m?.dispose();for(const t of textures.values())t.dispose();logo.dispose()}
 }
}finally{await server.close()}
