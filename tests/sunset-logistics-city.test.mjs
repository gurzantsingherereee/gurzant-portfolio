import test from 'node:test';
import assert from 'node:assert/strict';
import {createOrganicTerrainProfile} from '../assets/drone/planning/organic-terrain.js';
import {ORGANIC_CITY} from '../assets/drone/planning/organic-plan.js';
import {createContinentalProfile} from '../assets/drone/planning/continental-terrain.js';
import {southeastGeographyCandidate} from '../assets/drone/southeast-geography-candidate.js';
import {sunsetPortCoord as coord,sunsetPortLocal as local} from '../assets/drone/sunset-port-geography.js';
import {planSunsetCargoHarbour} from '../assets/drone/sunset-cargo-harbour.js';
import {planSunsetLogisticsCity} from '../assets/drone/sunset-logistics-city-layout.js';
const profile=createContinentalProfile(createOrganicTerrainProfile(ORGANIC_CITY),{geography:southeastGeographyCandidate,sunsetPortDetail:true});
const port=planSunsetCargoHarbour(profile);
const debug=[],plan=planSunsetLogisticsCity(profile,port,{debug});
test('actual Phase A terrace, three exact road ties, original varied footprints, no national route claim',()=>{
 assert(plan,JSON.stringify(debug));const s=plan.stats;assert.equal(s.tieCount,3);assert.equal(s.publicRoadMetres,2160);assert.equal(s.privateRoadMetres,198);assert.equal(s.physicalRoadPaths,13);assert.equal(s.buildings,46);assert.equal(s.modelFamilies,10);assert.equal(s.workshops,2);assert.equal(s.truckBays,8);assert.equal(s.trees,41);assert(s.footways>=65);assert(s.maxGrade<.038&&s.minClearance>.074);assert(s.dryChecks>42000);
 assert.equal(port.stats.roadLength,2730);assert.equal(port.mapPaths.length,5);assert.equal(port.stats.berths,2);
 const keys=new Set(plan.solids.map(b=>b.id));assert.equal(keys.size,plan.solids.length);assert(plan.markers.every(m=>m.regional&&Number.isFinite(m.x)&&Number.isFinite(m.z)));
 for(const u of[-400,0,400])for(const dv of[-.001,0,.001,.1,2]){const q=coord(u,534+dv),a=plan.sample(q.x,q.z)||port.roadAt(q.x,q.z);assert.equal(a?.kind,'road');assert(Math.abs(a.y-(profile.heightAt(q.x,q.z)+.075))<.002);}
 for(const p of plan.placements){const q=coord(p.x,p.z);assert(plan.nearObstacles(q.x,q.z,.25).some(o=>o.kind==='urban-building'));assert(!port.nearObstacles(q.x,q.z,1).length);}
 let roads=0,walks=0;for(const line of plan.mapPaths)for(let i=1;i<line.length;i++)for(let j=0;j<=4;j++){const a=line[i-1],b=line[i],t=j/4,x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t,s=plan.sample(x,z)||port.roadAt(x,z);assert.equal(s?.kind,'road',JSON.stringify({x,z,s}));assert(!profile.waterAt(x,z,.3));roads++;}
 for(const line of plan.mapWalks)for(let i=1;i<line.length;i++){const a=line[i-1],b=line[i],n=Math.max(1,Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/.5));for(let j=0;j<=n;j++){const t=j/n,x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t,s=plan.sample(x,z);assert.equal(s?.kind,'sidewalk',JSON.stringify({x,z,s,line:line[0],i,j}));assert(!profile.waterAt(x,z,.3));walks++;}}
 // Authentic formerly built port roads/berths, previously measured terrain
 // and all distant geography are untouched. No land-sculpt override in B1.
 assert(!plan.reserve(...Object.values(coord(0,320))));assert(!plan.sample(...Object.values(coord(0,100))));
 console.log(JSON.stringify({roadChecks:roads,walkChecks:walks,...s,solids:plan.solids.length}));
});
import {advanceGroundRide,safeGroundSpawn} from '../assets/drone/manual-traffic.js';
import {advanceWalk,safeWalkSpawn,pedestrianClear} from '../assets/drone/pedestrian.js';
import {chooseRegionalTravelSurface} from '../assets/drone/regional-travel-surface.js';
test('actual vehicle and walking controllers reach the new connected street loop and canteen from Phase A',()=>{
 const surface=(x,z,expectedY)=>{const wet=profile.waterAt(x,z),g=wet?null:{y:profile.heightAt(x,z),kind:'ground',material:'grass'};return chooseRegionalTravelSurface(plan.sample(x,z)||port.roadAt(x,z)||port.floorAt(x,z),g,expectedY,{water:wet});};
 const near=(x,z,r=12)=>[...port.nearObstacles(x,z,r),...plan.nearObstacles(x,z,r)],nearest=p=>plan.nearestRoad(p)||port.nearestRoad(p);
 const corners=[[-420,210],[-420,524],[-417,530],[-401,530],[-400,536],[-400,645],[-397,650],[395,650],[400,645],[400,535],[398,530],[2,530],[0,536],[0,643]].map(p=>coord(...p));
 const a=corners[0],b=corners[1],r=safeGroundSpawn({...a,y:surface(a.x,a.z).y,yaw:Math.atan2(-(b.x-a.x),-(b.z-a.z)),exact:true},'car',{surfaceAt:surface});assert(r);
 let index=1,frames=0,collisions=0,metres=0,roadFrames=0;
 while(index<corners.length&&frames<18000){const p=corners[index],d=Math.hypot(p.x-r.x,p.z-r.z);if(d<1.9){index++;continue;}const want=Math.atan2(-(p.x-r.x),-(p.z-r.z)),angle=Math.atan2(Math.sin(want-r.yaw),Math.cos(want-r.yaw)),throttle=r.groundSpeed>(d<12?2.3:8)?-.23:Math.abs(angle)>.35?.25:.7,x=r.x,z=r.z;
  advanceGroundRide(r,{forward:throttle,turn:Math.max(-1,Math.min(1,angle*2.8))},1/30,{mode:'car',surfaceAt:surface,nearestRoad:nearest,staticBoxes:near(r.x,r.z,10),now:frames/30});frames++;metres+=Math.hypot(r.x-x,r.z-z);if(r.rideCollision)collisions++;if(surface(r.x,r.z)?.kind==='road')roadFrames++;
 }
 assert.equal(index,corners.length,JSON.stringify({index,r,frames,collisions}));assert.equal(collisions,0);assert(roadFrames/frames>.94);
 const foot=(x,z,o={})=>plan.sample(x,z,o)||port.floorAt(x,z,o)||surface(x,z,Number.isFinite(o.priorY)?o.priorY-.025:null);
 const start=coord(6,530),goals=[[6,535.2],[5.2,585],[5.2,590],[10,590],[22,590]].map(p=>coord(...p));
 const w=safeWalkSpawn({...start,y:surface(start.x,start.z).y,rideMode:'walk',yaw:Math.atan2(-(goals[0].x-start.x),-(goals[0].z-start.z))},near(start.x,start.z,8),foot);assert(w);let walkFrames=0,walkMetres=0;
 for(const p of goals){let n=0;while(Math.hypot(w.x-p.x,w.z-p.z)>.35&&n++<1200){w.yaw=Math.atan2(-(p.x-w.x),-(p.z-w.z));const x=w.x,z=w.z;advanceWalk(w,{forward:.8},.1,near(w.x,w.z,8),foot);walkFrames++;walkMetres+=Math.hypot(w.x-x,w.z-z);assert(pedestrianClear(w,near(w.x,w.z,8)));}assert(Math.hypot(w.x-p.x,w.z-p.z)<.5,JSON.stringify({p,w,n}));}
 console.log(JSON.stringify({vehicleMetres:metres,frames,roadFrames,collisions,walkMetres,walkFrames,allThreeTies:true,actualCanteenArrival:true}));
});
