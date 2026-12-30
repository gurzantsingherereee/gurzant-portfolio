import {cameraBoom} from './camera-profiles.js';
// Keep the surveyed controller authoritative for road/grade/landing constraints;
// Rapier adds continuous narrow-phase contacts and bounded craft rebound.
export const DRONE_BODY=Object.freeze({kind:'sphere',radius:.49});
export const WALK_BODY=Object.freeze({kind:'capsule',radius:.34,height:1.72,offsetY:.86});
const finite=v=>Number.isFinite(v),clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function continuousDroneMove(s,old,boxes,physics){
 if(!physics||Math.hypot(s.x-old.x,s.y-old.y,s.z-old.z)<.001)return null;
 const hit=physics.sweep({from:old,to:s,shape:DRONE_BODY,boxes});
 if(!hit||!finite(hit.toi))return null;
 const n=hit.normal||{},len=Math.hypot(n.x||0,n.y||0,n.z||0);
 if(!len)return null;
 const normal={x:n.x/len,y:n.y/len,z:n.z/len},delta={x:s.x-old.x,y:s.y-old.y,z:s.z-old.z};
 // Exit and tangential contacts do not pin the craft to a wall.
 if(delta.x*normal.x+delta.y*normal.y+delta.z*normal.z>=-.00001)return null;
 const distance=Math.hypot(delta.x,delta.y,delta.z),t=clamp(hit.toi-.015/Math.max(distance,.015),0,1);
 for(const k of ['x','y','z'])s[k]=old[k]+delta[k]*t;
 const v={x:s.vx||0,y:s.vy||0,z:s.vz||0},into=v.x*normal.x+v.y*normal.y+v.z*normal.z;
 if(into<0){s.vx=v.x-1.16*into*normal.x;s.vz=v.z-1.16*into*normal.z;s.vy=v.y-1.16*into*normal.y;}
 if(Math.abs(normal.y)>.45)s.height=s.y;
 return {...hit,normal};
}
export function walkerSweepBlocked(physics,from,to,obstacles){
 if(!physics||Math.hypot(to.x-from.x,to.z-from.z)<.001)return false;
 // Low kerbs and supporting floors are already handled by measured walkSurface.
 const boxes=obstacles.filter(b=>b.maxY>Math.min(from.y,to.y)+.25&&b.minY<Math.max(from.y,to.y)+1.72);
 return !!physics.sweep({from,to,shape:WALK_BODY,boxes});
}
// Actual view offsets in metres relative to measured player ride. First
// Person no longer hides the vehicle while still using a third-person eye.
export function groundRideCameraPose(s,mode,index=0,lookYaw=0,lookPitch=0,speed=0){
 const yaw=s.yaw||0,look=yaw+lookYaw,f={x:-Math.sin(look),z:-Math.cos(look)},right={x:Math.cos(yaw),z:-Math.sin(yaw)};
 if(index===2){const {distance:along,height:h}=cameraBoom(mode,index),side=mode==='car'?.31:mode==='jeep'?.42:0;
  const eye=[s.x+right.x*side-Math.sin(yaw)*along,s.y+h,s.z+right.z*side-Math.cos(yaw)*along];return{position:eye,target:[eye[0]+f.x*12,eye[1]+Math.tan(lookPitch)*7,eye[2]+f.z*12]};}
 const {distance,height:baseHeight}=cameraBoom(mode,index,speed),height=baseHeight+Math.sin(lookPitch)*2.8;
 return{position:[s.x-f.x*distance,s.y+height,s.z-f.z*distance],target:[s.x+f.x*7,s.y+1+Math.sin(lookPitch)*2.5,s.z+f.z*7]};
}
