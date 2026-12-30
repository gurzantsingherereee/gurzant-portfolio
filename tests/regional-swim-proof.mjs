// Physical streamed L1 lake route, not a fabricated atlas / world sea route.
// Test the same fixed geographic bank, nav and near-terrain mesh as world.js.
import assert from 'node:assert/strict';import * as T from 'three';
import {createContinentalTerrain,createContinentalProfile} from '../assets/drone/planning/continental-terrain.js';
import {createOrganicTerrainProfile} from '../assets/drone/planning/organic-terrain.js';
import {ORGANIC_CITY} from '../assets/drone/planning/organic-plan.js';
import {WOODLAND_SWIM_SITE,woodlandSwimDestination,createWoodlandSwimNavigation} from '../assets/drone/regional-swim-site.js';
const grad=()=>({addColorStop(){}}),ctx=new Proxy({createImageData(w,h){return{data:new Uint8ClampedArray(w*h*4)}},createRadialGradient:grad,createLinearGradient:grad,measureText:t=>({width:t.length*12})},{get:(o,k)=>k in o?o[k]:()=>{}});
globalThis.document={createElement:()=>({width:512,height:512,getContext:()=>ctx})};
const profile=createContinentalProfile(createOrganicTerrainProfile(ORGANIC_CITY)),scene=new T.Scene(),stream=createContinentalTerrain(scene,{profile,tier:'low'});
const start=woodlandSwimDestination(profile);assert(start);
const walk={x:start.x,z:start.z,y:profile.heightAt(start.x,start.z)+.025,yaw:0};let token=0;
const nav=createWoodlandSwimNavigation(stream,{walkFloor:profile.surfaceAt,boxes:(p,r)=>stream.nearObstacles(p.x,p.z,r+1)});
assert.equal(nav.entry(walk),null,'unloaded region cannot create ghost water');
stream.prepare(walk,{frameToken:++token});stream.update(walk,{frameToken:token});scene.updateMatrixWorld(true);
const s=nav.entry(walk);assert(s,'verified actual L1 bank entry');const entry={...s};assert(s.y>=s.waterline);
const ray=new T.Raycaster(),down=new T.Vector3(0,-1,0),floors=[],waters=[];
function collect(){floors.length=waters.length=0;stream.root.traverse(o=>{if(o.name==='Continental terrain (sampled physical floor)')floors.push(o);if(o.name==='Continental water surface')waters.push(o)});scene.updateMatrixWorld(true)}
let probes=0,maxBedError=0,maxWaterError=0,deepest=0,minClearance=Infinity,loadedCells=new Set();
function verify(){
 assert(stream.physicalTileAt(s.x,s.z)?.hasWater,'near L1 water mesh loaded');const q=nav.inspect(s);assert(q,'valid swim column');
 collect();ray.set(new T.Vector3(s.x,s.waterline+30,s.z),down);
 const terrainHit=ray.intersectObjects(floors,false)[0],waterHit=ray.intersectObjects(waters,false)[0];assert(terrainHit&&waterHit,'both actual physical layers intersect eye column');
 maxBedError=Math.max(maxBedError,Math.abs(terrainHit.point.y-profile.heightAt(s.x,s.z)));
 maxWaterError=Math.max(maxWaterError,Math.abs(waterHit.point.y-s.waterline-.004));
 minClearance=Math.min(minClearance,s.y-terrainHit.point.y);assert(s.y>=terrainHit.point.y+.45-.001);assert(s.y<=Math.max(waterHit.point.y+.13,terrainHit.point.y+.45)+.06);
 deepest=Math.max(deepest,s.waterline-s.y);loadedCells.add(Math.floor(s.x/280)+':'+Math.floor(s.z/280));probes++;
}
verify();let moved=0;
for(let i=0;i<1250;i++){if(i%20===0){stream.prepare(s,{frameToken:++token});stream.update(s,{frameToken:token});}const old=s.z;assert(nav.step(s,{forward:1,boost:true,vertical:-1},.1),'inward swim must not encounter imaginary obstacle');moved+=Math.abs(old-s.z);if(i%50===0)verify();}
verify();assert(moved>274&&deepest>1.5&&loadedCells.size>=2);assert.equal(nav.exit(s),null,'cannot leave from deep water');
for(let i=0;i<80;i++)nav.step(s,{vertical:1},.1);assert(s.y>=s.waterline);
for(let i=0;i<1250;i++){if(i%20===0){stream.prepare(s,{frameToken:++token});stream.update(s,{frameToken:token});}assert(nav.step(s,{forward:-1,boost:true,vertical:1},.1),'return swim should follow same physical path');if(i%50===0)verify()}
verify();assert(Math.hypot(s.x-entry.x,s.z-entry.z)<.001);
const exit=nav.exit(s);assert(exit,'actual bank exit');assert(!profile.waterAt(exit.x,exit.z,.34));assert(Math.abs(exit.y-profile.heightAt(exit.x,exit.z)-.025)<1e-6);
assert(maxBedError<.001&&maxWaterError<.001,'rendered mesh and physical sampler must agree');
console.log(JSON.stringify({site:WOODLAND_SWIM_SITE.id,entry,exit,movedOut:moved,returnDistance:moved,deepest,physicalMeshRayProbes:probes,maxBedError,maxWaterError,minClearance,cells:[...loadedCells],tileStats:stream.stats.scheduling,actualDeviceFPS:'not measured'}));stream.dispose();
