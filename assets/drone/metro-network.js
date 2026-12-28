// Original continuous dual-track elevated metro. One closed line through ALL eight real destinations.
// Centreline geometry is independent from street routes; station access does not cut through pads.
import {DISTRICTS,CONTACT,LAUNCH} from './flight.js';
export const METRO_SURFACE=5.75,TRACK_OFFSET=1.68,TRACK_GAUGE=.72;
const zones=[LAUNCH,...DISTRICTS,CONTACT],byId=id=>zones.find(d=>d.id===id);
const stops=[
 {zone:'launch',x:-25,z:24}, {zone:'beauty',x:-73,z:-70}, {zone:'food',x:-45,z:-145},
 {zone:'tech',x:180,z:-129}, {zone:'studio',x:185,z:36}, {zone:'contact',x:100,z:165},
 {zone:'village',x:-28,z:175}, {zone:'drinks',x:-181,z:57}
];
// Authored low-curvature waypoints around the Old Bazaar + Downtown footprints, east embankment and southern outskirts.
const waypoints=[
 [-25,24],[-39,-18],[-60,-47],[-73,-70],[-65,-109],[-45,-145],[-46,-190],[-23,-210],[25,-210],
 [63,-190],[95,-169],[145,-165],[172,-151],[180,-129],[190,-88],[182,-47],[190,-11],[185,36],
 [177,78],[152,120],[125,145],[100,165],[62,178],[17,183],[-28,175],[-77,177],[-122,158],[-154,122],[-181,57],
 [-144,77],[-100,67],[-53,43]
];
function n(a,b){const x=b.x-a.x,z=b.z-a.z,l=Math.hypot(x,z)||1;return{dx:x/l,dz:z/l,x:z/l,z:-x/l}}
function makePath(points){const cumulative=[0];for(let i=1;i<points.length;i++)cumulative.push(cumulative[i-1]+Math.hypot(points[i].x-points[i-1].x,points[i].z-points[i-1].z,points[i].y-points[i-1].y));return{points,cumulative,length:cumulative.at(-1)}}
const wrap=(v,m)=>((v%m)+m)%m;
function smoothLoop(pts){
 const p=[];for(let i=0;i<pts.length;i++){const a=pts[wrap(i-1,pts.length)],b=pts[i],c=pts[(i+1)%pts.length],d=pts[(i+2)%pts.length];
  const count=Math.max(8,Math.ceil(Math.hypot(c[0]-b[0],c[1]-b[1])/1.35));
  for(let j=0;j<count;j++){const t=j/count,v=[0,1].map(k=>.5*((2*b[k])+(-a[k]+c[k])*t+(2*a[k]-5*b[k]+4*c[k]-d[k])*t*t+(-a[k]+3*b[k]-3*c[k]+d[k])*t*t*t));p.push({x:v[0],z:v[1],y:METRO_SURFACE});}
 }return [...p,{...p[0]}]
}
export const METRO_LOOP=makePath(smoothLoop(waypoints));
export function metroSample(route,d){const dist=wrap(d,route.length);let i=1;while(i<route.cumulative.length-1&&route.cumulative[i]<dist)i++;const a=route.points[i-1],b=route.points[i],f=(dist-route.cumulative[i-1])/Math.max(.00001,route.cumulative[i]-route.cumulative[i-1]),u=n(a,b);return{x:a.x+(b.x-a.x)*f,z:a.z+(b.z-a.z)*f,y:METRO_SURFACE,yaw:Math.atan2(-u.dx,-u.dz),dx:u.dx,dz:u.dz}}
function nearest(route,p){let best=null;for(let i=1;i<route.points.length;i++){const a=route.points[i-1],b=route.points[i],u=n(a,b),l=Math.hypot(b.x-a.x,b.z-a.z),f=Math.max(0,Math.min(l,(p.x-a.x)*u.dx+(p.z-a.z)*u.dz)),x=a.x+u.dx*f,z=a.z+u.dz*f,d=Math.hypot(x-p.x,z-p.z);if(!best||d<best.distance)best={distance:d,along:route.cumulative[i-1]+f,x,z,dx:u.dx,dz:u.dz}}return best}
function offsetLoop(p,offset){const raw=p.points.slice(0,-1),out=[];for(let i=0;i<raw.length;i++){const u=n(raw[wrap(i-1,raw.length)],raw[(i+1)%raw.length]);out.push({x:raw[i].x+u.x*offset,z:raw[i].z+u.z*offset,y:METRO_SURFACE})}return makePath([...out,{...out[0]}])}
export const METRO_TRACKS=[{id:'clockwise',direction:1,path:offsetLoop(METRO_LOOP,TRACK_OFFSET)},{id:'counterclockwise',direction:-1,path:offsetLoop(METRO_LOOP,-TRACK_OFFSET)}];
export const METRO_STATIONS=stops.map((s,i)=>{
 const q=nearest(METRO_LOOP,s);
 // Place the platform on the closest genuinely straight portion of the running track.
 const setbacks={launch:-21,beauty:20,food:18,tech:4,studio:0,contact:7,village:-12,drinks:15};
 const along=wrap(q.along+setbacks[s.zone],METRO_LOOP.length),at=metroSample(METRO_LOOP,along),d=byId(s.zone),nx=at.dz,nz=-at.dx;
 // Orient the stairs away from the actual paved lanes, rather than putting their bases in traffic.
 const sides={launch:[1,-1],beauty:[-1,1],food:[1,1],tech:[1,1],studio:[-1,1],contact:[-1,1],village:[-1,1],drinks:[-1,1]};
 const [side,accessDirection]=sides[s.zone];
 const access={x:at.x+nx*side*5.15+at.dx*accessDirection*19,z:at.z+nz*side*5.15+at.dz*accessDirection*19,y:.08};
 return{...s,id:'metro-'+s.zone,name:d.name,zone:d.id,index:i,along,x:at.x,z:at.z,y:METRO_SURFACE,dx:at.dx,dz:at.dz,side,accessDirection,access}
});
for(const track of METRO_TRACKS){track.stops=METRO_STATIONS.map(s=>({...s,along:nearest(track.path,s).along}));}
function sliceLoop(from,to){return makePath([metroSample(METRO_LOOP,from),...METRO_LOOP.points.filter((p,i)=>METRO_LOOP.cumulative[i]>from+.001&&METRO_LOOP.cumulative[i]<to-.001),metroSample(METRO_LOOP,to)]);}
export function metroRoutes(){
 return METRO_STATIONS.map((s,i)=>{const next=METRO_STATIONS[(i+1)%METRO_STATIONS.length],end=next.along>s.along?next.along:METRO_LOOP.length;const first=sliceLoop(s.along,end);let p=first;if(next.along<s.along&&next.along>.001)p=makePath([...first.points,...sliceLoop(0,next.along).points.slice(1)]);return{a:byId(s.zone),b:byId(next.zone),start:p.points[0],end:p.points.at(-1),len:p.length,offset:0,path:p,continuous:true}});
}
export function metroStationFor(p){const zone=zones.reduce((a,b)=>Math.hypot(p.x-a.x,p.z-a.z)<=Math.hypot(p.x-b.x,p.z-b.z)?a:b);return METRO_STATIONS.find(s=>s.zone===zone.id);}
export function metroRide(from,to,progress){
 const a=metroStationFor(from),b=metroStationFor(to);const c=METRO_TRACKS[0],cc=METRO_TRACKS[1],sa=c.stops[a.index].along,sb=c.stops[b.index].along,cw=wrap(sb-sa,c.path.length),reverse=wrap(cc.stops[a.index].along-cc.stops[b.index].along,cc.path.length);const track=cw<=reverse?c:cc,start=track.stops[a.index].along,total=track===c?cw:reverse;
 const f=Math.max(0,Math.min(1,progress)),q=metroSample(track.path,start+track.direction*total*f);
 return{position:[q.x,q.y+1.42,q.z],target:[q.x+q.dx*track.direction*18,q.y+1.35,q.z+q.dz*track.direction*18],underground:false,station:f<.08||f>.92,track:track.id};
}
export function metroTrain(track,t,offset=0){
 const stations=track.direction===1?track.stops:[...track.stops].reverse(),legs=[];
 for(let i=0;i<stations.length;i++){
  const a=stations[i],b=stations[(i+1)%stations.length],length=track.direction===1?wrap(b.along-a.along,track.path.length):wrap(a.along-b.along,track.path.length),dwell=2.4,run=length/14+2.3;
  legs.push({a,length,dwell,run,duration:dwell+run})
 }
 const period=legs.reduce((a,b)=>a+b.duration,0);let u=wrap(t+offset,period),leg=legs[0];
 for(const l of legs){leg=l;if(u<l.duration)break;u-=l.duration}
 const moving=u>leg.dwell,f=moving?Math.min(1,(u-leg.dwell)/leg.run):0,e=f*f*(3-2*f),along=leg.a.along+track.direction*leg.length*e,p=metroSample(track.path,along);
 return{...p,along,direction:track.direction,yaw:p.yaw+(track.direction<0?Math.PI:0),open:!moving,velocity:moving?6*f*(1-f)*leg.length/leg.run:0,station:leg.a.zone,period};
}
export function metroWalkSurface(x,z,{priorY=null}={}){
 for(const s of METRO_STATIONS){
  const dx=x-s.x,dz=z-s.z,parallel=dx*s.dx+dz*s.dz,across=dx*s.dz-dz*s.dx;
  const side=across*s.side,stair=-parallel*s.accessDirection;
  // Ground-access staircase, 34 low risers. Platforms are walkable only at the actual deck height.
  if(Math.abs(side-5.15)<.75&&stair>=-19.4&&stair<=-5.99){const f=Math.max(0,Math.min(1,(stair+19)/13)),y=.08+Math.floor(f*34)/34*(METRO_SURFACE+.21-.08);if(priorY===null||Math.abs(priorY-y)<.5)return{y,kind:'metro stairs'};}
  if(Math.abs(parallel)<7&&side>3.2&&side<6.2&&(priorY===null||priorY>4.9))return{y:METRO_SURFACE+.21,kind:'metro platform'};
 }
 return undefined;
}
