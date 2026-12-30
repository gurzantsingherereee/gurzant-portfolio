// Real streamed near mesh proof for six named shore waypoints and navigation
// beyond the initially published Woodland bank's arbitrary survey rectangle.
import assert from 'node:assert/strict';import * as T from 'three';
import {createContinentalTerrain,createContinentalProfile} from '../assets/drone/planning/continental-terrain.js';
import {createOrganicTerrainProfile} from '../assets/drone/planning/organic-terrain.js';
import {ORGANIC_CITY} from '../assets/drone/planning/organic-plan.js';
import {REGIONAL_SWIM_SITES,WOODLAND_SWIM_SITE,regionalSwimDestinations,createRegionalSwimNavigation,regionalPhysicalWaterAt,regionalSwimLabel,atWoodlandSwimSite} from '../assets/drone/regional-swim-site.js';
const grad=()=>({addColorStop(){}}),ctx=new Proxy({createImageData(w,h){return{data:new Uint8ClampedArray(w*h*4)}},createRadialGradient:grad,createLinearGradient:grad,measureText:t=>({width:t.length*12})},{get:(o,k)=>k in o?o[k]:()=>{}});
globalThis.document={createElement:()=>({width:512,height:512,getContext:()=>ctx})};
const profile=createContinentalProfile(createOrganicTerrainProfile(ORGANIC_CITY)),scene=new T.Scene(),stream=createContinentalTerrain(scene,{profile,tier:'low'});
const destinations=regionalSwimDestinations(profile);assert.equal(destinations.length,6);
const ray=new T.Raycaster(),down=new T.Vector3(0,-1,0),floors=[],waters=[];let token=0;const results=[];
const nav=createRegionalSwimNavigation(stream,{walkFloor:profile.surfaceAt,boxes:(p,r)=>stream.nearObstacles(p.x,p.z,r+1)});
const fake={profile:{waterAt:()=>({kind:'sea',level:-.35}),heightAt:()=>-2},physicalTileAt:()=>({hasWater:true})};
assert.equal(regionalPhysicalWaterAt(fake,800,2500),null,'clipped old-ocean triangle is not regional swimmer water');
assert.equal(regionalPhysicalWaterAt({...fake,physicalTileAt:()=>null},4000,4000),null,'coarse/unloaded tile cannot become swimmer water');
function collect(){floors.length=waters.length=0;stream.root.traverse(o=>{if(o.name==='Continental terrain (sampled physical floor)')floors.push(o);if(o.name==='Continental water surface')waters.push(o)});scene.updateMatrixWorld(true)}
for(const site of destinations){
 const start={x:site.x,z:site.z,y:profile.heightAt(site.x,site.z)+.025,yaw:site.yaw};
 assert.equal(nav.entry(start),null,'unloaded bank cannot enter');
 stream.prepare(start,{frameToken:++token});stream.update(start,{frameToken:token});
 const s=nav.entry(start);assert(s,site.id+' real shoreline entry');assert.equal(s.waterKind,site.kind);const entry={...s};
 assert.equal(regionalSwimLabel(s),site.waterName);
 let probes=0,maxBedError=0,maxWaterError=0,deepest=0,minClearance=Infinity,cells=new Set();
 function verify(){
  assert(stream.physicalTileAt(s.x,s.z)?.hasWater);const q=nav.inspect(s);assert(q);collect();
  ray.set(new T.Vector3(s.x,s.waterline+30,s.z),down);
  const terrainHit=ray.intersectObjects(floors,false)[0],waterHit=ray.intersectObjects(waters,false)[0];
  assert(terrainHit&&waterHit,site.id+' rendered layers');
  maxBedError=Math.max(maxBedError,Math.abs(terrainHit.point.y-profile.heightAt(s.x,s.z)));
  maxWaterError=Math.max(maxWaterError,Math.abs(waterHit.point.y-s.waterline-.004));
  minClearance=Math.min(minClearance,s.y-terrainHit.point.y);assert(s.y>=terrainHit.point.y+.45-.001);
  assert(s.y<=Math.max(waterHit.point.y+.13,terrainHit.point.y+.45)+.06);
  deepest=Math.max(deepest,s.waterline-s.y);cells.add(Math.floor(s.x/280)+':'+Math.floor(s.z/280));probes++;
 }
 verify();const count=site.id===WOODLAND_SWIM_SITE.id?2500:1250;let outward=0,returned=0;
 const move=(forward,vertical)=>{const px=s.x,pz=s.z;assert(nav.step(s,{forward,vertical,boost:true},.1),site.id+' physically valid swept movement');return Math.hypot(s.x-px,s.z-pz)};
 for(let i=0;i<count;i++){if(i%20===0){stream.prepare(s,{frameToken:++token});stream.update(s,{frameToken:token});}outward+=move(1,-1);if(i%50===0)verify();}
 verify();assert.equal(nav.exit(s),null,'deep-water leaves no fake exit');
 if(site.id===WOODLAND_SWIM_SITE.id)assert(!atWoodlandSwimSite(s),'continuous route leaves original bounded survey rectangle');
 assert(outward>count*.219&&deepest>(site.kind==='sea'?1:1.5)&&cells.size>=2);
 for(let i=0;i<100;i++)nav.step(s,{vertical:1},.1);assert(s.y>=s.waterline);
 for(let i=0;i<count;i++){if(i%20===0){stream.prepare(s,{frameToken:++token});stream.update(s,{frameToken:token});}returned+=move(-1,1);if(i%50===0)verify();}
 verify();assert(Math.hypot(s.x-entry.x,s.z-entry.z)<.001);
 const exit=nav.exit(s);assert(exit);assert(!profile.waterAt(exit.x,exit.z,.34));assert(Math.abs(exit.y-profile.heightAt(exit.x,exit.z)-.025)<1e-6);
 assert(maxBedError<.001&&maxWaterError<.001);
 const result={id:site.id,kind:site.kind,outward,returned,deepest,physicalProbes:probes,maxBedError,maxWaterError,minClearance,tiles:cells.size};
 results.push(result);console.log(JSON.stringify(result));
}
console.log(JSON.stringify({sites:results.length,totalRouteMetres:results.reduce((s,q)=>s+q.outward+q.returned,0),physicalProbes:results.reduce((s,q)=>s+q.physicalProbes,0),nativeDeviceFPS:'not measured'}));stream.dispose();
