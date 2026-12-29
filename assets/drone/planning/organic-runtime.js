// This branch enables the approved organic city data. The regular web portfolio is unchanged;
// this module is imported only with the flight-mode code bundle.
import {ORGANIC_CITY,organicClosestRoad,organicGroundFloor,organicRoadDistance} from './organic-plan.js';
import bayData from './organic-bus-bay-data.json' with {type:'json'};
import {METRO_ACCESS_PATHS} from '../metro-network.js';
import {planNearest} from './organic-plan.js';
import {createOrganicTerrainProfile} from './organic-terrain.js';
import {mountainClosestRoad} from './mountain-geography.js';
export const ORGANIC_V2=true;
let profile=null,laneNetwork=null;
export function initOrganicRuntime({plots=[],protectedBounds=[],network=null}={}){
 profile=createOrganicTerrainProfile(ORGANIC_CITY,{plots,protectedBounds});laneNetwork=network;return profile;
}
export function setOrganicLaneNetwork(net){laneNetwork=net}
export function activeTerrain(){return profile;}
export function activeLaneNetwork(){return laneNetwork;}
export function disposeOrganicRuntime(){profile=null;laneNetwork=null}
// Pick the same triangles used by the rendered lay-by and relocated kerb.
function triangleHeight(p,a,b,c){
 const dx=b.x-a.x,dz=b.z-a.z,ex=c.x-a.x,ez=c.z-a.z,det=dx*ez-dz*ex;
 if(Math.abs(det)<1e-9)return null;
 const qx=p.x-a.x,qz=p.z-a.z,u=(qx*ez-qz*ex)/det,v=(dx*qz-dz*qx)/det;
 return u>=-1e-6&&v>=-1e-6&&u+v<=1.000001?a.y+u*(b.y-a.y)+v*(c.y-a.y):null;
}
function baySurface(p,priorY){
 for(const bay of bayData.busBays){const b=bay.bounds;if(p.x<b.minX||p.x>b.maxX||p.z<b.minZ||p.z>b.maxZ)continue;
  for(let i=1;i<bay.sections.length;i++){const a=bay.sections[i-1],b=bay.sections[i];
   for(const [l,r,kind,offset] of [['near','outer','road',.002],['sidewalkInner','sidewalkOuter','sidewalk',0]]){
    const h=triangleHeight(p,a[l],b[l],a[r])??triangleHeight(p,a[r],b[l],b[r]);
    if(h!==null&&(priorY===null||Math.abs(priorY-h-offset)<.47))return{y:h+offset,kind};
   }
  }
 }
 return null;
}
export function organicRuntimeFloor(x,z,opts={}){
 const priorY=opts.priorY??null,p={x,z};
 if(profile?.waterAt(x,z,opts.radius||.34)){const floor=profile.surfaceAt(x,z,opts);return floor?.kind==='bridge'||floor?.kind==='raised road'||floor?.kind==='marina pier'?floor:null}
 const bay=baySurface(p,priorY);if(bay)return bay;
 for(const link of METRO_ACCESS_PATHS){
  if(priorY!==null&&Math.abs(priorY-.12)>.47)continue;
  const h=planNearest(p,{path:link.path,width:link.width});
  if(h&&h.distance<=link.width/2+.03)return {kind:'sidewalk',y:.12};
 }
 const road=organicGroundFloor(p,priorY);if(road)return road;
 return profile?.surfaceAt(x,z,opts)??null;
}
export function organicRuntimeRoad(p){
 // The physical gateway overlaps the north-inner city feeder's survey radius.
 // Compare real lane distances instead of snapping a vehicle on the active
 // city carriageway onto a mountain lane several metres away.
 const mountain=mountainClosestRoad(p),rural=mountain&&p.z<-218&&(!Number.isFinite(p.y)||Math.abs(mountain.y-(p.y-.1))<.8)?mountain:null;
 const hit=laneNetwork?.closestLane?.(p,{levelAware:!!p.levelAware,priorY:Number.isFinite(p.y)?p.y-.10:null});
 const urban=hit&&Number.isFinite(hit.yaw)&&Number.isFinite(hit.distance)?hit:organicClosestRoad(p,{levelAware:!!p.levelAware||(Number.isFinite(p.y)&&p.y<3.2)});
 return rural&&(!urban||rural.distance<urban.distance)?rural:urban;
}
export {organicRoadDistance};
