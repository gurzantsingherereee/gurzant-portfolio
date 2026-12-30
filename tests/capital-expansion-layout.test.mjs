import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {createOrganicTerrain,createOrganicTerrainProfile} from '../assets/drone/planning/organic-terrain.js';
import {ORGANIC_CITY} from '../assets/drone/planning/organic-plan.js';
import {createContinentalProfile,createContinentalTerrain} from '../assets/drone/planning/continental-terrain.js';
import {createContinentalHighway} from '../assets/drone/continental-highway.js';
import {CAPITAL_EXPANSION_ZONE,createCapitalExpansion,planCapitalExpansion} from '../assets/drone/capital-expansion-layout.js';
import {createRoadSurfaceSampler} from '../assets/drone/vehicle-grounding.js';
import {advanceGroundRide,safeGroundSpawn} from '../assets/drone/manual-traffic.js';

test('North Quarter preserves old city, mounts two connected roads, reserves dry disjoint frontage',()=>{
 const scene=new T.Scene(),base=createOrganicTerrainProfile(ORGANIC_CITY),original=createOrganicTerrain(scene,ORGANIC_CITY,{profile:base,lite:true});
 const highway=createContinentalHighway(scene,{terrain:createContinentalProfile(base,{capitalGround:original.ground,capitalGrid:original.stats.grid}),groundMesh:original.ground});
 const expansion=createCapitalExpansion(scene,{highway});assert(expansion);
 assert.equal(expansion.paths.length,2);assert.equal(expansion.stats.connections,4);assert.equal(expansion.stats.oldConnections,2);
 assert(expansion.stats.roadLength>590&&expansion.stats.maxGrade<=.10500001);assert(expansion.stats.draws<=6);
 assert.equal(expansion.plots.length,27);assert.equal(expansion.zoneAt(CAPITAL_EXPANSION_ZONE.x,CAPITAL_EXPANSION_ZONE.z),CAPITAL_EXPANSION_ZONE);
 assert.equal(expansion.zoneAt(0,0),null);
 assert.equal(expansion.profile.heightAt(0,0),highway.profile.heightAt(0,0));assert.equal(expansion.profile.waterAt(0,0),highway.profile.waterAt(0,0));
 const blocked={...highway,profile:{...highway.profile,waterAt:(x,z,r)=>x>140&&x<156&&z<-1207?{kind:'lake',level:18}:highway.profile.waterAt(x,z,r)}};
 assert.equal(planCapitalExpansion(blocked),null,'reject a wet street instead of faking a crossing');
 for(const [i,p] of expansion.plots.entries()){
  const a=p.bounds;assert(expansion.developmentNear(p.x,p.z));assert(!expansion.localRoadNear(p.x,p.z,1));
  for(let x=a.minX;x<=a.maxX+.01;x+=2)for(let z=a.minZ;z<=a.maxZ+.01;z+=2){assert(!expansion.profile.waterAt(x,z,1));assert(!expansion.roadNear(x,z,2.7));assert(p.y>=expansion.profile.heightAt(x,z)-1e-5)}
  for(const q of expansion.plots.slice(i+1)){const b=q.bounds;assert(a.maxX+1<=b.minX||b.maxX+1<=a.minX||a.maxZ+1<=b.minZ||b.maxZ+1<=a.minZ,'lot overlap')}
 }
 const stream=createContinentalTerrain(scene,{profile:expansion.profile,tier:'low'}),sampler=createRoadSurfaceSampler(scene),ray=new T.Raycaster();
 const sample=(x,z,ground)=>{const expected=expansion.sample(x,z),actual=sampler.sampleLayers(x,z)[0];assert(expected&&actual,'missing physical paving '+x+','+z);assert(Math.abs(expected.y-actual.y)<.002,'render/physical mismatch');assert.equal(expected.kind,actual.kind);
  assert(!expansion.profile.waterAt(x,z,.1));ray.set(new T.Vector3(x,2000,z),new T.Vector3(0,-1,0));const floor=ray.intersectObjects(ground,false)[0];assert(floor,'missing physical terrain');assert(expected.y-floor.point.y>.02,'terrain piercing roadway');checks++;minClearance=Math.min(minClearance,expected.y-floor.point.y)};
 const groundAt=p=>{stream.update(p);scene.updateMatrixWorld(true);const o=[];stream.root.traverse(q=>{if(q.isMesh&&q.name==='Continental terrain (sampled physical floor)')o.push(q)});return o};
 let checks=0,minClearance=Infinity;
 for(const path of expansion.paths)for(const p of path.filter((_,i)=>i%3===0)){const ground=groundAt(p);for(const off of [-4.5,-3.1,0,3.1,4.5]){const x=p.x+p.dz*off,z=p.z-p.dx*off;if(!expansion.sample(x,z)){assert(Math.abs(off)>3.4,'missing road');continue}sample(x,z,ground)}}
 for(const a of expansion.aprons){const ground=groundAt(a.center);for(const radius of [0,1.5,3,4.5,6.1])for(let i=0;i<24;i++){const t=i*Math.PI/12;sample(a.x+Math.cos(t)*radius,a.z+Math.sin(t)*radius,ground)}}
 // All old connector geometry is still driveable and never replaced by
 // lot shapes. Junction overlap is limited to flush millimetre/apron grades.
 for(const path of highway.mapPaths)for(const p of path.filter((_,i)=>i%5===0)){
  const prior=highway.sample(p.x,p.z),next=expansion.sample(p.x,p.z);assert(prior&&next);assert(Math.abs(prior.y-next.y)<.10)
 }
 assert(checks>=900);assert(minClearance>.02);
 const surfaceAt=(x,z)=>expansion.sample(x,z),arc=(cx,cz,r,first,last)=>Array.from({length:14},(_,i)=>{const a=first+(last-first)*i/13;return {x:cx+Math.cos(a)*r,z:cz+Math.sin(a)*r,slow:true}});
 function drive(start,targets){
  let s=safeGroundSpawn({...start,y:surfaceAt(start.x,start.z).y,exact:true},'car',{surfaceAt});assert(s);let now=0,n=0,hits=0,distance=0;
  while(now<220&&n<targets.length){const q=targets[n],dist=Math.hypot(q.x-s.x,q.z-s.z);if(dist<1.4){n++;continue}const yaw=Math.atan2(-(q.x-s.x),-(q.z-s.z)),angle=Math.atan2(Math.sin(yaw-s.yaw),Math.cos(yaw-s.yaw)),old={x:s.x,z:s.z};const throttle=q.slow?(s.groundSpeed>2.8?-.25:.43):Math.abs(angle)>.32?.45:1;advanceGroundRide(s,{forward:throttle,turn:Math.max(-1,Math.min(1,angle*2.8))},1/60,{mode:'car',surfaceAt,nearestRoad:p=>expansion.nearestRoad(p),now});now+=1/60;distance+=Math.hypot(s.x-old.x,s.z-old.z);if(s.rideCollision)hits++;}
  assert.equal(n,targets.length,'drive did not reach all waypoints');assert.equal(hits,0);return {seconds:now,waypoints:n,distance,collisions:hits}
 }
 const perimeter=expansion.paths[0],cross=expansion.paths[1];
 const loopDrive=drive({x:32,z:-1231,yaw:Math.PI},[{x:32,z:-1222,slow:true},...arc(37,-1219,5,Math.PI,Math.PI/2),...perimeter.filter(p=>p.d>6&&p.d<perimeter.at(-1).d-6),...arc(37,-1101,5,-Math.PI/2,-Math.PI),{x:32,z:-1083,slow:true}]);
 const crossDrive=drive({x:112,z:-1214,yaw:-Math.PI/2},[{x:124,z:-1214,slow:true},...arc(127,-1209,5,-Math.PI/2,0),...cross.filter(p=>p.d>6&&p.d<cross.at(-1).d-6),...arc(127,-1111,5,0,Math.PI/2),{x:110,z:-1106,slow:true}]);
 console.log(JSON.stringify({northQuarter:{...expansion.stats,checks,minClearance,loopDrive,crossDrive}}));
 stream.dispose();expansion.dispose();highway.dispose();original.dispose();
});
