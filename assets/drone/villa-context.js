// Only physically authored and verified standing points, on the current
// floor within arm's reach and with an unobstructed walking-height segment.
// They use the existing E/tap interaction resolver rather than a second UI.
import {segmentHit} from './collision.js';
export function villaInteractionPoints(state,points,query){
 if(!state||!Number.isFinite(state.y)||!Number.isFinite(state.x)||!Number.isFinite(state.z)||!Array.isArray(points))return [];
 const from=[state.x,state.y+.73,state.z],out=[];
 for(const p of points){
  if(!p?.id||!Number.isFinite(p.x)||!Number.isFinite(p.y)||!Number.isFinite(p.z)||Math.abs(state.y-p.y)>.28||Math.hypot(state.x-p.x,state.z-p.z)>1.65)continue;
  const to=[p.x,p.y+.73,p.z],boxes=typeof query==='function'?query({x:from[0],y:from[1],z:from[2]},{x:to[0],y:to[1],z:to[2]},.08):[];
  if(boxes?.some(b=>{const t=segmentHit(from,to,b,.03);return t!==null&&t<.96}))continue;
  out.push(p);
 }
 return out;
}
