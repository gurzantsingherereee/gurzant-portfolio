import assert from 'node:assert/strict';
import * as T from 'three';
import {createOrganicTerrain,createOrganicTerrainProfile} from '../assets/drone/planning/organic-terrain.js';
import {ORGANIC_CITY} from '../assets/drone/planning/organic-plan.js';
import {createContinentalProfile,createContinentalTerrain} from '../assets/drone/planning/continental-terrain.js';
import {createContinentalHighway} from '../assets/drone/continental-highway.js';
import {advanceGroundRide,safeGroundSpawn} from '../assets/drone/manual-traffic.js';
const base=createOrganicTerrainProfile(ORGANIC_CITY),scene=new T.Scene(),original=createOrganicTerrain(scene,ORGANIC_CITY,{profile:base,lite:true});
const road=createContinentalHighway(scene,{terrain:createContinentalProfile(base),groundMesh:original.ground});
const stream=createContinentalTerrain(scene,{profile:road.profile,tier:'low'}),ray=new T.Raycaster();
let minRoadClearance=Infinity,maxObstacle=0,outerSamples=0;
for(const p of road.sections.filter((p,i)=>i%8===0&&p.z<=-840)){
 stream.update(p);scene.updateMatrixWorld(true);
 const meshes=[];stream.root.traverse(o=>{if(o.isMesh&&o.name==='Continental terrain (sampled physical floor)')meshes.push(o)});
 for(const off of [-2.5,0,2.5]){
  const x=p.x+p.dz*off,z=p.z-p.dx*off,roadSurface=road.sample(x,z);assert(roadSurface);
  ray.set(new T.Vector3(x,2000,z),new T.Vector3(0,-1,0));const hit=ray.intersectObjects(meshes,false)[0];assert(hit,'missing rendered ground');
  minRoadClearance=Math.min(minRoadClearance,roadSurface.y-hit.point.y);
  assert(roadSurface.y>hit.point.y+.02,'new terrain pierces pavement: '+x+','+z);
  assert(!road.profile.waterAt(x,z,.1));
  const obs=stream.nearObstacles(x,z,2.7).filter(o=>road.roadNear((o.minX+o.maxX)/2,(o.minZ+o.maxZ)/2,.5));maxObstacle=Math.max(maxObstacle,obs.length);outerSamples++;
 }
}
const surfaceAt=(x,z,expectedY)=>road.sample(x,z)??null;
const start=road.sections[4],spawn=safeGroundSpawn({x:start.x,z:start.z,y:start.y,yaw:0,exact:true},'car',{surfaceAt});assert(spawn);
let s=spawn,now=0,target=5,collisions=0;
while(now<180&&target<road.sections.length-4){
 const q=road.sections[target],dist=Math.hypot(q.x-s.x,q.z-s.z);
 if(dist<3){target++;continue;}
 const yaw=Math.atan2(-(q.x-s.x),-(q.z-s.z)),angle=Math.atan2(Math.sin(yaw-s.yaw),Math.cos(yaw-s.yaw));
 advanceGroundRide(s,{forward:1,turn:Math.max(-1,Math.min(1,angle*2.5))},1/30,{mode:'car',surfaceAt,nearestRoad:p=>road.nearestRoad(p),staticBoxes:road.nearObstacles(s.x,s.z,18),now});now+=1/30;
 if(s.rideCollision)collisions++;
}
assert(s.z<-1180,'actual car cannot drive across streamed seam: '+JSON.stringify({s,target,now,collisions}));assert.equal(collisions,0);
console.log(JSON.stringify({status:'PASS',road:road.stats,outerSamples,minRoadClearance,maxObstacle,actualCar:{seconds:now,z:s.z,collisions},stream:stream.stats},null,2));
stream.dispose();road.dispose();original.dispose();
