import assert from 'node:assert/strict';
import * as T from 'three';
import {createContinentalProfile,createContinentalTerrain} from '../assets/drone/planning/continental-terrain.js';
import {createOrganicTerrainProfile} from '../assets/drone/planning/organic-terrain.js';
import {ORGANIC_CITY} from '../assets/drone/planning/organic-plan.js';
import {planContinentalHighway} from '../assets/drone/continental-highway.js';
import {CORAL_HOTEL,createRegionalHotel,coralHotelDestination} from '../assets/drone/regional-hotel.js';
import {advanceWalk,safeWalkSpawn,pedestrianClear} from '../assets/drone/pedestrian.js';
const grad=()=>({addColorStop(){}}),ctx=new Proxy({createImageData(w,h){return{data:new Uint8ClampedArray(w*h*4)}},createRadialGradient:grad,createLinearGradient:grad,measureText:t=>({width:t.length*12})},{get:(o,k)=>k in o?o[k]:()=>{}});
globalThis.document={createElement:()=>({width:512,height:512,getContext:()=>ctx})};
const base=createContinentalProfile(createOrganicTerrainProfile(ORGANIC_CITY)),highway=planContinentalHighway(base),profile=highway.profile,scene=new T.Scene(),terrain=createContinentalTerrain(scene,{profile,tier:'low'});
const dest=coralHotelDestination(profile);assert(dest);const hotel=createRegionalHotel(scene,{profile,tier:'low',physicalTileAt:terrain.physicalTileAt,nearObstacles:terrain.nearPlannedObstacles,enableGLB:false});
hotel.update(dest);assert(!hotel.stats.loaded&&!hotel.nearObstacles(dest.x,dest.z).length,'must wait for physical floor');
terrain.update(dest);for(let i=0;i<40&&terrain.stats.pending;i++)terrain.update(dest);hotel.update(dest);
assert(hotel.stats.loaded,'real surveyed tile property loads');
const s=hotel.site,ray=new T.Raycaster(),down=new T.Vector3(0,-1,0),floorMeshes=[];scene.updateMatrixWorld(true);terrain.root.traverse(o=>{if(o.name==='Continental terrain (sampled physical floor)')floorMeshes.push(o)});
let probes=0,maxGap=0;for(let x=-17;x<=17;x++)for(let z=-14;z<=14;z++){const px=s.x+x,pz=s.z+z;ray.set(new T.Vector3(px,50,pz),down);const hit=ray.intersectObjects(floorMeshes,false)[0];assert(hit);assert(!profile.waterAt(px,pz,.35));const gap=hotel.floorAt(px,pz).y-hit.point.y;assert(gap>0&&gap<.20);maxGap=Math.max(gap,maxGap);probes++;}
const floor=(x,z,opts)=>hotel.floorAt(x,z,opts)||profile.surfaceAt(x,z,opts),boxes=()=>hotel.nearObstacles(s.x,s.z,40);
const start=safeWalkSpawn({x:dest.x,y:dest.arrivalY,z:dest.z,yaw:0},boxes(),floor);assert(start);Object.assign(start,{yaw:0,vx:0,vz:0});
const p={...start};let moved=0;function walk(a,n){for(let i=0;i<n;i++){const prev={...p};advanceWalk(p,{forward:a},.1,boxes(),floor);moved+=Math.hypot(p.x-prev.x,p.z-prev.z);assert(pedestrianClear(p,boxes()));}}
// Current 1.7m/s walker needs more than 55 × 0.1s to traverse the 14m entrance.
// The same endpoint/collision checks pass on the untouched prior live tree.
walk(1,100);assert(p.z<s.z-2,'enter real open reception without teleporting');
walk(1,25);assert(p.z>s.z-7.6&&p.z<s.z-6,'desk collision must stop walker');const collisionStop=p.z;
walk(-1,120);assert(p.z>s.z+10,'exit physical entrance');
const count=hotel.stats.triangles;assert(hotel.stats.draws<=25&&count<24000);hotel.setTier('high');assert.equal(hotel.stats.triangles,count);
console.log(JSON.stringify({site:dest,footprintProbes:probes,maxGap,routeMetres:moved,deskCollisionZ:collisionStop,stats:hotel.stats}));
hotel.update({x:dest.x+500,z:dest.z});assert(!hotel.stats.loaded&&hotel.root.children.length===0);assert.equal(hotel.floorAt(dest.x,dest.z),null);
hotel.dispose();terrain.dispose();assert(!hotel.root.parent);
