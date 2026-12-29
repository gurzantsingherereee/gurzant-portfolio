// Fictional controller actors are real dynamic occupancy, not static colliders.
// Bound the incoming list and reject invalid values before the traffic solver.
import {aabb} from './collision.js';
export const EXTERNAL_TRAFFIC_MAX=12;
export function externalTrafficPoses(state){
 const input=state?.externalTraffic;if(!Array.isArray(input))return [];
 const result=[];
 for(const p of input.slice(0,EXTERNAL_TRAFFIC_MAX)){
  const f=p?.footprint;
  if(!p||p.visible===false||![p.x,p.y,p.z,p.yaw,f?.w,f?.l,f?.h].every(Number.isFinite)||f.w<=0||f.l<=0||f.h<=0||f.w>6||f.l>20||f.h>7)continue;
  result.push({x:p.x,y:p.y,z:p.z,yaw:p.yaw,visible:true,footprint:{w:f.w,l:f.l,h:f.h},id:typeof p.id==='string'?p.id.slice(0,80):undefined});
 }return result;
}
export function externalVehicleBounds(state,radius=24){
 return externalTrafficPoses(state).filter(p=>Math.hypot(state.x-p.x,state.z-p.z)<radius).map(p=>{
 const f=p.footprint,c=Math.abs(Math.cos(p.yaw)),s=Math.abs(Math.sin(p.yaw));return {...aabb(p.x,p.y+f.h/2,p.z,c*f.w+s*f.l,f.h,s*f.w+c*f.l),kind:'external vehicle',id:p.id};
 });
}
