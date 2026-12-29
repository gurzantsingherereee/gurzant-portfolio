// Actual surveyed mountain ground + physical cabin approach, with the final
// original cabin helper (integrated separately). No synthetic flat site.
import assert from 'node:assert/strict';
import * as T from 'three';
import {createForestCabin} from '../assets/drone/forest-cabin.js';
import {createOrganicTerrainProfile} from '../assets/drone/planning/organic-terrain.js';
import graph from '../assets/drone/planning/organic-city-graph.json' with{type:'json'};
import {FOREST_CABIN_SITE,MOUNTAIN_ROADS,mountainClosestRoad} from '../assets/drone/planning/mountain-geography.js';
import {organicRoadRibbon} from '../assets/drone/planning/organic-roads.js';
import {createRoadSurfaceSampler} from '../assets/drone/vehicle-grounding.js';
import {advanceWalk,pedestrianClear,resolvePedestrianFloor} from '../assets/drone/pedestrian.js';
import {advanceGroundRide,resolveGroundRideSurface,safeGroundSpawn} from '../assets/drone/manual-traffic.js';
import {LIMITS} from '../assets/drone/flight.js';
const scene=new T.Scene(),terrain=createOrganicTerrainProfile(graph),site=FOREST_CABIN_SITE;
const road=MOUNTAIN_ROADS.find(r=>r.id==='mountain-cabin-drive'),g=organicRoadRibbon(road,0,road.path.length,{raise:.0385,depth:.055}),mat=new T.MeshStandardMaterial();
const asphalt=new T.Mesh(g,mat);asphalt.userData.trafficRoadSurface=true;scene.add(asphalt);
const surface=createRoadSurfaceSampler(scene);
for(const lite of [true,false]){
 const cabin=createForestCabin(scene,site,terrain,{lite});assert(cabin);
 const bounds=new T.Box3().setFromObject(cabin.root),floor=(x,z,opts={})=>resolvePedestrianFloor(x,z,opts,{terrain,roadSurface:surface,authoredSurface:cabin.walkSurface});
 assert(bounds.min.x>=site.minX&&bounds.max.x<=site.maxX&&bounds.min.z>=site.minZ&&bounds.max.z<=site.maxZ,'actual cabin exceeds surveyed dry site');
 for(let x=bounds.min.x;x<=bounds.max.x;x+=.4)for(let z=bounds.min.z;z<=bounds.max.z;z+=.4)assert(!terrain.waterAt(x,z),'cabin wet floor');
 const from={x:site.x,z:site.z+8.5,y:terrain.heightAt(site.x,site.z+8.5)+.025,yaw:0,vx:0,vz:0,walking:true};
 assert(pedestrianClear(from,cabin.solids));let steps=0;for(;steps<170;steps++){advanceWalk(from,{forward:1},.055,cabin.solids,floor);if(from.z<site.z+.15)break;}
 assert(from.z<site.z+.3,'actual mountain terrain blocks cabin entry: '+JSON.stringify(from));assert(Math.abs(from.y-site.y-.325)<.05);
 from.yaw=Math.PI;from.vx=from.vz=0;for(let n=0;n<170;n++){advanceWalk(from,{forward:1},.055,cabin.solids,floor);if(from.z>site.z+7.5)break;}assert(from.z>site.z+7.4,'actual mountain cabin exit blocked');
 // Use actual scenic driveway triangles, then physically steer onto the
 // gravel parking patch. This is not a spawn inside the cabin or a teleport.
 const query=(x,z,y)=>resolveGroundRideSurface(x,z,y,{surface,terrain,bounds:LIMITS});
 const pts=[{x:18,z:-403,y:7.3},...[...road.path.points].slice(1).filter(p=>p.x>8),{x:7.3,z:-403.15},{x:5.8,z:-404.05},{x:4.5,z:-405.7},{x:3.4,z:-407.1},{x:cabin.parking.x,z:cabin.parking.z}];
 const yaw=Math.atan2(-(pts[1].x-pts[0].x),-(pts[1].z-pts[0].z)),car=safeGroundSpawn({...pts[0],yaw,exact:true},'car',{surfaceAt:query,staticBoxes:cabin.solids});assert(car,'driveway spawn failed');
 let i=1,t=0,blocked=0;
 for(;t<850;t++){
  while(i<pts.length-1&&Math.hypot(car.x-pts[i].x,car.z-pts[i].z)<1.8)i++;
  const p=pts[i],d=Math.hypot(car.x-p.x,car.z-p.z);if(i>=pts.length-1&&d<1.10)break;
  const want=Math.atan2(-(p.x-car.x),-(p.z-car.z)),delta=Math.atan2(Math.sin(want-car.yaw),Math.cos(want-car.yaw));
  advanceGroundRide(car,{forward:Math.abs(delta)>.55?.31:.53,turn:Math.max(-1,Math.min(1,delta*2.9))},.08,{mode:'car',surfaceAt:query,nearestRoad:mountainClosestRoad,staticBoxes:cabin.solids,traffic:[],now:t*.08,onRule:k=>{if(k==='step'||k==='surface')blocked++;}});
 }
 assert(Math.hypot(car.x-cabin.parking.x,car.z-cabin.parking.z)<1.2,'car cannot reach surveyed cabin parking: '+JSON.stringify(car));assert(blocked===0);
 console.log(JSON.stringify({tier:lite?'low':'high',bounds:[bounds.min.toArray(),bounds.max.toArray()],walkEntryFrames:steps,exitPosition:[from.x,from.y,from.z],parking:[car.x,car.y,car.z],driveFrames:t,blocked}));
 cabin.dispose();
}
asphalt.removeFromParent();g.dispose();mat.dispose();assert.equal(scene.children.length,0);
