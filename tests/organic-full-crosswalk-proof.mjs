/* Full city crossing proof: actual loaded geometry, walk collision and furniture. */
import assert from 'node:assert/strict';import fs from 'node:fs/promises';import * as T from 'three';import {createServer} from 'vite';import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';
installGLTFTestTransport();function canvas(){const gradient=()=>({addColorStop(){}}),ctx={createImageData(w,h){return{data:new Uint8ClampedArray(w*h*4)}},createRadialGradient:gradient,createLinearGradient:gradient,measureText(s){return{width:String(s).length*12}}};return{width:512,height:512,getContext:()=>new Proxy(ctx,{get:(o,k)=>k in o?o[k]:()=>{}})}}globalThis.document={createElement(tag){if(tag==='canvas')return canvas();if(tag==='video')return{play:async()=>{},pause(){},removeAttribute(){},load(){},addEventListener(){},removeEventListener(){}};return{}},createElementNS(){return{addEventListener(){},removeEventListener(){},set src(v){this._src=v},get src(){return this._src}}}};
const server=await createServer({configFile:false,logLevel:'error',server:{middlewareMode:true,hmr:false,watch:null},appType:'custom'});const load=n=>server.ssrLoadModule('/assets/drone/'+n+'.js');
const [{buildScene},{projects},{LAUNCH,DISTRICTS,CONTACT},{resolvePedestrianFloor,prepareWalkObstacles,safeWalkSpawn,advanceWalk,pedestrianClear,bazaarPropBounds},{ORGANIC_CITY},{METRO_STATIONS,METRO_SURFACE},{organicSample}]=await Promise.all(['scene','projects','flight','pedestrian','planning/organic-plan','metro-network','planning/organic-roads'].map(load));
const textures=new Map(projects.filter(p=>p.image).map(p=>[p.id,new T.Texture({width:600,height:480})])),logo=new T.Texture({width:193,height:184});
const tier=process.argv.includes('--high')?false:true;
try{
 const m=buildScene(null,textures,logo,tier,{deferHDR:true});
 try{
  let clock=0;for(const zone of [LAUNCH,...DISTRICTS,CONTACT]){m.camera.position.set(zone.x,11,zone.z+5);for(let i=0;i<3;i++)m.update({x:zone.x,y:10,z:zone.z},clock+=.15,m.camera);}
  await Promise.all([m.infill.ready,m.avenue.ready,m.streetDetails.ready]);for(const zone of [DISTRICTS[0],DISTRICTS.find(d=>d.id==='tech')]){for(let i=0;i<3;i++)m.update({x:zone.x,y:10,z:zone.z},clock+=.15,m.camera);}
  const sampler=m.cityLife.roadSurface,floor=(x,z,opts)=>resolvePedestrianFloor(x,z,opts,{terrain:m.terrainProfile,roadSurface:sampler,authoredSurface:m.walkSurface}),obs=[...prepareWalkObstacles(m.colliders),...bazaarPropBounds];
  let passed=0,overlap=0;const failures=[],stats=m.transport.stats;
  for(const c of stats.crosswalks){const r=ORGANIC_CITY.roads.find(q=>q.id===c.id),q=organicSample(r,c.d),S=r.kind==='arterial'?1.85:r.kind==='collector'?1.5:1.12,o=q.width/2+.10+S*.6;
   // Real scene can contain authored district paths and metro approach strips
   // beyond generated transport. Verify no same-grade layer overlays the zebra.
   for(let d=c.d-.75;d<c.d+.75;d+=.25){const p=organicSample(r,d);for(let v=-p.width/2+.2;v<p.width/2-.2;v+=.25){const layers=sampler.sampleLayers(p.x+p.dz*v,p.z-p.dx*v,true);if(layers.some(h=>h.kind==='sidewalk'&&Math.abs(h.y-p.y)<.25))overlap++;}}
   for(const dir of [-1,1]){const point=v=>({x:q.x+q.dz*v,z:q.z-q.dx*v}),a=point(-dir*o),b=point(dir*o),f=floor(a.x,a.z,{priorY:q.y+.14});if(!f){failures.push({id:c.id,dir,reason:'no start surface'});continue}
    const state={...a,y:f.y+.025,vx:0,vz:0,yaw:Math.atan2(-(b.x-a.x),-(b.z-a.z)),walking:true,rideMode:'walk'};
    for(let i=0;i<260&&Math.hypot(state.x-b.x,state.z-b.z)>.16;i++){const d=Math.hypot(state.x-b.x,state.z-b.z);advanceWalk(state,{forward:Math.min(1,d/.17)},.045,obs,floor)}
    if(Math.hypot(state.x-b.x,state.z-b.z)>.20){const blockers=obs.filter(v=>state.x>v.minX-.5&&state.x<v.maxX+.5&&state.z>v.minZ-.5&&state.z<v.maxZ+.5&&state.y+1.72>v.minY&&state.y< v.maxY);failures.push({id:c.id,dir,reason:'blocked',end:[state.x,state.y,state.z],goal:b,blockers:blockers.map(v=>({id:v.id,kind:v.kind,minX:v.minX,maxX:v.maxX,minZ:v.minZ,maxZ:v.maxZ,minY:v.minY,maxY:v.maxY})).slice(0,3)});}
    else passed++;
   }
  }
  // Verify the actual retained asphalt (not the procedural approximation)
  // is available under both wheel contacts without a raised pavement lip.
  let bazaarTieBusContacts=0;
  for(const [x,z] of [[1.575,-89.652],[-1.575,-90.091]]){
   const layers=sampler.sampleLayers(x,z,true);
   assert(layers.some(v=>v.kind==='road'&&Math.abs(v.y-.004)<.02),'retained Bazaar asphalt missing under bus contact');
   assert(!layers.some(v=>v.kind==='sidewalk'&&Math.abs(v.y-.004)<.23),'raised sidewalk overlaps retained Bazaar bus track');
   bazaarTieBusContacts++;
  }
  console.log(JSON.stringify({tier: tier?'Low':'High',crossings:stats.crosswalks.length,passed,overlap,failures,bazaarTieBusContacts},null,2));
  assert.equal(overlap,0,'full scene registered raised sidewalk over zebra');assert.equal(failures.length,0,'real full-scene crossing routes blocked');
 }finally{m.dispose()}
}finally{await server.close();textures.forEach(t=>t.dispose());logo.dispose()}
