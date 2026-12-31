// Navigation owns floor/collision queries. Presentation interpolates only
// between accepted nearby positions and never performs another floor search.
export function characterMotion(){
 return {plannedAt:-Infinity,duration:0,nextPose:-Infinity,seenAt:-Infinity,speed:0,fromX:0,fromY:0,fromZ:0,toX:0,toY:0,toZ:0,fromYaw:0,yawDelta:0}
}
export function presentCharacter(obj,m,t){
 if(!m.duration)return;const k=Math.max(0,Math.min(1,(t-m.plannedAt)/m.duration));
 obj.position.set(m.fromX+(m.toX-m.fromX)*k,m.fromY+(m.toY-m.fromY)*k,m.fromZ+(m.toZ-m.fromZ)*k);
 const a=k*k*(3-2*k);obj.rotation.y=m.fromYaw+m.yawDelta*a;if(k>=1)m.duration=0
}
export function planCharacter(obj,m,t,x,y,z,yaw,seconds){
 const p=obj.position;m.fromX=p.x;m.fromY=p.y;m.fromZ=p.z;m.toX=x;m.toY=y;m.toZ=z;m.fromYaw=obj.rotation.y;
 const angle=yaw-m.fromYaw;m.yawDelta=Math.atan2(Math.sin(angle),Math.cos(angle));m.plannedAt=t;
 m.duration=(Math.abs(x-p.x)+Math.abs(y-p.y)+Math.abs(z-p.z)+Math.abs(m.yawDelta))>1e-6?seconds:0
}
export function duePose(m,t,hz){
 if(t+.000001<m.nextPose)return false;const d=1/hz;m.nextPose=m.nextPose===-Infinity||t-m.nextPose>=d?t+d:m.nextPose+d;return true
}
export function residentPoseRate(real,distance,lite){
 // Only the existing 3/4 upgraded near rigs get this path. Far and fallback
 // residents keep a cheap pose rate independently of their identity or visit data.
 return !real||distance>22?6:distance>10?12:lite?18:24
}

// The visible body follows accepted movement, not the independent camera/steer
// yaw. In an idle turn, rotate by the user's control change; on stop retain the
// facing just reached instead of snapping back through 180 degrees.
const shortAngle=a=>Math.atan2(Math.sin(a),Math.cos(a));
export function walkBodyFacing(state,previous,dt){
 const control=Number.isFinite(state.yaw)?state.yaw:0,vx=state.vx||0,vz=state.vz||0,moving=Math.hypot(vx,vz)>.16;
 const target=moving?Math.atan2(-vx,-vz):control;
 if(!previous)return{yaw:target,control};
 const yaw=moving?previous.yaw+shortAngle(target-previous.yaw)*(1-Math.exp(-13*Math.max(0,Math.min(.14,dt)))):previous.yaw+shortAngle(control-previous.control);
 return{yaw,control};
}
// The authored NPC paths stay authoritative for navigation/collision. Pace the
// animation from the accepted root movement between actual pose updates, not
// a speed based on a shorter simulation dt. A zero-dt second world update
// cannot replace a walk with idle in the same rendered frame.
const residentTravel=new WeakMap();
export function animateResidentTravel(obj,t,requestedSpeed=0,phase=0){
 const ch=obj?.userData?.character;if(!ch||typeof ch.animate!=='function'||!Number.isFinite(t))return 0;
 const p=obj.position,old=residentTravel.get(obj),requested=Number.isFinite(requestedSpeed)?Math.max(0,requestedSpeed):0;
 const same=old?.animate===ch.animate,dt=same?t-old.t:NaN;
 if(same&&Math.abs(dt)<1e-7)return old.speed;
 let speed=requested;
 if(same&&dt>0&&dt<=.45){
  const distance=Math.hypot(p.x-old.x,p.z-old.z);
  // A discontinuity from chunk selection or a world reset is not a stride.
  if(distance<=Math.max(.45,Math.max(requested,old.speed)*dt*2.5))speed=requested<=.05?0:distance/Math.min(.25,dt);
 }
 residentTravel.set(obj,{x:p.x,z:p.z,t,speed,animate:ch.animate});
 ch.animate(t,speed,phase);return speed;
}
