import {ORGANIC_V2,organicRuntimeRoad,organicRoadDistance} from './planning/organic-runtime.js';
import {organicRoads,organicWidthAt} from './planning/organic-plan.js';
// Shared road, rail and vehicle coordinates. Units are metres; Y is up.
import { ROAD_LINKS,DISTRICTS,LAUNCH,CONTACT } from './flight.js';
import {METRO_SURFACE,METRO_STATIONS,METRO_ACCESS_PATHS,metroRoutes,metroRide} from './metro-network.js';
export const ROAD_WIDTH=13.5,RAIL_OFFSET=10.5,RAIL_SURFACE=METRO_SURFACE,LANE_OFFSET=2.7;
const trim=d=>d.id==='food'?49:d.id==='tech'?44:0;
const normal=(a,b)=>{const dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz)||1;return{x:dz/l,z:-dx/l,dx:dx/l,dz:dz/l,length:l}};
export function segment(a,b,minimum=0,offset=0,y=0){
 const n=normal(a,b),ra=Math.max(trim(a),minimum),rb=Math.max(trim(b),minimum),len=n.length-ra-rb;
 if(len<8)return null;
 const start={x:a.x+n.dx*ra+n.x*offset,z:a.z+n.dz*ra+n.z*offset,y},end={x:b.x-n.dx*rb+n.x*offset,z:b.z-n.dz*rb+n.z*offset,y};
 return{a,b,n,len,start,end,offset,y};
}
// Original graded bends (metres). Guard distances preserve the authored district approaches.
const BENDS={
 'launch-food':[-9,-.18,27,8], 'launch-tech':[8,.20,27,8], 'launch-studio':[-10,.27,28,30],
 'launch-contact':[11,-.24,26,31], 'launch-village':[-11,.17,28,30], 'launch-drinks':[10,-.25,27,30],
 'launch-beauty':[-9,.16,28,30], 'studio-contact':[6.5,.32,31,31], 'contact-village':[-7.2,-.18,31,31],
 'village-drinks':[6.8,.25,31,31], 'drinks-beauty':[-22,.20,24,0], 'beauty-food':[3.8,-.2,30,8]
};
function bendFor(a,b){
 const direct=BENDS[a.id+'-'+b.id],reverse=BENDS[b.id+'-'+a.id];
 if(direct)return direct;if(reverse)return[-reverse[0],-reverse[1],reverse[3],reverse[2]];return[0,0,0,0];
}
const roadCache=new Map();
export function roadSegment(a,b){
 const key=a.id+'-'+b.id;if(roadCache.has(key))return roadCache.get(key);
 const chord=segment(a,b,0,0,.058);if(!chord)return null;
 // The old Downtown endpoints landed inside GLB towers. Lead into the actual frontage junctions instead.
 const keyName=a.id+'-'+b.id,authoredApproach=keyName==='launch-tech'?[[a.x,a.z],[19,-13],[34,-27],[41,-36],[45,-42]]:keyName==='food-tech'?[[chord.start.x,chord.start.z],[44.6,-130],[51,-141],[73,-141],[93,-141],[109,-141]]:null;
 if(authoredApproach){
  const points=catmull(authoredApproach).map(([x,z])=>({x,z,y:.058})),p=path(points),result={...chord,start:points[0],end:points.at(-1),len:p.length,chordLength:chord.len,path:p,curved:true,rerouted:true,bend:0,trimStart:trim(a),trimEnd:trim(b)};
  roadCache.set(key,result);return result;
 }
 const [amplitude,skew,guardStart,guardEnd]=bendFor(a,b),active=chord.len-guardStart-guardEnd,curved=!!amplitude&&active>=24,points=[];
 const count=curved?Math.ceil(chord.len/1.4):1;
 for(let i=0;i<=count;i++){
  const d=chord.len*i/count,v=active>0?Math.max(0,Math.min(1,(d-guardStart)/active)):0;
  // Sin² has zero offset AND tangent at both ends; asymmetry keeps bends from looking templated.
  const shift=curved?amplitude*Math.sin(Math.PI*v)**2*(1+skew*(2*v-1)):0;
  points.push({x:chord.start.x+chord.n.dx*d+chord.n.x*shift,z:chord.start.z+chord.n.dz*d+chord.n.z*shift,y:.058})
 }
 points[0]=chord.start;points[points.length-1]=chord.end;
 const p=path(points),result={...chord,len:p.length,chordLength:chord.len,path:p,curved,bend:curved?amplitude:0,trimStart:trim(a),trimEnd:trim(b)};
 roadCache.set(key,result);return result;
}
// Keep elevated rail on a deliberately independent straight corridor, opposite the centreline's bend.
// The exact Palm Avenue rail setback and the short authored Downtown approach remain unchanged.
export function railSegment(a,b){const amplitude=bendFor(a,b)[0],offset=a.id==='tech'&&b.id==='studio'?28:a.id==='studio'&&b.id==='tech'?-28:amplitude>0?-RAIL_OFFSET:RAIL_OFFSET;return segment(a,b,26,offset,RAIL_SURFACE)}
let cachedRoads;export function roadRoutes(){return cachedRoads??=ROAD_LINKS.map(([a,b])=>roadSegment(a,b)).filter(Boolean)}
export function path(points){
 const cumulative=[0];for(let i=1;i<points.length;i++)cumulative.push(cumulative[i-1]+Math.hypot(points[i].x-points[i-1].x,points[i].z-points[i-1].z,points[i].y-points[i-1].y));
 return{points,cumulative,length:cumulative.at(-1)}
}
export function samplePath(p,distance){
 let d=Math.max(0,Math.min(p.length,distance));let i=1;while(i<p.cumulative.length-1&&p.cumulative[i]<d)i++;
 const a=p.points[i-1],b=p.points[i],length=p.cumulative[i]-p.cumulative[i-1],t=length?(d-p.cumulative[i-1])/length:0,n=normal(a,b);
 return{x:a.x+(b.x-a.x)*t,y:a.y+(b.y-a.y)*t,z:a.z+(b.z-a.z)*t,yaw:Math.atan2(-n.dx,-n.dz),dx:n.dx,dz:n.dz};
}
export function offsetPath(points,offset){
 const closed=points.length>3&&Math.hypot(points[0].x-points.at(-1).x,points[0].z-points.at(-1).z)<.001;const last=points.length-1;
 return points.map((p,i)=>{const n=normal(points[closed&&(i===0||i===last)?last-1:Math.max(0,i-1)],points[closed&&(i===0||i===last)?1:Math.min(last,i+1)]);return{x:p.x+n.x*offset,y:p.y,z:p.z+n.z*offset}})
}
export function slicePath(p,start=0,end=p.length){
 const lo=Math.max(0,Math.min(p.length,start)),hi=Math.max(lo,Math.min(p.length,end));
 const first=samplePath(p,lo),last=samplePath(p,hi),out=[{x:first.x,y:first.y,z:first.z}];
 for(let i=1;i<p.cumulative.length-1;i++)if(p.cumulative[i]>lo+1e-6&&p.cumulative[i]<hi-1e-6)out.push(p.points[i]);
 if(hi-lo>1e-6)out.push({x:last.x,y:last.y,z:last.z});
 return path(out);
}
export function nearestPathPoint(p,route){
 let best=null;for(let i=1;i<route.points.length;i++){const a=route.points[i-1],b=route.points[i],n=normal(a,b),f=Math.max(0,Math.min(n.length,(p.x-a.x)*n.dx+(p.z-a.z)*n.dz)),x=a.x+n.dx*f,z=a.z+n.dz*f,d=Math.hypot(p.x-x,p.z-z);if(!best||d<best.distance)best={distance:d,x,z,y:a.y+(b.y-a.y)*f/n.length,yaw:Math.atan2(-n.dx,-n.dz),along:route.cumulative[i-1]+f}}return best;
}
export function distanceToRoadNetwork(p){if(ORGANIC_V2)return organicRoadDistance(p);let d=Infinity;for(const route of [...roadRoutes(),...districtStreetRoutes(),{path:downtownHighway}]){const hit=nearestPathPoint(p,route.path);if(hit)d=Math.min(d,hit.distance)}return d}
export function distanceToRailNetwork(p){let d=Infinity;for(const route of railRoutes()){const hit=nearestPathPoint(p,route.path);if(hit)d=Math.min(d,hit.distance)}return d}
export const JUNCTION_RADIUS=16.8,JUNCTION_CLEAR=21.5;
export function junctionApproach(route){return{start:route.trimStart===0?JUNCTION_CLEAR:0,end:route.trimEnd===0?JUNCTION_CLEAR:0}}

function catmull(points){
 const result=[];for(let i=0;i<points.length-1;i++){const a=points[Math.max(0,i-1)],b=points[i],c=points[i+1],d=points[Math.min(points.length-1,i+2)];for(let j=0;j<10;j++){const t=j/10;result.push([0,1].map(k=>.5*((2*b[k])+(-a[k]+c[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t*t+(-a[k]+3*b[k]-3*c[k]+d[k])*t*t*t)))}}return [...result,points.at(-1)]
}
// EXACT authored Blender GLB flyover centre line: Blender Y is -Three Z.
const DOWNTOWN=DISTRICTS.find(d=>d.id==='tech');
const originalP=catmull([[-42,-43],[-27,-40],[-8,-39],[12,-42],[28,-40],[42,-33],[55,-21],[61,-6],[60,13],[55,32]]);
export const originalDowntownHighway=path(originalP.map(([x,y])=>({x:DOWNTOWN.x+x,z:DOWNTOWN.z-y,y:2.45})));
export const HIGHWAY_DECK=6.50,HIGHWAY_WIDTH=14.2,HIGHWAY_DEPTH=.58,HIGHWAY_MEDIAN=.70,HIGHWAY_LANES=[1.95,5.10],RAMP_WIDTH=10.5;
// Relocate the south frontage by several metres to clear the original tower collision envelopes.
const newHighway=catmull([[71,-43],[85,-43.5],[100,-44.7],[112,-45.5],[124,-46.7],[135,-49],[145,-53],[155,-58],[165,-65],[172,-77],[174,-90],[173,-105],[168,-122]]);
export const downtownHighway=path(newHighway.map(([x,z])=>({x,z,y:HIGHWAY_DECK})));
function gradedApproach(points,{reverse=false,flatStart=0,flatEnd=0}={}){
 const p=path(catmull(points).map(([x,z])=>({x,z,y:0}))),rise=HIGHWAY_DECK-.058,usable=p.length-flatStart-flatEnd;
 return p.points.map((q,i)=>{const d=p.cumulative[i],u=Math.max(0,Math.min(1,(d-flatStart)/usable));return [q.x,q.z,.058+rise*(reverse?1-u:u)]});
}
function local(x,z,y=.045){return{x:DOWNTOWN.x+x,z:DOWNTOWN.z+z,y}}
// Local streets share the same metre-coordinate paths for rendered pavement, walking, driving and map.
// The four legacy approaches to the authored districts now terminate on actual street junctions.
let localStreets;export function districtStreetRoutes(){
 if(localStreets)return localStreets;
 const food=DISTRICTS.find(d=>d.id==='food'),tech=DISTRICTS.find(d=>d.id==='tech'),studio=DISTRICTS.find(d=>d.id==='studio'),routes=[];
 const add=(id,pts,width=6.4,opts={})=>{const p=path(pts.map(([x,z,y=.058])=>({x,z,y})));routes.push({id,path:p,width,sidewalk:opts.sidewalk??.85,authored:!!opts.authored,traffic:opts.traffic!==false,graded:!!opts.graded,nodeA:opts.a,nodeB:opts.b});};
 const east=roadSegment(food,tech).start,west=roadSegment(DISTRICTS.find(d=>d.id==='beauty'),food).end;
 // Perimeter lanes clear every existing shop row. North/south streets tie both side approaches into the main bazaar.
 for(const [side,entry] of [[-1,west],[1,east]]){
  const x=side*37,at=entry.z;
  add('bazaar-entry-'+side,[[entry.x,entry.z],[x,at]],9,{a:'bazaar-external-'+side,b:'bazaar-side-'+side});
  add('bazaar-perimeter-north-'+side,[[x,at],[x,-203.5]],6,{a:'bazaar-side-'+side,b:'bazaar-north-'+side});
  add('bazaar-perimeter-south-'+side,[[x,at],[x,-85.5]],6,{a:'bazaar-side-'+side,b:'bazaar-south-'+side});
  add('bazaar-north-cross-'+side,[[x,-203.5],[0,-203.5]],4.8,{sidewalk:.2,a:'bazaar-north-'+side,b:'bazaar-north-center'});
  add('bazaar-south-cross-'+side,[[x,-85.5],[0,-85.5]],6.4,{a:'bazaar-south-'+side,b:'bazaar-south-center'});
 }
 add('bazaar-main-north',[[0,-203.5,.004],[0,-145,.004]],12.45,{authored:true,traffic:false,a:'bazaar-north-center',b:'food'});
 add('bazaar-main-south',[[0,-145,.004],[0,-96,.004]],12.45,{authored:true,traffic:false,a:'food',b:'bazaar-launch-entry'});
 add('bazaar-launch-tie',[[0,-96,.058],[0,-85.5,.058]],12.45,{authored:false,traffic:false,a:'bazaar-launch-entry',b:'bazaar-south-center'});
 // Downtown: clear north and south frontage, existing north-south and east-west boulevard, continuous west ring.
 const palm=roadSegment(tech,studio).start;
 add('downtown-south-palm',[[109,-48],[116,-48],[palm.x,palm.z]],7.4,{a:'tech-boulevard-south',b:'tech-palm'});
 add('downtown-west-ring',[[45,-42],[45,-90],[45,-141]],7.2,{a:'tech-west-south',b:'tech-west-north'});
 add('downtown-north-west',[[45,-141],[55,-141],[109,-141]],7.4,{a:'tech-west-north',b:'tech-north',traffic:false});
 add('downtown-north-boulevard',[[109,-141],[109,-132,.01]],9,{a:'tech-north',b:'tech-boulevard-north'});
 add('downtown-main-north',[[109,-132,.01],[109,-90,.01]],10,{authored:true,traffic:false,a:'tech-boulevard-north',b:'tech-main'});
 add('downtown-main-south',[[109,-90,.01],[109,-48,.01]],10,{authored:true,traffic:false,a:'tech-main',b:'tech-boulevard-south'});
 add('downtown-main-west',[[109,-90,.01],[76,-90,.01],[72,-90,.01],[68,-90,.01]],10,{authored:false,traffic:false,sidewalk:0,a:'tech-main',b:'tech-boulevard-west'});
 add('downtown-west-tie',[[68,-90,.01],[45,-90,.058]],5.6,{sidewalk:.2,a:'tech-boulevard-west',b:'tech-west-mid'});
 add('downtown-main-east',[[109,-90,.01],[130,-90,.01]],10,{authored:false,traffic:false,sidewalk:0,a:'tech-main',b:'tech-river-west'});
 // A genuinely continuous stone deck across the existing river; approach ramps stay on the original road.
 add('downtown-river-bridge',[[130,-90,.01],[133,-90,.42],[161.5,-90,.42],[169,-90,.058],[174,-90,.058]],7.2,{graded:true,a:'tech-river-west',b:'tech-river-east'});
 add('downtown-east-bank',[[174,-141],[174,-90]],7.2,{a:'tech-east-north',b:'tech-river-east'});
 add('downtown-north-bank-tie',[[109,-141],[123,-138.5],[161,-138.5],[174,-141]],7.4,{a:'tech-north',b:'tech-east-north'});
 // Existing flyover is unchanged. Graded pavement joins both of its previously hanging ends to the street ring.
 const f=downtownHighway.points[0],l=downtownHighway.points.at(-1),entry=samplePath(roadSegment(LAUNCH,tech).path,22);
 // West ramp diverges from the actual launch road at grade, then climbs after the exit gore.
 add('downtown-flyover-west-ramp',gradedApproach([[entry.x,entry.z],[entry.x+12,entry.z+3],[45,-13],[57,-30],[63,-40],[f.x,f.z]],{flatStart:15}),RAMP_WIDTH,{graded:true,traffic:false,a:'tech-west-ramp',b:'tech-highway-west'});
 // North bank approach remains clear of the river, buildings and metro corridor.
 add('downtown-flyover-east-ramp',gradedApproach([[l.x,l.z],[166,-134],[158,-147],[140,-150.5],[123,-151],[109,-151]],{reverse:true,flatStart:12,flatEnd:2}),RAMP_WIDTH,{graded:true,traffic:false,a:'tech-highway-east',b:'tech-east-ramp'});
 add('downtown-east-ramp-tie',[[109,-151],[109,-141]],7.2,{a:'tech-east-ramp',b:'tech-north'});
 localStreets=routes;return routes;
}
export function streetWidthAt(street,along){
 if(street.id==='downtown-flyover-west-ramp'||street.id==='downtown-flyover-east-ramp'){
  const d=street.id.includes('west')?street.path.length-along:along;return RAMP_WIDTH+(HIGHWAY_WIDTH-RAMP_WIDTH)*Math.max(0,Math.min(1,1-d/13));
 }
 if(street.id==='downtown-main-west'){const x=samplePath(street.path,along).x;return 6.0+4*Math.max(0,Math.min(1,(x-72)/4))}
 return street.width;
}
export function localStreetFloor(x,z,priorY=null){
 let best=null;for(const s of districtStreetRoutes()){
  const h=nearestPathPoint({x,z},s.path),width=streetWidthAt(s,h.along),road=h.distance<=width/2+.06,side=!road&&h.distance<=width/2+s.sidewalk;
  if(!road&&!side)continue;
  if(priorY!==null&&Math.abs(h.y-priorY)>.48)continue;
  const y=h.y+(side?.095:0),score=priorY===null?(road?0:1):Math.abs(y-priorY)+(side?.01:0);
  if(!best||score<best.score)best={y,kind:road?'road':'sidewalk',score};
 }return best&&{y:best.y,kind:best.kind}
}
// Station forecourts terminate at the closest actual ground street edge, not on a vehicle lane.
let metroAccessCache;
export function stationPedestrianLinks(){
 if(ORGANIC_V2)return METRO_ACCESS_PATHS;
 if(metroAccessCache)return metroAccessCache;
 const roads=ORGANIC_V2?organicRoads.filter(r=>!r.grade):[...roadRoutes().map(r=>({...r,width:ROAD_WIDTH,sidewalk:2.05})),...districtStreetRoutes().filter(r=>!r.graded)];
 return metroAccessCache=METRO_STATIONS.map(s=>{
  let best=null;
  for(const r of roads){const hit=nearestPathPoint(s.access,r.path);if(hit.y>.19||!Number.isFinite(hit.distance))continue;if(!best||hit.distance<best.hit.distance)best={r,hit};}
  const {r,hit}=best,dx=s.access.x-hit.x,dz=s.access.z-hit.z,dist=Math.hypot(dx,dz)||1,off=Math.min(dist-0.1,(ORGANIC_V2?organicWidthAt(r,hit.along):r.width)/2+(r.sidewalk||.85)*.7);
  const end={x:hit.x+dx/dist*Math.max(0,off),z:hit.z+dz/dist*Math.max(0,off),y:.11};
  const start={...s.access,y:.11};
  // Keep existing Creative Quarter and Night District landmarks outside the pedestrian corridor.
  const detours={studio:[[177.8,43],[157.2,43]]};
  const via=(detours[s.zone]||[]).map(([x,z])=>({x,z,y:.11}));
  return{zone:s.zone,path:path([start,...via,end]),start,end,width:1.8,road:r.id||r.a.id+'-'+r.b.id};
 });
}
export function distanceToMetroAccess(p){let best=Infinity;for(const r of stationPedestrianLinks()){const h=nearestPathPoint(p,r.path);if(h)best=Math.min(best,h.distance);}return best;}
let cachedTraffic;export function trafficRoutes(){
 if(cachedTraffic)return cachedTraffic;const routes=[];
 for(const road of roadRoutes())for(const sign of [-1,1]){
  const a=road.a,b=road.b,from=Math.max(0,26-road.trimStart),to=road.path.length-Math.max(0,26-road.trimEnd);if(to-from<8)continue;
  const trimmed=slicePath(road.path,from,to);let pts=offsetPath(trimmed.points,sign*LANE_OFFSET);if(sign<0)pts=pts.reverse();
  const lane=path(pts);routes.push({id:a.id+'-'+b.id+'-'+sign,path:lane,speed:road.curved?8.2:8.8,count:Math.max(1,Math.min(3,Math.floor(lane.length/24))),road});
 }
 for(const street of districtStreetRoutes()){
  if(!street.traffic||street.path.length<14||street.graded)continue;
  for(const sign of [-1,1]){
   let pts=offsetPath(slicePath(street.path,3,street.path.length-3).points,sign*Math.min(2.7,street.width*.25));if(sign<0)pts=pts.reverse();
   routes.push({id:'local-'+street.id+'-'+sign,path:path(pts),speed:4.2,count:1,local:true});
  }
 }
 for(const s of [-1,1]){
  const ramps=districtStreetRoutes().filter(r=>r.id.startsWith('downtown-flyover-'));
  const full=path([...ramps[0].path.points.slice(0,-1),...downtownHighway.points,...ramps[1].path.points.slice(1)]);
  let pts=offsetPath(full.points,s*HIGHWAY_LANES[0]);if(s<0)pts=pts.reverse();
  routes.push({id:'downtown-flyover-'+s,path:path(pts),speed:9.4,count:5,highway:true});
  // Explicit lane taper: the outside lane joins the inside lane before each one-lane ramp,
  // so NPC cars and buses traverse the full connected approach rather than disappearing at a deck end.
  const westLen=ramps[0].path.length,eastStart=westLen+downtownHighway.length;
  const innerPts=offsetPath(full.points,s*HIGHWAY_LANES[0]),outerPts=offsetPath(full.points,s*HIGHWAY_LANES[1]);
  pts=innerPts.map((p,i)=>{const d=full.cumulative[i],u=Math.max(0,Math.min(1,(d-westLen)/18,(eastStart-d)/18)),f=u*u*(3-2*u);return{x:p.x+(outerPts[i].x-p.x)*f,y:p.y,z:p.z+(outerPts[i].z-p.z)*f}});if(s<0)pts=pts.reverse();
  routes.push({id:'downtown-highway-outer-'+s,path:path(pts),speed:9.4,count:3,highway:true,outer:true});
 }
 // Keep vehicles away from the landing ring and junction crosswalks.
 for(const [id,pts] of [
 ['downtown-west-north',[local(-6.2,-35),local(-6.2,-8)]],['downtown-west-south',[local(-6.2,35),local(-6.2,8)]],
 ['downtown-inner-north',[local(-1.8,-9),local(-1.8,-35)]],['downtown-inner-south',[local(-1.8,9),local(-1.8,35)]],
 ['downtown-west-approach',[local(-37,2.6),local(-12,2.6)]],['downtown-west-return',[local(-12,-2.6),local(-37,-2.6)]]
 ])routes.push({id,path:path(pts),speed:4.3,count:1});
 return cachedTraffic=routes;
}
let cachedRails;export function railRoutes(){return cachedRails??=metroRoutes()}
// Deterministic longitudinal kinematics: finite acceleration/deceleration, same-lane headway,
// no teleporting cars across the playable space. Fade out as vehicles reach trimmed endpoints.
export function vehicleMotion(route,t,index=0,count=route.count){
 const len=route.path.length,stop=2.2,speed=route.speed,usable=Math.max(1,len-2*stop),duration=usable/speed+2.4;
 const spacing=duration/Math.max(1,count),phase=((t+index*spacing)%duration+duration)%duration;
 const rise=1.2,cruise=duration-2*rise;let distance,velocity;
 // Constant acceleration to cruise speed, then symmetric deceleration; total distance matches usable.
 const vmax=usable/(duration-rise);
 if(phase<rise){distance=.5*vmax/rise*phase*phase;velocity=vmax*phase/rise}
 else if(phase<rise+cruise){distance=.5*vmax*rise+vmax*(phase-rise);velocity=vmax}
 else{const u=phase-rise-cruise;distance=.5*vmax*rise+vmax*cruise+vmax*u-.5*vmax/rise*u*u;velocity=vmax*(1-u/rise)}
 const pos=samplePath(route.path,stop+distance);
 return{...pos,velocity,visible:phase>.25&&phase<duration-.25,distance:stop+distance,period:duration};
}
export function trainMotion(route,t,offset=0){
 const len=route.path.length,half=6.2,usable=Math.max(1,len-2*half),run=usable/15+2.4,dwell=2.2,period=2*(run+dwell);
 const phase=((t+offset)%period+period)%period,reverse=phase>=run+dwell,u=phase%(run+dwell),travel=Math.max(0,Math.min(1,(u-dwell)/run)),e=travel*travel*(3-2*travel),dist=half+usable*(reverse?1-e:e);
 const p=samplePath(route.path,dist);
 return{...p,yaw:p.yaw+(reverse?Math.PI:0),open:u<dwell,velocity:u<dwell?0:6*travel*(1-travel)*usable/run,distance:dist};
}
export function nearestRailRide(from,to,progress){return metroRide(from,to,progress)}
let cachedDriveLanes;export function driveLanes(){
 // Player navigation uses entire paved approaches; autonomous traffic still stops short of landing pads.
 return cachedDriveLanes??=[...roadRoutes().flatMap(r=>[-1,1].map(s=>path(offsetPath(r.path.points,s*LANE_OFFSET)))),...districtStreetRoutes().flatMap(r=>[-1,1].map(s=>{const pts=offsetPath(r.path.points,s);return path(pts.map((p,i)=>{const c=r.path.points[i],off=Math.min(LANE_OFFSET,streetWidthAt(r,r.path.cumulative[i])*.25);return{x:c.x+(p.x-c.x)*off,y:p.y,z:c.z+(p.z-c.z)*off}}))})),...trafficRoutes().filter(r=>r.id.startsWith('downtown-')).map(r=>r.path)]
}
export function closestRoad(p){
 if(ORGANIC_V2)return organicRuntimeRoad(p);
 let best=null;const groundLevel=Number.isFinite(p.y)&&(p.levelAware||p.y>=-.25&&p.y<3.1)?p.y-.10:null;for(const route of driveLanes()){const hit=nearestPathPoint(p,route);if(!hit)continue;if(groundLevel!==null&&Math.abs(hit.y-groundLevel)>.65)continue;if(!best||hit.distance<best.distance)best=hit}return best;
}
// Oriented vehicle footprints (metres); separated by height so flyovers don't conflict.
export function vehicleFootprint(type){return type==='bus'?{w:2.4,l:7.5}:type==='cycle'?{w:.8,l:2}:type==='compact'?{w:1.95,l:3.5}:{w:2.05,l:4.65}}
export function trafficOverlap(a,b,fa,fb){
 if(!a?.visible||!b?.visible||Math.abs(a.y-b.y)>1.5)return false;
 const heading=q=>[{x:Math.cos(q.yaw),z:-Math.sin(q.yaw)},{x:Math.sin(q.yaw),z:Math.cos(q.yaw)}];
 const aa=heading(a),bb=heading(b),dx=b.x-a.x,dz=b.z-a.z;
 const dot=(u,v)=>u.x*v.x+u.z*v.z;
 for(const axis of [...aa,...bb]){
  const r=(Math.abs(dot(axis,aa[0]))*fa.w+Math.abs(dot(axis,aa[1]))*fa.l+Math.abs(dot(axis,bb[0]))*fb.w+Math.abs(dot(axis,bb[1]))*fb.l)/2+.18;
  if(Math.abs(axis.x*dx+axis.z*dz)>=r)return false;
 }
 return true;
}
export function tickFleet(fleet,dt,time,pedestrian=null){
 // A reserved footprint cannot be occupied by another vehicle in the next frame.
 // When a junction is occupied the approaching car stays in its previous lane position.
 for(const v of fleet){v.clock??=time;v.footprint??=vehicleFootprint(v.type)}
 const reserved=fleet.map(v=>v.pose||null);
 for(let i=0;i<fleet.length;i++){const v=fleet[i],next=vehicleMotion(v.route,v.clock+dt,v.index,v.count);let blocked=pedestrian&&trafficOverlap(next,{x:pedestrian.x,y:pedestrian.y,z:pedestrian.z,yaw:pedestrian.yaw||0,visible:true},v.footprint,{w:.92,l:.92});
  for(let j=0;j<reserved.length;j++){if(i!==j&&trafficOverlap(next,reserved[j],v.footprint,fleet[j].footprint)){blocked=true;break}}
  if(blocked){v.pose=v.pose?{...v.pose,velocity:0}:{...next,visible:false,velocity:0};if(!v.pose.visible)v.clock+=dt;}
  else{v.clock+=dt;v.pose=next}
  reserved[i]=v.pose;
 }
 return fleet;
}
