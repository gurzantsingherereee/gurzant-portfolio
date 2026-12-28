// Optional next-phase arcade boat controller. Not mounted by the current AIR
// entry. Physical state follows the shared water/clearance query; cosmetic
// pitch/roll/bob never move the collision envelope or invent a road floor.
import {SMALL_LAUNCH} from './boat-navigation.js';
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const approach=(a,b,d)=>a+clamp(b-a,-d,d);
const maxSpeed={sea:10,river:5.8,lake:3.2};
export function createBoatRideState(p,nav,hull=SMALL_LAUNCH){
 const q=nav.inspect(p,hull);if(!q.ok)return null;
 return{x:p.x,z:p.z,yaw:wrap(p.yaw),waterline:q.level,y:q.level,waterKind:q.kind,minDepth:q.minDepth,speed:0,vx:0,vz:0,rudder:0,pitch:0,roll:0,bob:0,blocked:null};
}
export function boatTouchInput(x,z){return{throttle:clamp(-(z||0),-1,1),turn:clamp(-(x||0),-1,1)};}
export function stepBoatRide(s,input,seconds,nav,{hull=SMALL_LAUNCH,time=0,nearBerth=false}={}){
 const dt=clamp(Number.isFinite(seconds)?seconds:0,0,.13);if(!dt)return s;
 const throttle=clamp(input?.throttle||0,-1,1),steer=clamp(input?.turn||0,-1,1);
 const limit=Math.min(maxSpeed[s.waterKind]||3.2,nearBerth||s.minDepth<.85?1.8:Infinity),old=s.speed||0;
 const desired=throttle>=0?throttle*limit:throttle*1.65;
 const acceleration=Math.sign(desired)!==Math.sign(old)||Math.abs(desired)<Math.abs(old)?2.4:1.6;
 let speed=approach(old,desired,acceleration*dt);
 if(!throttle){speed=approach(speed,0,.65*dt);if(Math.abs(speed)<.04)speed=0;}
 s.rudder=approach(s.rudder||0,steer,3.2*dt);
 // Rudder response is limited by water movement; reverse steering turns in
 // the opposite direction. Slow prop-wash maneuvering still has a small arc.
 const yaw=wrap(s.yaw+s.rudder*(.28+.85*Math.min(1,Math.abs(speed)/2.5))*Math.sign(speed||throttle||1)*dt);
 const oldPose={x:s.x,z:s.z,yaw:s.yaw},candidate={x:s.x-Math.sin(yaw)*speed*dt,z:s.z-Math.cos(yaw)*speed*dt,yaw};
 const move=nav.sweep(oldPose,candidate,hull);
 if(!move.ok){
  Object.assign(s,move.pose);
  s.speed=0;s.blocked=move.blocked?.why||'blocked';
  const safe=nav.inspect(move.pose,hull);if(safe.ok){s.waterline=safe.level;s.waterKind=safe.kind;s.minDepth=safe.minDepth;}
 }else{
  Object.assign(s,move.pose);s.speed=speed;s.blocked=null;
  s.waterline=move.surface.level;s.waterKind=move.surface.kind;s.minDepth=move.surface.minDepth;
 }
 s.y=s.waterline;s.vx=(s.x-oldPose.x)/dt;s.vz=(s.z-oldPose.z)/dt;
 const v=Math.abs(s.speed),wave=s.waterKind==='sea'?1:s.waterKind==='river'?.42:.20,f=1-Math.exp(-4*dt);
 s.pitch+=(clamp(v*.012,-.025,.085)-s.pitch)*f;
 s.roll+=(-s.rudder*Math.min(v*.02,.075)-s.roll)*f;
 s.bob=Math.sin(time*2.2+s.x*.12+s.z*.05)*.025*wave;
 return s;
}
export function canDisembarkBoat(s,berth,walkerFloor,nav,hull=SMALL_LAUNCH){
 // Only an explicit, local, measured berth can return to walking; merely
 // reaching shallow water never moves the avatar to an arbitrary safe shore.
 if(!s||!berth||!berth.boat||!berth.walk||typeof walkerFloor!=='function'||Math.abs(s.speed)>.22)return false;
 if(Math.hypot(s.x-berth.boat.x,s.z-berth.boat.z)>.65)return false;
 const pose=nav.inspect(s,hull),walk=walkerFloor(berth.walk.x,berth.walk.z,{priorY:berth.walk.y});
 return !!(pose.ok&&walk&&Number.isFinite(walk.y)&&Math.abs(walk.y-berth.walk.y)<.18&&Math.hypot(s.x-berth.walk.x,s.z-berth.walk.z)<2.6);
}
