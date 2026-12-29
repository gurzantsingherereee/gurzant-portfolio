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

  await Promise.all([m.surveyedLamps.ready,m.greenery.city.ready]); 


  const {bazaarPropEnvelope,BAZAAR_PROP_EXTENTS}=await load('bazaar/layout');
  const props=m.cityDetails.interactionPoints.filter(p=>p.id?.startsWith('detail-prop-')),bad=[],overlap=(a,b)=>a.minX<b.maxX-.02&&a.maxX>b.minX+.02&&a.minZ<b.maxZ-.02&&a.maxZ>b.minZ+.02&&a.minY<b.maxY-.02&&a.maxY>b.minY+.02;
  let clearanceProbes=0;
  for(const p of props){const b=bazaarPropEnvelope({...p,y:p.y-BAZAAR_PROP_EXTENTS[p.model][0][1],scale:1}),ground=m.terrainProfile.heightAt(p.x,p.z),actual=m.colliders.find(o=>o.id===p.id);assert(actual,p.id+' missing actual collider');
   const hits=m.colliders.filter(q=>q!==actual&&overlap(q,b));
   const roads=[.03,.5,.97].flatMap(u=>[.03,.5,.97].map(v=>m.cityLife.roadSurface.sampleLayers(b.minX+(b.maxX-b.minX)*u,b.minZ+(b.maxZ-b.minZ)*v).some(h=>h.kind==='road'&&Math.abs(h.y-p.y)<.25))).filter(Boolean).length;clearanceProbes+=9;
   const trees=m.greenery.sites.filter(q=>q.x>b.minX-q.radius&&q.x<b.maxX+q.radius&&q.z>b.minZ-q.radius&&q.z<b.maxZ+q.radius);
   const levels=[p,...b.corners].map(q=>m.terrainProfile.heightAt(q.x,q.z));
   const wet=[p,...b.corners].some(q=>m.terrainProfile.waterAt(q.x,q.z,.35));
   if(hits.length||roads||trees.length||Math.abs(ground-b.minY)>.001||Math.max(...levels)-Math.min(...levels)>.121||wet)bad.push({p,ground,roads,wet,trees:trees.map(v=>v.id),hits:hits.map(q=>({id:q.id,kind:q.kind,b:[q.minX,q.maxX,q.minZ,q.maxZ,q.minY,q.maxY]}))});
  }
  let sightlineProbes=0;
  for(const c of m.cityDetails.campaignMounts){assert(c.eye,'campaign eye missing');const n=Math.max(1,Math.ceil(Math.hypot(c.x-c.eye.x,c.z-c.eye.z)/.15));for(let i=0;i<=n;i++){const x=c.eye.x+(c.x-c.eye.x)*i/n,z=c.eye.z+(c.z-c.eye.z)*i/n;
   assert(!props.some(p=>{const b=m.colliders.find(o=>o.id===p.id);return x>b.minX-.23&&x<b.maxX+.23&&z>b.minZ-.23&&z<b.maxZ+.23}),'district prop blocks actual campaign eye');sightlineProbes++;
  }}
  console.log(JSON.stringify({tier:tier?'Low':'High',props:props.length,clearanceProbes,byZone:Object.fromEntries([...new Set(props.map(p=>p.zone))].map(z=>[z,props.filter(p=>p.zone===z).length])),campaigns:m.cityDetails.campaignMounts.length,sightlineProbes,bad},null,2));
  assert.equal(props.length,20,'existing district furnishings must remain');assert.equal(bad.length,0,'actual district props not collision-free');assert.equal(m.cityDetails.campaignMounts.length,15,'campaign mounts changed');
 }finally{m.dispose()}
}finally{await server.close();textures.forEach(t=>t.dispose());logo.dispose()}
