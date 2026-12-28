// Shared road, rail and vehicle coordinates. Units are metres; Y is up.
import { ROAD_LINKS,DISTRICTS,LAUNCH,CONTACT } from './flight.js';
export const ROAD_WIDTH=13.5,RAIL_OFFSET=10.5,RAIL_SURFACE=3.12,LANE_OFFSET=2.7;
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
 return points.map((p,i)=>{const n=normal(points[Math.max(0,i-1)],points[Math.min(points.length-1,i+1)]);return{x:p.x+n.x*offset,y:p.y,z:p.z+n.z*offset}})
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
export function distanceToRoadNetwork(p){let d=Infinity;for(const route of roadRoutes()){const hit=nearestPathPoint(p,route.path);if(hit)d=Math.min(d,hit.distance)}return d}
export function distanceToRailNetwork(p){let d=Infinity;for(const route of railRoutes()){const hit=nearestPathPoint(p,route.path);if(hit)d=Math.min(d,hit.distance)}return d}
export const JUNCTION_RADIUS=16.8,JUNCTION_CLEAR=21.5;
export function junctionApproach(route){return{start:route.trimStart===0?JUNCTION_CLEAR:0,end:route.trimEnd===0?JUNCTION_CLEAR:0}}

function catmull(points){
 const result=[];for(let i=0;i<points.length-1;i++){const a=points[Math.max(0,i-1)],b=points[i],c=points[i+1],d=points[Math.min(points.length-1,i+2)];for(let j=0;j<10;j++){const t=j/10;result.push([0,1].map(k=>.5*((2*b[k])+(-a[k]+c[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t*t+(-a[k]+3*b[k]-3*c[k]+d[k])*t*t*t)))}}return [...result,points.at(-1)]
}
// EXACT authored Blender GLB flyover centre line: Blender Y is -Three Z.
const DOWNTOWN=DISTRICTS.find(d=>d.id==='tech');
const P=catmull([[-42,-43],[-27,-40],[-8,-39],[12,-42],[28,-40],[42,-33],[55,-21],[61,-6],[60,13],[55,32]]);
export const downtownHighway=path(P.map(([x,y])=>({x:DOWNTOWN.x+x,z:DOWNTOWN.z-y,y:2.45})));
function local(x,z,y=.045){return{x:DOWNTOWN.x+x,z:DOWNTOWN.z+z,y}}
let cachedTraffic;export function trafficRoutes(){
 if(cachedTraffic)return cachedTraffic;const routes=[];
 for(const road of roadRoutes())for(const sign of [-1,1]){
  const a=road.a,b=road.b,from=Math.max(0,26-road.trimStart),to=road.path.length-Math.max(0,26-road.trimEnd);if(to-from<8)continue;
  const trimmed=slicePath(road.path,from,to);let pts=offsetPath(trimmed.points,sign*LANE_OFFSET);if(sign<0)pts=pts.reverse();
  const lane=path(pts);routes.push({id:a.id+'-'+b.id+'-'+sign,path:lane,speed:road.curved?8.2:8.8,count:Math.max(1,Math.min(3,Math.floor(lane.length/24))),road});
 }
 for(const s of [-1,1]){
  let pts=offsetPath(downtownHighway.points,s*2.5);if(s<0)pts.reverse();
  routes.push({id:'downtown-flyover-'+s,path:path(pts),speed:8,count:4});
 }
 // Keep vehicles away from the landing ring and junction crosswalks.
 for(const [id,pts] of [
 ['downtown-west-north',[local(-6.2,-35),local(-6.2,-8)]],['downtown-west-south',[local(-6.2,35),local(-6.2,8)]],
 ['downtown-inner-north',[local(-1.8,-9),local(-1.8,-35)]],['downtown-inner-south',[local(-1.8,9),local(-1.8,35)]],
 ['downtown-west-approach',[local(-37,2.6),local(-12,2.6)]],['downtown-west-return',[local(-12,-2.6),local(-37,-2.6)]]
 ])routes.push({id,path:path(pts),speed:4.3,count:1});
 return cachedTraffic=routes;
}
let cachedRails;export function railRoutes(){return cachedRails??=ROAD_LINKS.map(([a,b])=>railSegment(a,b)).filter(seg=>seg&&seg.len>20).map(seg=>({...seg,path:path([seg.start,seg.end])}))}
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
export function nearestRailRide(from,to,progress){
 const zones=[LAUNCH,...DISTRICTS,CONTACT],nearest=p=>zones.reduce((a,b)=>Math.hypot(p.x-a.x,p.z-a.z)<Math.hypot(p.x-b.x,p.z-b.z)?a:b);
 const a=nearest(from),b=nearest(to),rails=railRoutes(),direct=rails.find(r=>(r.a.id===a.id&&r.b.id===b.id)||(r.a.id===b.id&&r.b.id===a.id));
 let seq=direct?[{r:direct,reverse:direct.b.id===a.id}]:[];
 if(!seq.length){for(const [x,y] of [[a,LAUNCH],[LAUNCH,b]]){if(x.id===y.id)continue;const r=rails.find(r=>(r.a.id===x.id&&r.b.id===y.id)||(r.a.id===y.id&&r.b.id===x.id));if(r)seq.push({r,reverse:r.b.id===x.id})}}
 if(!seq.length)return{position:[from.x,4,from.z],target:[to.x,4,to.z],underground:true,station:true};
 let t=Math.max(0,Math.min(.999999,progress))*seq.length,idx=Math.floor(t),f=t-idx,{r,reverse}=seq[idx],p=samplePath(r.path,r.path.length*(reverse?1-f:f)),sign=reverse?-1:1;
 return{position:[p.x,RAIL_SURFACE+1.45,p.z],target:[p.x+p.dx*20*sign,RAIL_SURFACE+1.35,p.z+p.dz*20*sign],underground:f<.09||f>.94,station:f<.10||f>.90};
}
let cachedDriveLanes;export function driveLanes(){
 // Player navigation uses entire paved approaches; autonomous traffic still stops short of landing pads.
 return cachedDriveLanes??=[...roadRoutes().flatMap(r=>[-1,1].map(s=>path(offsetPath(r.path.points,s*LANE_OFFSET)))),...trafficRoutes().filter(r=>r.id.startsWith('downtown-')).map(r=>r.path)]
}
export function closestRoad(p){
 let best=null;const groundLevel=Number.isFinite(p.y)&&p.y>=-.25&&p.y<3.1?p.y-.10:null;for(const route of driveLanes()){const hit=nearestPathPoint(p,route);if(!hit)continue;if(groundLevel!==null&&Math.abs(hit.y-groundLevel)>.55)continue;if(!best||hit.distance<best.distance)best=hit}return best;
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
