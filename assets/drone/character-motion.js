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
