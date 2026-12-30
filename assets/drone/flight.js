import {cameraBoom} from './camera-profiles.js';
import {MOUNTAIN_PLAY_BOUNDS} from './planning/mountain-geography.js';
export const DISTRICTS=[
 {id:'food',name:'Old Bazaar',x:0,z:-145,color:'#ffb76c',letter:'F',description:'Food campaigns, product pages and retail creative.'},
 {id:'beauty',name:'Lakefront',x:-113,z:-90,color:'#ff9cba',letter:'B',description:'Beauty art direction, skincare and product stories.'},
 {id:'tech',name:'Downtown',x:113,z:-90,color:'#75dcf8',letter:'T',description:'Product visualization, electronics, appliances and brand systems.'},
 {id:'drinks',name:'Night District',x:-141,z:32,color:'#c7a1ff',letter:'N',description:'Beverage creative and visual identities.'},
 {id:'studio',name:'Creative Quarter',x:141,z:32,color:'#a4e8bf',letter:'C',description:'Motion, digital products and studio experiments.'},
 {id:'village',name:'Heritage Quarter',x:-63,z:131,color:'#f2d355',letter:'Q',description:'An original Punjabi-inspired urban heritage quarter, with landscaped courtyards, neighbourhood homes and community places.'}
];
export const CONTACT={id:'contact',name:'Hill Viewpoint',x:63,z:131,color:'#ff682e',letter:'H',description:'Sunset deck · Creative collaborations and new projects.'};
export const LAUNCH={id:'launch',name:'Central Square',x:0,z:5,color:'#ff682e',letter:'L',description:'AIR departure pad'};
export const PAD=DISTRICTS[0];
export const LIMITS={x:MOUNTAIN_PLAY_BOUNDS.maxX,minX:MOUNTAIN_PLAY_BOUNDS.minX,maxX:MOUNTAIN_PLAY_BOUNDS.maxX,near:MOUNTAIN_PLAY_BOUNDS.maxZ,far:MOUNTAIN_PLAY_BOUNDS.minZ,low:2.6,high:60};
export const clamp=(v,lo,hi)=>Math.max(lo,Math.min(hi,v));
export const wrapAngle=a=>Math.atan2(Math.sin(a),Math.cos(a));
export const forwardVector=yaw=>({x:-Math.sin(yaw),z:-Math.cos(yaw)});
export const rightVector=yaw=>({x:Math.cos(yaw),z:-Math.sin(yaw)});
export function headingToward(s,p){return Math.atan2(-(p.x-s.x),-(p.z-s.z))}
export const smoothAngle=(a,b,t)=>a+wrapAngle(b-a)*t;
export function freshFlight(){return {x:LAUNCH.x,z:LAUNCH.z,y:4.4,vx:0,vz:0,vy:0,height:4.4,roll:0,pitch:0,yaw:0}}
export const distanceToPad=(s,p=PAD)=>Math.hypot(s.x-p.x,s.z-p.z);
export const canLand=(s,p=PAD)=>distanceToPad(s,p)<5.0;
export function nearestPad(s,available=DISTRICTS){return available.reduce((a,b)=>distanceToPad(s,a)<distanceToPad(s,b)?a:b)}
export function advance(s,input,dt,limits=LIMITS){
 dt=clamp(dt,0,.13);
 s.yaw=(s.yaw||0)+(input.turn||0)*dt*1.95+(input.swipeYaw||0);
 const f=forwardVector(s.yaw),r=rightVector(s.yaw),x=input.forward!==undefined?f.x*input.forward+r.x*(input.strafe||0):(input.x||0),z=input.forward!==undefined?f.z*input.forward+r.z*(input.strafe||0):(input.z||0);
 const len=Math.max(1,Math.hypot(x,z)),blend=1-Math.exp(-4.7*dt),speed=input.speed||13.5;
 s.vx+=(x/len*speed-s.vx)*blend;s.vz+=(z/len*speed-s.vz)*blend;
 s.height=clamp(s.height+(input.height||0)*dt*(input.climbRate||4),limits.low,limits.high);
 s.x=clamp(s.x+s.vx*dt,limits.minX,limits.maxX);s.z=clamp(s.z+s.vz*dt,limits.far,limits.near);s.y+=(s.height-s.y)*blend;
 if(s.x===limits.minX||s.x===limits.maxX)s.vx*=-.16;
 if([limits.far,limits.near].includes(s.z))s.vz*=-.16;
 const strafe=s.vx*r.x+s.vz*r.z,forward=s.vx*f.x+s.vz*f.z;s.roll+=(clamp(-strafe*.012+(input.turn||0)*.13,-.60,.60)-s.roll)*blend;s.pitch+=(clamp(-forward*.014,-.62,.62)-s.pitch)*blend;return s;
}
export function routeInput(s,p){const d=distanceToPad(s,p);return {x:(p.x-s.x)/Math.max(d,1),z:(p.z-s.z)/Math.max(d,1),height:0,speed:Math.min(42,d*2.4)}}
export const CAMERA_MODES=['Follow','Close','First person'];
export function nextCamera(mode){return (mode+1)%CAMERA_MODES.length}
export function cameraPose(s,mode,lookYaw=0,lookPitch=0){
 const yaw=(s.yaw||0)+lookYaw,f=forwardVector(yaw);
 if(mode===2){const {distance,height}=cameraBoom('drone',mode);return {position:[s.x+f.x*distance,s.y+height,s.z+f.z*distance],target:[s.x+f.x*18,s.y+Math.tan(lookPitch)*10,s.z+f.z*18]};}
 const {distance:back,height:rise}=cameraBoom('drone',mode);
 return {position:[s.x-f.x*back,s.y+rise+Math.sin(lookPitch)*back,s.z-f.z*back],target:[s.x+f.x*5.5,s.y+.22+Math.sin(lookPitch)*4,s.z+f.z*5.5]};
}
export function sweepPose(s,t){const x=clamp(t/5,0,1),a=x*Math.PI*.6;return {position:[118+Math.sin(a)*63,72-20*x,-90+86*Math.cos(a)],target:[113,16,-90]}}
const ORDER=[DISTRICTS[0],DISTRICTS[2],DISTRICTS[4],CONTACT,DISTRICTS[5],DISTRICTS[3],DISTRICTS[1]];
export const ROAD_LINKS=[...ORDER.map(d=>[LAUNCH,d]),...ORDER.map((d,i)=>[d,ORDER[(i+1)%ORDER.length]])];
export function roadDistance(s,a,b){const dx=b.x-a.x,dz=b.z-a.z,t=clamp(((s.x-a.x)*dx+(s.z-a.z)*dz)/(dx*dx+dz*dz),0,1);return Math.hypot(s.x-a.x-t*dx,s.z-a.z-t*dz)}
export const FAST_TRAVEL_SECONDS=3.8;
export function travelPose(from,to,t,clearance=22){
 const f=clamp(t,0,1),arrival=Number.isFinite(to.arrivalY)?to.arrivalY:4.4;if(f===1)return{x:to.x,y:arrival,z:to.z,yaw:headingToward(from,to)};const smooth=v=>v*v*(3-2*v),rise=smooth(clamp(f/.20,0,1)),move=smooth(clamp((f-.20)/.60,0,1)),fall=smooth(clamp((f-.80)/.20,0,1));
 const sky=Math.max(clearance,from.y,arrival),y=f<.20?from.y+(sky-from.y)*rise:f>.80?sky+(arrival-sky)*fall:sky;
 return {x:from.x+(to.x-from.x)*move,y,z:from.z+(to.z-from.z)*move,yaw:smoothAngle(from.yaw||0,headingToward(from,to),smooth(clamp(f/.2,0,1)))}
}
export function zoneNear(s,range=49){const p=nearestPad(s,[LAUNCH,...DISTRICTS,CONTACT]);return distanceToPad(s,p)<=range?p:null}
