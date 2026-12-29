// One physical personal road ride survives dismounting. The caller supplies
// measured surfaces and collision queries; there is no distant teleport.
import {RIDE_SHAPES,safeGroundSpawn} from './manual-traffic.js';
import {safeWalkSpawn} from './pedestrian.js';
const valid=p=>p&&[p.x,p.y,p.z,p.yaw??0].every(Number.isFinite);
const shape=p=>valid(p)&&Object.hasOwn(RIDE_SHAPES,p.rideMode)?RIDE_SHAPES[p.rideMode]:null,right=p=>({x:Math.cos(p.yaw||0),z:-Math.sin(p.yaw||0)}),forward=p=>({x:-Math.sin(p.yaw||0),z:-Math.cos(p.yaw||0)});
export function parkedRideBounds(p){
 const s=shape(p);if(!s)return null;
 const r=right(p),f=forward(p),corners=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([a,b])=>({x:p.x+r.x*a*s.w/2+f.x*b*s.l/2,z:p.z+r.z*a*s.w/2+f.z*b*s.l/2}));
 return{kind:'own parked ride',minX:Math.min(...corners.map(v=>v.x)),maxX:Math.max(...corners.map(v=>v.x)),minZ:Math.min(...corners.map(v=>v.z)),maxZ:Math.max(...corners.map(v=>v.z)),minY:p.y-.1,maxY:p.y-.1+s.h,corners,groundYaw:p.yaw,groundWidth:s.w,groundLength:s.l};
}
export function parkOwnedRide(p,obstacles,surface,{groundSurface,staticBoxes=[],traffic=[],canExit}={}){
 const s=shape(p);if(!s||Math.abs(p.groundSpeed||0)>.5||Math.hypot(p.vx||0,p.vz||0)>.5||Math.abs(p.pitch||0)>.35||Math.abs(p.roll||0)>.35)return null;
 if(groundSurface&&!safeGroundSpawn({x:p.x,z:p.z,y:p.y-.1,yaw:p.yaw||0,exact:true},p.rideMode,{surfaceAt:groundSurface,staticBoxes,traffic}))return null;
 const car={x:p.x,y:p.y,z:p.z,yaw:p.yaw||0,pitch:p.pitch||0,roll:p.roll||0,rideMode:p.rideMode,groundKind:p.groundKind,rideDamage:p.rideDamage?{...p.rideDamage}:null,groundSpeed:0,vx:0,vz:0};
 const body=parkedRideBounds(car),r=right(car),f=forward(car);
 for(const side of [1,-1])for(const offset of [0,.45,-.45]){
  const x=car.x+r.x*side*(s.w/2+.55)+f.x*offset,z=car.z+r.z*side*(s.w/2+.55)+f.z*offset;
  const spawn=safeWalkSpawn({...car,x,z},[...obstacles,body],surface,0);
  if(spawn&&Math.abs(spawn.y-car.y)<.43&&(!canExit||canExit(car,spawn)===true))return{car,spawn};
 }
 return null;
}
export function parkedRideNearby(p,parked){
 const s=shape(parked);if(!s||!valid(p)||p.rideMode!=='walk'||Math.abs(p.y-parked.y)>.43)return false;
 const r=right(parked),f=forward(parked),x=p.x-parked.x,z=p.z-parked.z;
 const side=Math.abs(x*r.x+z*r.z),along=Math.abs(x*f.x+z*f.z);
 return side<=s.w/2+1.25&&side>=s.w/2+.18&&along<=s.l/2+.4;
}

// Verify the adjacent parked vehicle is still safely supported and free of
// other traffic; exact location only, no alternate spawn or repair. The host
// supplies the same wall/door approach check already used by its E action.
export function reenterParkedRide(player,parked,{surfaceAt,staticBoxes=[],traffic=[],canApproach}={}){
 if(!parkedRideNearby(player,parked)||typeof surfaceAt!=='function'||typeof canApproach!=='function'||canApproach(player,parked)!==true)return null;
 const p=safeGroundSpawn({x:parked.x,y:parked.y-.1,z:parked.z,yaw:parked.yaw,exact:true},parked.rideMode,{surfaceAt,staticBoxes,traffic});
 return p?{...p,rideDamage:parked.rideDamage?{...parked.rideDamage}:parked.rideDamage??null}:null;
}
