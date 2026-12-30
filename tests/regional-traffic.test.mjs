import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {installGLTFTestTransport} from './drone-gltf-fetch.mjs';
import {createOrganicTerrainProfile} from '../assets/drone/planning/organic-terrain.js';
import {ORGANIC_CITY} from '../assets/drone/planning/organic-plan.js';
import {createContinentalProfile} from '../assets/drone/planning/continental-terrain.js';
import {createContinentalHighway} from '../assets/drone/continental-highway.js';
import {createCapitalNetwork} from '../assets/drone/capital-network.js';
import {createRegionalTraffic,planRegionalTraffic,REGIONAL_TRAFFIC_BUDGETS} from '../assets/drone/regional-traffic.js';
import {createRoadSurfaceSampler} from '../assets/drone/vehicle-grounding.js';
import {createFleetVisuals} from '../assets/drone/vehicle-assets.js';
import {advanceGroundRide} from '../assets/drone/manual-traffic.js';
installGLTFTestTransport();
const scene=new T.Scene(),base=createContinentalProfile(createOrganicTerrainProfile(ORGANIC_CITY)),highway=createContinentalHighway(scene,{terrain:base}),capitalExpansion=createCapitalNetwork(scene,{highway});
const sampler=createRoadSurfaceSampler(scene),sample=capitalExpansion.sample,insideCity=(x,z)=>z>-600;
const routes=planRegionalTraffic({highway,capitalExpansion,sample});
const overlap=(a,b)=>a.minX<b.maxX&&a.maxX>b.minX&&a.minZ<b.maxZ&&a.maxZ>b.minZ&&a.minY<b.maxY&&a.maxY>b.minY;
await test('real network directional lanes survey three visible fleet sizes and close loops, including both east junctions',()=>{
 assert.equal(routes.length,12);assert.equal(routes.filter(r=>r.closed).length,10);
 assert(routes.every(r=>r.variants.length===3));assert(routes.every(r=>r.points.length>100));
 let count=0,max=0;
 for(const route of routes)for(const q of route.points){
  const road=sample(q.x,q.z);assert.equal(road?.kind,'road',route.id+' '+q.x+','+q.z);
  const y=sampler.sample(q.x,q.z,road.y);assert(Number.isFinite(y));max=Math.max(max,Math.abs(y-road.y));count++;
 }
 assert(max<.005);
 for(const route of routes.filter(r=>r.id.includes('through'))){
  // Exact left-hand orientation measured against surveyed centreline near
  // the single northern connector, both opposing lanes.
  const q=route.points[Math.floor(route.points.length*.5)];
  const p=highway.sections.reduce((a,b)=>Math.hypot(a.x-q.x,a.z-q.z)<Math.hypot(b.x-q.x,b.z-q.z)?a:b);
  const left=(q.x-p.x)*p.dz-(q.z-p.z)*p.dx;
  assert(Math.sign(left)===route.dir);assert(Math.abs(Math.abs(left)-1.5)<.11);
 }
 console.log(JSON.stringify({routes:routes.length,totalDirectionalMetres:routes.reduce((n,r)=>n+r.length,0),routeProbes:routes.reduce((n,r)=>n+r.probes,0),actualCentreMeshSamples:count,maxYDelta:max}));
});
await test('runtime cooperative survey, actual moving poses across three playable areas, never overlap traffic, budgets and exit',async()=>{
 const layer=createRegionalTraffic(scene,{highway,capitalExpansion,sample,tier:'high',insideCity});
 assert.equal(layer.routes.length,0);layer.update({x:0,y:2,z:0},0);assert.equal(layer.stats.active,0);assert.equal(layer.routes.length,0);
 let time=0,actual=0,pairChecks=0,peak=0;const seen=new Set(),p=(x,z)=>({x,z,y:sample(x,z).y+3,rideMode:'drone'});
 for(const anchor of [p(highway.sections.find(q=>q.z< -900).x,highway.sections.find(q=>q.z< -900).z),p(132,-1160),p(336,-1160)]){
  // The exact physical survey is intentionally split over small update
  // budgets. Continue until validated and visible vehicles propagate.
  for(let i=0;i<780;i++){
   layer.update(anchor,time+=1/24,{heightAboveGround:3});
   const actors=layer.snapshot();peak=Math.max(peak,actors.length);
   for(let j=0;j<actors.length;j++){const a=actors[j];seen.add(a.route.split(':')[0]);const y=sampler.sample(a.pose.x,a.pose.z,a.pose.roadY);assert(Number.isFinite(y));assert(Math.abs(y-a.pose.roadY)<.005);assert(a.pose.contact);assert(!insideCity(a.pose.x,a.pose.z));actual++;
    for(const b of actors.slice(j+1)){assert(!overlap(a.box,b.box),a.id+' vs '+b.id);pairChecks++}
   }
   assert(actors.length<=8);
  }
 }
 assert(seen.has('east-gardens-circuit')||seen.has('east-gardens-cross-circuit'));assert(seen.has('north-quarter-circuit')||seen.has('north-quarter-cross-circuit'));assert(seen.has('scenic-connector-circuit')||seen.has('northern-through-lanes'));
 const east=p(336,-1160);layer.update(east,time+=.2,{quality:'low',heightAboveGround:3});assert(layer.stats.active<=REGIONAL_TRAFFIC_BUDGETS.low.count);
 layer.update(east,time+=.2,{quality:'low',heightAboveGround:200});assert.equal(layer.stats.active,0);assert.equal(layer.obstacles(east).length,0);
 layer.dispose();assert.equal(layer.root.parent,null);
 console.log(JSON.stringify({movingSamples:actual,pairChecks,peak,servicedRoutes:[...seen]}));
});
await test('real original GLB rendered mesh requests, player stops traffic, physical box fits near model, reset clears',async()=>{
 let source,loadRequests=0;
 const load=()=>source??=(async()=>{loadRequests++;const b=await fs.readFile(new URL('../assets/drone/vehicles/generic-fleet.glb',import.meta.url));return (await new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')).scene})();
 const layer=createRegionalTraffic(scene,{highway,capitalExpansion,sample,tier:'high',insideCity,visualFactory:()=>createFleetVisuals({load})});
 let time=0,p={x:336,z:-1160,y:sample(336,-1160).y+.05,rideMode:'walk'};
 for(let i=0;i<1200&&(!layer.stats.active||layer.routes.length<12);i++)layer.update(p,time+=1/24,{heightAboveGround:0});
 assert(layer.stats.active>0);
 for(let i=0;i<240;i++)layer.update(p,time+=1/24,{heightAboveGround:0});
 let a=layer.snapshot().reduce((a,b)=>Math.hypot(a.pose.x-p.x,a.pose.z-p.z)<Math.hypot(b.pose.x-p.x,b.pose.z-p.z)?a:b);
 // Walk in front of a moving car but already clear of its oriented bounds.
 p={x:a.pose.x-Math.sin(a.pose.yaw)*6,z:a.pose.z-Math.cos(a.pose.yaw)*6,rideMode:'walk'};p.y=sample(p.x,p.z)?.y??a.pose.y;
 let stopped=false;for(let i=0;i<180;i++){
  layer.update(p,time+=1/30,{heightAboveGround:0});
  const live=layer.snapshot().find(b=>b.id===a.id);assert(live);stopped ||= live.speed===0;
  assert(!overlap(live.box,{minX:p.x-.3,maxX:p.x+.3,minZ:p.z-.3,maxZ:p.z+.3,minY:p.y,maxY:p.y+1.7}));
  if(i%10===0)await new Promise(r=>setTimeout(r,5));
 }
 assert(stopped);assert(loadRequests===1);assert(layer.stats.real>0);
 let actualMeshes=0;
 for(const obj of layer.root.children){const real=obj.children.find(o=>o.name.startsWith('original-vehicle'));if(!real)continue;real.traverse(o=>{if(o.isMesh)actualMeshes++})}
 assert(actualMeshes>8);assert(layer.obstacles(p,60).length>0);
 // Exercise the same manual controller the user drives, with real direct
 // dynamic traffic (not a duplicate static hull).
 const target=layer.snapshot().find(v=>v.id===a.id);assert(target);
 const player={x:p.x,z:p.z,y:p.y+.1,yaw:target.pose.yaw+Math.PI,groundKind:'road',groundMaterial:'asphalt',groundSpeed:0,vx:0,vz:0};
 let impact=null;
 for(let i=0;i<180&&!impact;i++)advanceGroundRide(player,{forward:1,turn:0},1/30,{mode:'car',surfaceAt:(x,z)=>sample(x,z),traffic:layer.trafficNear(player),now:time+i/30,onImpact:e=>{impact=e;layer.impactTraffic(e.other?.id,e.npcSide,e.impact)}});
 assert(impact?.other?.id);assert(player.rideDamage.total>0);assert.equal(player.groundSpeed,0);
 const struck=layer.snapshot().find(v=>v.id===impact.other.id);assert(struck.damage.total>0);assert.equal(struck.speed,0);
 const impactedObj=layer.root.children.find(o=>Math.hypot(o.position.x-struck.pose.x,o.position.z-struck.pose.z)<.005);
 assert(impactedObj.getObjectByName('original-impact-scuffs'));console.log(JSON.stringify({actualManualImpact:impact.impact,playerDamage:player.rideDamage.total,otherDamage:struck.damage.total}));
 layer.update({x:0,y:4,z:0},time+=.1,{heightAboveGround:0});assert.equal(layer.stats.active,0);assert.equal(layer.root.children.length,0);layer.dispose();
 console.log(JSON.stringify({stopped,actualMeshes,loadRequests}));
});
capitalExpansion.dispose();highway.dispose();
