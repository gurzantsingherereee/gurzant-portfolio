// Meter-based virtual companion formation. The pet stays to the side of the
// player, a little ahead in open ground, without becoming a walk blocker.
import {forwardVector,rightVector} from './flight.js';
const busyRoad=k=>/road|bridge|flyover|highway|junction|rail/i.test(k||'');
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export function companionSpot(player,side,probe,playerFloor){
 const f=forwardVector(player.yaw||0),r=rightVector(player.yaw||0),s=side===-1?-1:1;
 // Side preference avoids dancing between left/right every frame; try
 // the opposite side if a wall, traffic, curb or water occupies the first.
 // A narrow walkable shelf may be narrower than both lateral offsets.
 // Only after all original side candidates fail, try ahead or behind on
 // the same safe floor. The probe still checks obstacles, water and grade.
 for(const [sign,offset,ahead] of [[s,1.05,.88],[-s,1.05,.88],[s,1.28,.28],[-s,1.28,.28],[s,.88,-.44],[-s,.88,-.44],[s,.12,1.42],[s,.12,-1.42]]){
  const p=probe(player.x+r.x*sign*offset+f.x*ahead,player.z+r.z*sign*offset+f.z*ahead,player.y);
  if(p&&Math.abs(p.y-player.y)<.38&&(!busyRoad(p.kind)||busyRoad(playerFloor?.kind)))return {...p,side:sign}
 }return null
}
export function companionStep(position,target,player,dt,probe,playerFloor){
 const d=dist(position,target);if(d<.13||dt<=0)return null;
 const roadOkay=busyRoad(playerFloor?.kind),base=probe(position.x,position.z,position.y+.025,true);
 const pRoad=busyRoad(base?.kind),speed=Math.max(.65,Math.min(4.9,(d-.12)*2.4)),step=Math.min(d,dt*speed),heading=Math.atan2(target.x-position.x,target.z-position.z);
 const playerDistance=dist(position,player);
 // Try small collision-checked deviations rather than translating through a
 // building or the visitor when a reversal swaps sides.
 for(const offset of [0,.50,-.50,1,-1,1.65,-1.65]){
  const dx=Math.sin(heading+offset)*step,dz=Math.cos(heading+offset)*step;
  const mid=probe(position.x+dx*.50,position.z+dz*.50,position.y+.025),end=probe(position.x+dx,position.z+dz,(mid?.y??position.y)+.025);
  if(!mid||!end||Math.abs(mid.y-position.y)>.24||Math.abs(end.y-mid.y)>.24)continue;
  if(!roadOkay&&!pRoad&&(busyRoad(mid.kind)||busyRoad(end.kind)))continue;
  if(dist(end,player)<Math.min(.72,playerDistance+.02))continue;
  if(dist(mid,player)<Math.min(.64,playerDistance-.01))continue;
  if(dist(end,target)>d+.015&&Math.abs(offset)<1.6)continue;
  return {...end,yaw:Math.atan2(-dx,-dz),speed:step/Math.max(dt,.01)}
 }return null
}
