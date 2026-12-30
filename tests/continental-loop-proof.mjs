import assert from 'node:assert/strict';
import * as T from 'three';
import {createOrganicTerrain,createOrganicTerrainProfile} from '../assets/drone/planning/organic-terrain.js';
import {ORGANIC_CITY} from '../assets/drone/planning/organic-plan.js';
import {createContinentalProfile,createContinentalTerrain} from '../assets/drone/planning/continental-terrain.js';
import {createContinentalHighway} from '../assets/drone/continental-highway.js';
import {createRoadSurfaceSampler} from '../assets/drone/vehicle-grounding.js';
import {advanceGroundRide,safeGroundSpawn} from '../assets/drone/manual-traffic.js';
const base=createOrganicTerrainProfile(ORGANIC_CITY),scene=new T.Scene(),original=createOrganicTerrain(scene,ORGANIC_CITY,{profile:base,lite:true});
const highway=createContinentalHighway(scene,{terrain:createContinentalProfile(base,{capitalGround:original.ground,capitalGrid:original.stats.grid}),groundMesh:original.ground});
const {loop}=highway;assert(loop,'real northern loop must exist');
assert.equal(highway.mapPaths.length,2);assert.equal(loop.stats.connections,2);assert(loop.length>500);assert(loop.maxGrade<=.105000001);
const stream=createContinentalTerrain(scene,{profile:highway.profile,tier:'low'}),sampler=createRoadSurfaceSampler(scene),ray=new T.Raycaster();
let clearance=Infinity,samples=0,roadMatches=0,obstacleCount=0;
for(const p of loop.sections.filter((p,i)=>i%4===0)){
 stream.update(p);scene.updateMatrixWorld(true);
 const meshes=[];stream.root.traverse(o=>{if(o.isMesh&&o.name==='Continental terrain (sampled physical floor)')meshes.push(o)});
 for(const off of [-2.5,0,2.5]){
  const x=p.x+p.dz*off,z=p.z-p.dx*off,surface=highway.sample(x,z),draw=sampler.sampleLayers(x,z)[0];assert(surface&&draw,'road triangle missing at '+x+','+z);assert(Math.abs(surface.y-draw.y)<.00025);roadMatches++;
  ray.set(new T.Vector3(x,2000,z),new T.Vector3(0,-1,0));const hit=ray.intersectObjects(meshes,false)[0];assert(hit,'missing rendered ground');clearance=Math.min(clearance,surface.y-hit.point.y);assert(surface.y>hit.point.y+.02,'terrain pierces loop '+x+','+z+' '+(surface.y-hit.point.y));assert(!highway.profile.waterAt(x,z,.1));
  const obs=(stream.nearPlannedObstacles?.(x,z,3)??stream.nearObstacles(x,z,3)).filter(o=>highway.roadNear((o.minX+o.maxX)/2,(o.minZ+o.maxZ)/2,.5));obstacleCount=Math.max(obstacleCount,obs.length);samples++;
 }
}
// The independently mounted T-apron is also physically matched, not a visual decal.
stream.update(loop.center);scene.updateMatrixWorld(true);
const junctionGround=[];stream.root.traverse(o=>{if(o.isMesh&&o.name==='Continental terrain (sampled physical floor)')junctionGround.push(o)});
for(const radius of [0,2,4,6.7])for(let i=0;i<16;i++){
 const a=i*Math.PI/8,x=loop.center.x+Math.cos(a)*radius,z=loop.center.z+Math.sin(a)*radius,logical=highway.sample(x,z),draw=sampler.sampleLayers(x,z)[0];assert(logical&&draw);assert(Math.abs(logical.y-draw.y)<.00025);
 ray.set(new T.Vector3(x,2000,z),new T.Vector3(0,-1,0));const h=ray.intersectObjects(junctionGround,false)[0];assert(h&&h.point.y<draw.y-.02);clearance=Math.min(clearance,draw.y-h.point.y);samples++;roadMatches++;
}
assert.equal(obstacleCount,0);
// The exact old connector and extension overlap within the terminal apron.
// The loop returns to the old connector's actual triangles at its T-junction.
for(const [a,b] of [[highway.last,loop.start],[loop.target,loop.center]]){
 let prev=null;
 for(let i=0;i<=40;i++){const t=i/40,x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t,q=highway.sample(x,z);assert(q,'connection gap');if(prev!==null)assert(Math.abs(prev-q.y)<.10,'connection step');prev=q.y;}
}
// A real manual-traffic controller drives north from the connector, completes
// the full new loop, turns right through its T-junction, and returns north
// along the same connector to the initial approximate position.
const surfaceAt=(x,z,expected)=>highway.sample(x,z)??null;
const start=highway.sections.reduce((a,b)=>Math.abs(b.z+1190)<Math.abs(a.z+1190)?b:a),spawn=safeGroundSpawn({x:start.x,z:start.z,y:start.y,yaw:0,exact:true},'car',{surfaceAt});assert(spawn);
const targets=loop.sections.filter(p=>p.x>loop.center.x+5||p.z<loop.center.z-8||p.d<loop.length-15).slice();
while(targets.length&&Math.hypot(targets.at(-1).x-(loop.center.x+5),targets.at(-1).z-loop.center.z)<3)targets.pop();
const cz=loop.center.z-5,cx=loop.center.x+5;
for(let j=0;j<=12;j++){const a=Math.PI*.5+Math.PI*.5*j/12;targets.push({x:cx+5*Math.cos(a),z:cz+5*Math.sin(a)})}
targets.push(...highway.sections.filter(p=>p.z<loop.center.z-6&&p.z>-1198));
let s=spawn,now=0,target=0,collisions=0,distance=0,maxX=-Infinity;
while(now<260&&target<targets.length){
 const q=targets[target],dist=Math.hypot(q.x-s.x,q.z-s.z);
 if(dist<2.2){target++;continue;}
 const yaw=Math.atan2(-(q.x-s.x),-(q.z-s.z)),angle=Math.atan2(Math.sin(yaw-s.yaw),Math.cos(yaw-s.yaw)),old={x:s.x,z:s.z};
 const closeTurn=target>targets.length-highway.sections.filter(p=>p.z<loop.center.z-6&&p.z>-1198).length-17&&target<targets.length-highway.sections.filter(p=>p.z<loop.center.z-6&&p.z>-1198).length+3;
 let throttle=closeTurn?(s.groundSpeed>3.4?-.25:.42):Math.abs(angle)>.30?.45:1;
 advanceGroundRide(s,{forward:throttle,turn:Math.max(-1,Math.min(1,angle*2.8))},1/60,{mode:'car',surfaceAt,nearestRoad:p=>highway.nearestRoad(p),staticBoxes:highway.nearObstacles(s.x,s.z,18),now});now+=1/60;distance+=Math.hypot(s.x-old.x,s.z-old.z);maxX=Math.max(maxX,s.x);if(s.rideCollision)collisions++;
}
assert(target>targets.length-2&&s.z<-1190&&s.x<-99&&maxX>25,'car did not complete full connected circuit: '+JSON.stringify({s,target,total:targets.length,now,collisions,distance,maxX}));
assert.equal(collisions,0);
console.log(JSON.stringify({status:'PASS',loop:loop.stats,connector:highway.stats.length,roadMatches,samples,minClearance:clearance,obstacleCount,actualCar:{seconds:now,z:s.z,x:s.x,distance,collisions,maxX,target,total:targets.length},stream:stream.stats},null,2));
const roadside=highway.nearObstacles(-50,-1050,500);assert(roadside.length>=50&&highway.stats.finish.draws<=6);for(const b of roadside)for(const x of [b.minX,(b.minX+b.maxX)/2,b.maxX])for(const z of [b.minZ,(b.minZ+b.maxZ)/2,b.maxZ])assert(!highway.sample(x,z),'roadside prop footprint enters road '+b.id);console.log(JSON.stringify({roadside:highway.stats.finish,footprintChecks:roadside.length*9}));
stream.dispose();highway.dispose();original.dispose();
