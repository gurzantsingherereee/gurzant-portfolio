// Actual Three.js generated road triangles, actual obstacle boxes, actual player
// controller. A closed-loop driver emits normal throttle/turn input each tick,
// never overwrites the player's pose along the route. No GPU/iPhone claim.
import fs from 'node:fs';import assert from 'node:assert/strict';import {gunzipSync} from 'node:zlib';import * as T from 'three';
import {ORGANIC_CITY,organicWidthAt} from '../assets/drone/planning/organic-plan.js';
import {createOrganicTerrainProfile} from '../assets/drone/planning/organic-terrain.js';
import {createOrganicRoads} from '../assets/drone/planning/organic-roads.js';
import {createOrganicBusBays} from '../assets/drone/organic-bus-bays.js';
import {buildOrganicLaneNetwork,sampleLane} from '../assets/drone/planning/organic-lane-network.js';
import {createRoadSurfaceSampler} from '../assets/drone/vehicle-grounding.js';
import {advanceGroundRide,resolveGroundRideSurface,safeGroundSpawn,makeGroundColliderIndex} from '../assets/drone/manual-traffic.js';
import busData from '../assets/drone/planning/organic-bus-bay-data.json' with {type:'json'};
import {LIMITS} from '../assets/drone/flight.js';
const physics=process.argv.includes('--rapier')?await (await import('../assets/drone/rapier-collision.js')).createRapierCollisionAdapter():null;
const terrain=createOrganicTerrainProfile(ORGANIC_CITY),safe=p=>{const w=terrain.waterAt(p.x,p.z);return!w||p.y>=w.level+.42};
const cache=JSON.parse(gunzipSync(fs.readFileSync(new URL('../assets/drone/planning/organic-lane-cache-data.json.gz',import.meta.url))));
const net=buildOrganicLaneNetwork(ORGANIC_CITY,{widthAt:organicWidthAt,busBays:busData.busBays,isPaved:safe,cacheValidation:terrain.cfg,cache});
const mats=Object.fromEntries(['asphalt','concrete','stone','white','steel','yellow'].map(k=>[k,new T.MeshStandardMaterial()])),scene=new T.Scene(),boxes=[];
const roads=createOrganicRoads(scene,ORGANIC_CITY,mats,boxes,{lite:true,busBays:busData.busBays,terrain});const bays=createOrganicBusBays(scene,busData.busBays,{asphalt:mats.asphalt,paving:mats.concrete});const sampler=createRoadSurfaceSampler(scene);
const surfaceAt=(x,z,y)=>resolveGroundRideSurface(x,z,y,{surface:sampler,terrain,bounds:LIMITS});const index=makeGroundColliderIndex();index.sync(boxes);
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
function run(lane,mode){const start=sampleLane(lane.path,2.5),s=safeGroundSpawn({...start,exact:true},mode,{surfaceAt,staticBoxes:[...index.nearby(start,12)]});if(!s)return{error:'spawn',lane:lane.id,mode,start};let along=2.5,progress=along,stalled=0,notices={},maxY=s.y,minY=s.y;
 const goal=lane.path.length-2.5;
 for(let i=0;i<Math.ceil(goal*160+400)&&along<goal;i++){
  // nearest forward path sample, bounded search, look-ahead steering to physically track the curve
  let best=Infinity;for(let d=Math.max(0,along-1.5);d<=Math.min(lane.path.length,along+3);d+=.15){const p=sampleLane(lane.path,d),dist=Math.hypot(p.x-s.x,p.z-s.z);if(dist<best){best=dist;progress=d;}}
  along=Math.max(along,progress);const aim=sampleLane(lane.path,Math.min(lane.path.length,along+2.8)),want=Math.atan2(s.x-aim.x,s.z-aim.z),err=wrap(want-s.yaw),prev={x:s.x,z:s.z};
  advanceGroundRide(s,{forward:.55,turn:Math.max(-1,Math.min(1,err*2.8))},.08,{mode,physics,surfaceAt,nearestRoad:()=>({distance:0,yaw:s.yaw,lane}),staticBoxes:[...index.nearby(s,12)],onRule:c=>notices[c]=(notices[c]||0)+1,onImpact:e=>{console.error('impact',lane.id,mode,e.wall,e.player)}});
  maxY=Math.max(maxY,s.y);minY=Math.min(minY,s.y);if(Math.hypot(prev.x-s.x,prev.z-s.z)<.002)stalled++;else stalled=0;
  if(stalled>100)return{error:'stuck',lane:lane.id,mode,along,goal,state:s,notices,nearest:best};
 }
 return{lane:lane.id,mode,along:+along.toFixed(1),goal:+goal.toFixed(1),rise:+(maxY-minY).toFixed(2),notices,ok:along>=goal};}
const routes=['organic-downtown-west-ramp','existing-downtown-flyover-east-ramp','east-access-north','east-access-south','north-access-east','west-access-south','south-access-west','existing-downtown-river-bridge','ring-east'];
let report=[];for(const id of routes){const lanes=net.lanes.filter(l=>l.roadId===id&&l.path.length>10).sort((a,b)=>b.path.length-a.path.length);const picks=[lanes.find(x=>x.direction===1),lanes.find(x=>x.direction===-1)].filter(Boolean);for(const lane of picks)for(const mode of ['car','bike','cycle'])report.push(run(lane,mode));}
console.log(JSON.stringify(report,null,2));assert(report.length>=48);assert(report.every(r=>r.ok),'real continuous route failure');roads.dispose();bays.dispose();if(physics){console.log('Actual Rapier route statistics',JSON.stringify(physics.stats));assert(physics.stats.queries>100);physics.dispose();}
