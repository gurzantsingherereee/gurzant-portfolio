// Actual approved AIR organic network and generated Three road triangles,
// actual static transport colliders plus real loaded Compact wheel contact.
// The module is not yet connected to the normal city or interactive UI.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {gunzipSync} from 'node:zlib';
import * as T from 'three';
import {ORGANIC_CITY,organicWidthAt} from '../assets/drone/planning/organic-plan.js';
import {createOrganicTerrainProfile} from '../assets/drone/planning/organic-terrain.js';
import {buildOrganicLaneNetwork,sampleLane,vehicleOverlap} from '../assets/drone/planning/organic-lane-network.js';
import {createOrganicRoads} from '../assets/drone/planning/organic-roads.js';
import {createOrganicBusBays} from '../assets/drone/organic-bus-bays.js';
import {createRoadSurfaceSampler,fitVehicleGrounding} from '../assets/drone/vehicle-grounding.js';
import {safeGroundSpawn,makeGroundColliderIndex} from '../assets/drone/manual-traffic.js';
import {createFictionalArcadePatrol} from '../assets/drone/fictional-arcade-patrol.js';
import busData from '../assets/drone/planning/organic-bus-bay-data.json' with {type:'json'};
import parcelData from '../assets/drone/planning/organic-architecture-data.json' with {type:'json'};
import backlotData from '../assets/drone/planning/organic-backlot-data.json' with {type:'json'};
import metroProtected from '../assets/drone/planning/metro-station-ground-protected.json' with {type:'json'};
const terrain=createOrganicTerrainProfile(ORGANIC_CITY,{plots:[...parcelData.lots,...backlotData.lots].map(l=>({...l.bounds,y:l.building.y})),protectedBounds:[...parcelData.fixed,...metroProtected]});
const cache=JSON.parse(gunzipSync(fs.readFileSync(new URL('../assets/drone/planning/organic-lane-cache-data.json.gz',import.meta.url))));
const net=buildOrganicLaneNetwork(ORGANIC_CITY,{widthAt:organicWidthAt,busBays:busData.busBays,isPaved:p=>{const w=terrain.waterAt(p.x,p.z);return !w||p.y>=w.level+.42},cacheValidation:terrain.cfg,cache});
const mats=Object.fromEntries(['asphalt','concrete','stone','white','steel','yellow'].map(k=>[k,new T.MeshStandardMaterial()])),scene=new T.Scene(),boxes=[];
const roads=createOrganicRoads(scene,ORGANIC_CITY,mats,boxes,{lite:true,busBays:busData.busBays,terrain}),bays=createOrganicBusBays(scene,busData.busBays,{asphalt:mats.asphalt,paving:mats.concrete});
const surface=createRoadSurfaceSampler(scene),index=makeGroundColliderIndex();
index.sync([...boxes,...parcelData.lots.map(l=>l.bounds),...backlotData.lots.map(l=>l.bounds),...parcelData.fixed,...metroProtected]);
const surfaceAt=(x,z,y)=>surface.sampleKind(x,z,y,false);
let accepted=0,rejected=0,largestResidual=0,allow=true;
const canOccupy=(pose)=>{
 const contact=fitVehicleGrounding(pose,'compact',true,surface);
 const safe=contact.contact&&safeGroundSpawn({...pose,exact:true},'car',{surfaceAt,staticBoxes:[...index.nearby(pose,10)]});
 if(!safe){rejected++;return false;}accepted++;largestResidual=Math.max(largestResidual,contact.residual);return true;
};
const candidates=net.lanes.filter(l=>l.spawnTypes.includes('compact')&&l.path.length>15&&!l.highway).map(l=>sampleLane(l.path,l.path.length/2)).filter(p=>Math.hypot(p.x,p.z)<105&&canOccupy(p)).sort((a,b)=>Math.hypot(a.x,a.z)-Math.hypot(b.x,b.z));
assert(candidates.length>5,'actual central roads with real physical support');
let a,s,player;
for(const p of candidates.slice(0,15)){
 a=createFictionalArcadePatrol(net,{canOccupy,canRespawn:q=>!!surfaceAt(q.x,q.z,q.y),allowTurn:()=>allow,canTag:()=>false});
 const attempt=a.start({fictionalConsent:true,shop:'music',player:p,safeCheckpoint:p,difficulty:3});
 if(attempt.ok){s=attempt.state;player=p;break;}
}
assert(s,'no feasible actual city patrol deployment');
let move=0,transitions=0,moved=new Map(),traveled=new Map(),maxDelta=0;
for(let i=0;i<190;i++){
 const prev=s;s=a.update(.2,{player});
 for(const v of s.patrols){
  const before=prev.patrols.find(o=>o.id===v.id),d=Math.hypot(v.pose.x-before.pose.x,v.pose.z-before.pose.z,v.pose.y-before.pose.y);
  maxDelta=Math.max(maxDelta,d);assert(d<=2.05,'no discontinuous arc transitions');move+=d;traveled.set(v.id,(traveled.get(v.id)||0)+d);
  if(v.arc!==before.arc){transitions++;moved.set(v.id,true);assert(net.allArcs.has(v.arc));}
  assert(net.paved(v.pose));assert(fitVehicleGrounding(v.pose,'compact',true,surface).contact,'actual wheel support lost');
  assert(!vehicleOverlap(v.pose,{...player,visible:true},v.shape,{w:.75,l:.75,h:1.8}));
  for(const other of s.patrols)if(other!==v)assert(!vehicleOverlap(v.pose,other.pose,v.shape,other.shape));
 }
}
assert(move>70&&transitions>2&&moved.size>0);assert(largestResidual<=.09);
const prior=s;allow=false;for(let i=0;i<12;i++)s=a.update(.2,{player,paused:true});assert.deepEqual(s,prior);
for(let i=0;i<50;i++)s=a.update(.2,{player});
assert.equal(s.outcome,'escape');assert.equal(s.patrols.length,0);
console.log(JSON.stringify({approvedRoads:net.roads.length,lanes:net.lanes.length,turns:net.turns.length,cache:net.cacheHit,roadTriangles:surface.count,acceptedOccupancies:accepted,rejectedOccupancies:rejected,maxWheelResidualMetres:largestResidual,travelledMetres:[...traveled],legalArcTransitions:transitions,maxFrameTravel:maxDelta,timeout:s.outcome}));
roads.dispose();bays.dispose();
