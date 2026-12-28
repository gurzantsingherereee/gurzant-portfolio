// Next-phase feasibility only: actual CPU city scene, no live gameplay nor
// browser/device FPS claim. Reuse real terrain, transport and collider data.
import assert from 'node:assert/strict';
import fs from 'node:fs';import {gunzipSync} from 'node:zlib';
import {createServer} from 'vite';import * as T from 'three';
import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';
import {createBoatWaterQuery,SMALL_LAUNCH,PROPOSED_WATER_BOUNDS,marinaBoatObstacles} from '../assets/drone/boat-navigation.js';
import {createColliderQuery} from '../assets/drone/spatial-colliders.js';
import {MARINA_DECKS} from '../assets/drone/planning/organic-geography-v3.js';
installGLTFTestTransport();
const grad=()=>({addColorStop(){}}),ctx={createImageData(w,h){return{data:new Uint8ClampedArray(w*h*4)}},createRadialGradient:grad,createLinearGradient:grad,measureText(s){return {width:String(s).length*12}}};
globalThis.document={createElement(tag){if(tag==='video')return{play:async()=>{},pause(){},removeAttribute(){},load(){},addEventListener(){},removeEventListener(){}};return{width:512,height:512,getContext:()=>new Proxy(ctx,{get:(o,k)=>k in o?o[k]:()=>{}})}},createElementNS(){return{addEventListener(){},removeEventListener(){},set src(v){this._src=v},get src(){return this._src}}}};
const cache=JSON.parse(gunzipSync(fs.readFileSync(new URL('../assets/drone/planning/organic-lane-cache-data.json.gz',import.meta.url))));
const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,hmr:false,watch:null},appType:'custom'});
try{
 const load=n=>server.ssrLoadModule('/assets/drone/'+n+'.js');
 const [{buildScene},{projects},{ORGANIC_CITY}]=await Promise.all(['scene','projects','planning/organic-plan'].map(load));
 const logo=new T.Texture({width:193,height:184}),textures=new Map(projects.filter(p=>p.image).map(p=>[p.id,new T.Texture({width:600,height:480})]));
 const m=buildScene(null,textures,logo,true,{deferHDR:true,laneCache:cache});
 try{
  // Water side uses actual deck slab thickness; only filled footprints are
  // obstacles. Existing geometry includes pillars/rails/solid foundations.
  const physical=m.terrainProfile,docks=marinaBoatObstacles(MARINA_DECKS,physical.cfg.waterLevels.sea),all=createColliderQuery();
  // Use a conservative combination of the shared analytic seabed and exact
  // rendered terrain triangle height. Outer sea has coarser terrain cells,
  // so trusting only analytic water depth would miss a visible shallow triangle.
  const at=m.organicTerrain.ground.geometry.attributes.position,[nx,nz]=m.organicTerrain.stats.grid,xs=Array.from({length:nx},(_,i)=>at.getX(i)),zs=Array.from({length:nz},(_,i)=>at.getZ(i*nx));
  function cell(axis,v){let a=0,b=axis.length-1;while(b-a>1){const n=(a+b)>>1;if(axis[n]<=v)a=n;else b=n}return a;}
  function renderedBed(x,z){
   const i=cell(xs,x),j=cell(zs,z),u=(x-xs[i])/(xs[i+1]-xs[i]),v=(z-zs[j])/(zs[j+1]-zs[j]);
   const id=j*nx+i,a=at.getY(id),b=at.getY(id+1),c=at.getY(id+nx),d=at.getY(id+nx+1);
   return u+v<=1?a+(b-a)*u+(c-a)*v:d+(c-d)*(1-u)+(b-d)*(1-v);
  }
  const terrain={...physical,heightAt:(x,z)=>Math.max(physical.heightAt(x,z),renderedBed(x,z))};
  all.sync([...m.colliders,...docks]);const queryBoxes=b=>all.rect(b.minX,b.minZ,b.maxX,b.maxZ);
  const ceilingAt=(x,z)=>{const layers=m.cityLife.roadSurface.sampleLayers(x,z,true);return layers.length?Math.min(...layers.map(q=>q.y-.58)):Infinity};
  const nav=createBoatWaterQuery({terrain,queryBoxes,ceilingAt}),oldNav=createBoatWaterQuery({terrain,queryBoxes,ceilingAt,bounds:{...ORGANIC_CITY.bounds,maxZ:ORGANIC_CITY.bounds.maxZ}});
  const berth={x:terrain.coastX(84.8)-10.05,z:84.8,yaw:Math.PI/2};
  const report={bounds:PROPOSED_WATER_BOUNDS,hull:SMALL_LAUNCH,berth,berthCheck:nav.inspect(berth),outsideCityCheck:oldNav.inspect({x:-274,z:125,yaw:Math.PI})};
  console.log('Berth',JSON.stringify(report));assert(report.berthCheck.ok,'real middle marina berth must support full hull');
  const waypoints=[
   [berth.x,berth.z],[-264,84.8],[-273,100],[-265,145],[-243,200],[-214,245],[-194,280],[-167,325],[-147,372],[-100,380],[0,360],[100,339],[165,318],[220,282],[264,253],[294,237],
   [283,210],[272,188],[259,148],[246,105],[225,65],[222,54]
  ];
  function verifyLeg(start,route){
   let pose=start,length=0,probes=0,minDepth=Infinity,minHeadroom=Infinity;
   for(const [x,z] of route){
    const yaw=Math.atan2(-(x-pose.x),-(z-pose.z)),end={x,z,yaw};
    const turn=nav.sweep(pose,{...pose,yaw});assert(turn.ok,JSON.stringify({from:pose,turn:turn.blocked}));
    const step=nav.sweep(turn.pose,end);assert(step.ok,JSON.stringify({from:pose,to:end,blocked:step.blocked,final:step.pose}));
    length+=Math.hypot(x-pose.x,z-pose.z);probes+=turn.steps+step.steps;minDepth=Math.min(minDepth,turn.minDepth,step.minDepth);minHeadroom=Math.min(minHeadroom,turn.minHeadroom,step.minHeadroom);pose=step.pose;
   }
   return{pose,length:+length.toFixed(1),probes,minDepth:+minDepth.toFixed(3),minHeadroom:+minHeadroom.toFixed(3)};
  }
  const outward=verifyLeg(berth,waypoints.slice(1));console.log('Marina to south estuary candidate route',JSON.stringify(outward));
  // Boat cannot enter the tight southern river underpass; reverse out and
  // return to the same dock without a teleport. Test both directions because
  // turning the whole hull has different clearance than a centerline polyline.
  const returnLeg=verifyLeg(outward.pose,waypoints.slice(0,-1).reverse());console.log('Estuary to marina return',JSON.stringify(returnLeg));
  assert.equal(returnLeg.pose.x,berth.x);assert.equal(returnLeg.pose.z,berth.z);
  // Independently query the physical low bridge's road-layer heights along the
  // real channel. If it has only half a metre headroom, boat mode must stop.
  const low=ORGANIC_CITY.roads.find(r=>r.id==='east-exit-ground-approach'),cross=low.path.points.filter(p=>terrain.waterAt(p.x,p.z)?.kind==='river').sort((a,b)=>Math.abs(a.x-216.45)-Math.abs(b.x-216.45))[0];
  const barrier={x:cross.x,z:cross.z,yaw:0};console.log('South low bridge clearance',JSON.stringify({point:barrier,water:terrain.waterAt(barrier.x,barrier.z),actualRoadLayers:m.cityLife.roadSurface.sampleLayers(barrier.x,barrier.z,true),status:nav.inspect(barrier)}));assert.equal(nav.inspect(barrier).why,'overhead','low bridge must not be penetrated');
  const stop=nav.sweep(outward.pose,{...barrier,yaw:Math.atan2(-(barrier.x-outward.pose.x),-(barrier.z-outward.pose.z))});assert(!stop.ok);assert.equal(stop.blocked.why,'overhead');assert(nav.inspect(stop.pose).ok,'last legal position must remain in water');
  console.log('Stop before lower east bridge',JSON.stringify(stop));
  const north=ORGANIC_CITY.roads.find(r=>r.id==='existing-downtown-north-bank-tie'),n=north.path.points.filter(p=>terrain.waterAt(p.x,p.z)?.kind==='river').sort((a,b)=>Math.abs(a.x-147)-Math.abs(b.x-147))[0],northCheck={x:n.x,z:n.z,yaw:0},nResult=nav.inspect(northCheck);
  console.log('North low bridge clearance',JSON.stringify({at:northCheck,layers:m.cityLife.roadSurface.sampleLayers(n.x,n.z,true),result:nResult}));assert(!nResult.ok);
  for(const bridge of [low,north]){
   const wet=bridge.path.points.filter(p=>terrain.waterAt(p.x,p.z)?.kind==='river'),open=wet.filter(p=>nav.inspect({x:p.x,z:p.z,yaw:0}).ok);
   console.log('Low bridge cross-section',JSON.stringify({road:bridge.id,wetSamples:wet.length,open:open.length}));
   assert(wet.length>15&&open.length===0,'low bridge must remain closed across wet cross-section');
  }

  const lake={x:-141,z:-67,yaw:Math.PI*.5};console.log('Separate Lakefront candidate',JSON.stringify({lake,status:nav.inspect(lake)}));
 }finally{m.dispose();textures.forEach(t=>t.dispose());logo.dispose()}
}finally{await server.close()}
