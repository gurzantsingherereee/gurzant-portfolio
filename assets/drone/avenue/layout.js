// Palm Avenue: a single authored residential road slice on the existing Downtown–Creative Quarter connection.
import {DISTRICTS} from '../flight.js';
import {ROAD_WIDTH} from '../traffic-paths.js';
const a=DISTRICTS.find(d=>d.id==='tech'),b=DISTRICTS.find(d=>d.id==='studio');
const dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz),u={x:dx/len,z:dz/len},r={x:u.z,z:-u.x};
const start={x:a.x+u.x*44,z:a.z+u.z*44},end={x:b.x-u.x*42,z:b.z-u.z*42},length=len-86;
const center={x:(start.x+end.x)/2,z:(start.z+end.z)/2};
export const AVENUE=Object.freeze({name:'Palm Avenue',start,end,center,length,angle:Math.atan2(u.x,u.z),roadWidth:ROAD_WIDTH,sidewalkWidth:2.05});
export const isAvenueRoad=(p,q)=>p.id==='tech'&&q.id==='studio'||p.id==='studio'&&q.id==='tech';
export const toWorld=(x,z,y=0)=>({x:center.x+r.x*x+u.x*z,z:center.z+r.z*x+u.z*z,y});
export const toLocal=(x,z)=>({x:(x-center.x)*r.x+(z-center.z)*r.z,z:(x-center.x)*u.x+(z-center.z)*u.z});
const depth=8.8,lot=length/4;
const names=['VillaTerracotta','VillaModern','VillaBalcony','VillaTerracotta','VillaBalcony','VillaTerracotta','VillaModern','VillaBalcony'];
export const AVENUE_HOUSES=Object.freeze([-1,1].flatMap((side,si)=>Array.from({length:4},(_,i)=>{
 const n=si*4+i,z=-length/2+lot*(i+.5);return{id:'palm-villa-'+(n+1),name:'Palm Residence '+String(n+1).padStart(2,'0'),side,x:side*17.7,z,model:names[n],scale:.82,yaw:side>0?-Math.PI/2:Math.PI/2,gateX:side*10.15,depth,lot}
})));
export const LAMP_PLACEMENTS=Object.freeze([-1,1].flatMap(side=>[-length/2+2.4,0,length/2-2.4].map(z=>({x:side*8.62,z,y:.153,yaw:side===1?-Math.PI/2:Math.PI/2}))));
export const PARKING=Object.freeze([{x:-5.48,z:-9.2,type:'sedan',colour:'#a59a88',yaw:0},{x:5.48,z:11.3,type:'compact',colour:'#58666d',yaw:Math.PI}]);
export const CROSSINGS=Object.freeze([-length/2+2.9,length/2-2.9]);
export const PARK=Object.freeze({x:-26.5,z:0,w:6.2,d:24.5});
export const BUS_STOP=Object.freeze({x:9.72,z:0,w:1.2,d:3.8});
// Plots, back garden pocket and shared footpaths replace generic infill only near this corridor.
export function inAvenueFootprint(x,z,margin=0){const p=toLocal(x,z);return p.x>-30.5-margin&&p.x<24.5+margin&&Math.abs(p.z)<length/2+margin}
// Model's physical surface: used by pedestrian mode only, never for aerial steering.
export function avenueWalkSurface(x,z){
 const p=toLocal(x,z),ax=Math.abs(p.x);
 if(!inAvenueFootprint(x,z))return undefined;
 if(ax<ROAD_WIDTH/2+.07)return {y:.058,kind:'road'};
 if(ax<ROAD_WIDTH/2+2.14)return {y:.153,kind:'sidewalk'};
 if(ax<23.1&&AVENUE_HOUSES.some(h=>h.side===Math.sign(p.x)&&Math.abs(p.z-h.z)<1.55&&ax<15.0))return{y:.08,kind:'driveway'};
 if(Math.abs(p.x-PARK.x)<1.05&&Math.abs(p.z)<PARK.d/2)return{y:.07,kind:'park path'};
 return {y:.03,kind:'garden / verge'};
}
export const AVENUE_INTERACTIONS=Object.freeze(AVENUE_HOUSES.map(h=>({name:h.name,type:'gate',zone:'studio',...toWorld(h.gateX-h.side*.8,h.z,.12)}))
 .concat(LAMP_PLACEMENTS.map((p,i)=>({name:'Palm Avenue street lamp '+(i+1),type:'lamp',zone:'studio',...toWorld(p.x,p.z,p.y)})),
 PARKING.map((p,i)=>({name:'Parked '+p.type,type:'parking',zone:'studio',...toWorld(p.x,p.z,.058)})),
 [{name:'Palm Avenue pocket park',type:'park',zone:'studio',...toWorld(PARK.x,0,.07)},{name:'Palm Avenue bus stop',type:'bus-stop',zone:'studio',...toWorld(BUS_STOP.x-.9,BUS_STOP.z,.15)}]));
// Axis-aligned conservative world-space collision boxes from rotated actual authored lot coordinates.
export function avenueBounds(x,z,w,d,h,y=0){
 const p=toWorld(x,z,y+h/2),cw=Math.abs(r.x)*w+Math.abs(u.x)*d,cd=Math.abs(r.z)*w+Math.abs(u.z)*d;
 return {minX:p.x-cw/2,maxX:p.x+cw/2,minZ:p.z-cd/2,maxZ:p.z+cd/2,minY:y,maxY:y+h};
}
