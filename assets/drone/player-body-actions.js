// Body poses preserve stationary sit/crouch; a jump starts actual collision-
// checked vertical motion in advanceWalk and never bypasses a wall or water.
import {pedestrianClear,beginWalkJump} from './pedestrian.js';
const durations={sit:.34,crouch:.28,jump:.82};
export function clearBodyAction(state){delete state.bodyAction;delete state.walkAir}
export function beginBodyAction(state,kind,time,obstacles,surface){
 if(!Object.hasOwn(durations,kind)||state.bodyAction?.kind==='jump'||state.walkAir)return false;
 if(kind==='jump')return beginWalkJump(state,time,obstacles,surface);
 if(state.bodyAction?.kind===kind){state.bodyAction.returning=true;state.bodyAction.start=time;state.bodyAction.fromProgress=state.bodyAction.progress;return true}
 const y=state.y-.025,r=kind==='sit'?.78:.58;
 for(const [dx,dz] of [[0,0],[r,0],[-r,0],[0,r],[0,-r],[r*.71,r*.71],[-r*.71,-r*.71],[r*.71,-r*.71],[-r*.71,r*.71]]){
  const floor=surface(state.x+dx,state.z+dz,{priorY:state.y});
  if(!floor||Math.abs(floor.y-y)>.10)return false;
 }
 if(!pedestrianClear(state,obstacles,r))return false;
 state.vx=state.vz=0;state.bodyAction={kind,start:time,progress:0};return true;
}
export function tickBodyAction(state,time,move=false){
 const action=state.bodyAction;if(!action||action.kind==='jump'&&action.physical)return;
 if(move&&action.kind!=='jump'){clearBodyAction(state);return}
 const u=Math.max(0,Math.min(1,(time-action.start)/durations[action.kind]));
 action.progress=action.returning?action.fromProgress*(1-u):u;
 if(action.returning&&u===1){clearBodyAction(state);return}
 if(action.kind==='jump'&&action.progress===1)clearBodyAction(state);
}
