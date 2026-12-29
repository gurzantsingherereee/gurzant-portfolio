// Safe local owned-road-ride recovery on the existing measured world.
// No remote respawn, damage repair, gameplay reset, economic action or water
// teleport. A caller applies the returned pose synchronously or does nothing.
import {RIDE_SHAPES,safeGroundSpawn} from './manual-traffic.js';
const MAX_DISTANCE=4,STEP=.16;
const finite=p=>p&&[p.x,p.y,p.z,p.yaw].every(Number.isFinite);
const forward=yaw=>({x:-Math.sin(yaw),z:-Math.cos(yaw)});
const right=yaw=>({x:Math.cos(yaw),z:-Math.sin(yaw)});
const localDistance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const shapeFor=s=>({kind:'box',width:s.w,height:s.h,depth:s.l,offsetY:s.h/2});
const DRY=new Set(['road','ground','sidewalk','flyover','bridge','raised road','junction','quay','plaza','landing pad','walk path','metro footpath','marina pier']);
const fail=reason=>({ok:false,reason});
const boxValid=b=>b&&[b.minX,b.maxX,b.minY,b.maxY,b.minZ,b.maxZ].every(Number.isFinite)&&b.maxX>=b.minX&&b.maxY>=b.minY&&b.maxZ>=b.minZ;
function merge(a,b){return [...new Set([...a,...b])]}
function movingObstacle(v){const p=v.pose,s=v.shape;return{id:v.id,kind:v.kind||'vehicle',position:{x:p.x,y:p.y,z:p.z},yaw:p.yaw||0,shape:shapeFor(s)};}
function groundBody(p){return{x:p.x,y:p.y-.1,z:p.z}}
function supportedDeck(b,a,c,s){
 // Actual approved manual controller uses the vehicle's tilted wheel plane
 // at the overlapping deck section. A ramp's segmented deck AABB can rise
 // .3 m above its centre without intersecting the actual vehicle. Match
 // that measured support rule at BOTH endpoints, not a blanket deck waiver.
 function floorAt(p){
  const cx=(b.minX+b.maxX)/2,cz=(b.minZ+b.maxZ)/2,f=forward(p.yaw),r=right(p.yaw),dx=cx-p.x,dz=cz-p.z;
  const clamp=(v,m)=>Math.max(-m,Math.min(m,v));
  return p.y-.1+clamp(dx*f.x+dz*f.z,s.l/2)*Math.sin(p.pitch||0)+clamp(dx*r.x+dz*r.z,s.w/2)*Math.sin(p.roll||0);
 }
 const x=floorAt(a),y=floorAt(c);
 return b.kind==='transport-deck'&&x>=b.maxY-(a.groundKind==='road'?.42:.18)&&y>=b.maxY-(c.groundKind==='road'?.42:.18)||b.kind==='transport-median'&&b.maxY-Math.min(x,y)<=.20;
}
function uprightEnvelope(shape,p){
 // Same-location righting needs the rotational envelope, not just the final
 // upright box. Roll/pitch are visual/ground values in the current controller.
 const roll=Math.abs(p.roll||0)>.45,pitch=Math.abs(p.pitch||0)>.4;
 return{...shape,w:roll?Math.hypot(shape.w,shape.h):shape.w,l:pitch?Math.hypot(shape.l,shape.h):shape.l,h:Math.max(shape.h,roll?Math.hypot(shape.w,shape.h):0,pitch?Math.hypot(shape.l,shape.h):0)};
}
function footprint(p,s,surfaceAt){
 const f=forward(p.yaw),r=right(p.yaw),floor=p.y-.1;
 // Wheels checked by safeGroundSpawn. Also check the complete projected
 // outer recovery footprint, including bumper corners and every 0.4m strip,
 // so a short water gap or missing deck cannot be skipped by the wheelbase.
 const nx=Math.ceil(s.w/.4),nz=Math.ceil(s.l/.4);
 for(let i=0;i<=nx;i++)for(let j=0;j<=nz;j++){
  const a=(i/nx-.5)*s.w,b=(j/nz-.5)*s.l,expected=floor+a*Math.sin(p.roll||0)+b*Math.sin(p.pitch||0),
   q=surfaceAt(p.x+r.x*a+f.x*b,p.z+r.z*a+f.z*b,expected);
  if(!q||!DRY.has(q.kind)||!Number.isFinite(q.y)||Math.abs(q.y-expected)>.20)return false;
 }
 return true;
}
/**
 * Synchronous verified plan only. For recovery the actual Rapier swept
 * shape adapter is required; unavailable/failed queries deny recovery.
 * surfaceAt, nearbyBoxes, trafficAt are the existing world queries.
 */
export function planRideRecovery(state,{surfaceAt,nearbyBoxes,trafficAt,physics,nearestRoad,reason='stuck'}={}){
 const shape=Object.hasOwn(RIDE_SHAPES,state?.rideMode)?RIDE_SHAPES[state.rideMode]:null;
 if(!shape||!finite(state)||!['stuck','flip'].includes(reason))return fail('not-owned-road-ride');
 if(Math.abs(state.groundSpeed||0)>.5||Math.hypot(state.vx||0,state.vz||0)>.5)return fail('stop-first');
 if(typeof surfaceAt!=='function'||typeof nearbyBoxes!=='function'||typeof trafficAt!=='function')return fail('surface-unavailable');
 if(typeof physics?.overlap!=='function'||typeof physics?.sweep!=='function'||physics.engine!=='rapier3d')return fail('physics-unavailable');
 try{
  // Preserve exact deck and original yaw. Do not look for another floor if
  // the existing ride is inside water, a wall or completely unsupported.
  function local(p){const boxes=nearbyBoxes(p),traffic=trafficAt(p);if(!Array.isArray(boxes)||!boxes.every(boxValid)||!Array.isArray(traffic))throw Error('invalid local collision queries');
   const visible=traffic.filter(v=>v?.pose?.visible);if(visible.some(v=>!finite({...v.pose,yaw:v.pose.yaw||0})||!v.shape||![v.shape.w,v.shape.l,v.shape.h].every(x=>Number.isFinite(x)&&x>0)))throw Error('invalid moving obstacles');
   return{boxes,traffic:visible};
  }
  function checked(p,hint){
   const q=surfaceAt(p.x,p.z,hint);if(!q||!DRY.has(q.kind)||!Number.isFinite(q.y)||Math.abs(q.y-hint)>.19)return null;
   const context=local(p),spawn=safeGroundSpawn({x:p.x,z:p.z,y:q.y,yaw:p.yaw,exact:true},state.rideMode,{surfaceAt,staticBoxes:context.boxes,traffic:context.traffic});
   if(!spawn||Math.abs(spawn.y-.1-hint)>.19||!footprint(spawn,shape,surfaceAt))return null;
   const boxes=context.boxes.filter(b=>!supportedDeck(b,spawn,spawn,shape)),obstacles=context.traffic.map(movingObstacle);
   if(physics.overlap({position:groundBody(spawn),shape:shapeFor(shape),boxes,obstacles,yaw:spawn.yaw})!==null)return null;
   return{pose:spawn,context};
  }
  const first=checked(state,state.y-.1);if(!first)return fail('unsafe-current-position');
  function finish(path,how){
   const p=path.at(-1);return{ok:true,reason:how,distance:localDistance(state,p),path:path.map(q=>({...q})),pose:{...p,groundSpeed:0,vx:0,vz:0,vy:0,rideCollision:false,rideDamage:state.rideDamage?{...state.rideDamage}:state.rideDamage??null,walking:false}};
  }
  // Flip/righting is an in-place correction, never a remote replacement.
  // Check the largest rotational body envelope against actual neighbours.
  if(reason==='flip'||Math.abs(state.roll||0)>.45||Math.abs(state.pitch||0)>.4){
   const p=first.pose,envelope=uprightEnvelope(shape,state),boxes=first.context.boxes.filter(b=>!supportedDeck(b,p,p,shape)),obstacles=first.context.traffic.map(movingObstacle);
   if(!footprint(p,envelope,surfaceAt)||physics.overlap({position:groundBody(p),shape:shapeFor(envelope),boxes,obstacles,yaw:p.yaw})!==null)return fail('righting-clearance');
   return finish([p],'upright');
  }
  const targets=[],road=nearestRoad?.({...state,levelAware:true}),f=forward(state.yaw),r=right(state.yaw);
  if(road&&[road.x,road.y,road.z].every(Number.isFinite)&&Math.abs(road.y-(state.y-.1))<.24&&localDistance(road,state)>=.55&&localDistance(road,state)<=MAX_DISTANCE)targets.push({x:road.x,z:road.z});
  // A short local release along the current heading before any lateral
  // reposition; no arbitrary far search or teleport through scenery.
  for(const d of [1.15,2.3,3.45])for(const sign of [-1,1])targets.push({x:state.x+f.x*sign*d,z:state.z+f.z*sign*d});
  for(const d of [.9,1.8,2.7])for(const sign of [-1,1])targets.push({x:state.x+r.x*sign*d,z:state.z+r.z*sign*d});
  for(const target of targets){
   const distance=localDistance(state,target),steps=Math.ceil(distance/STEP);if(!steps||distance>MAX_DISTANCE)continue;
   let previous=first,clear=true,path=[first.pose];
   for(let i=1;i<=steps;i++){
    const t=i/steps,p={x:state.x+(target.x-state.x)*t,z:state.z+(target.z-state.z)*t,yaw:state.yaw};
    const next=checked(p,previous.pose.y-.1);if(!next){clear=false;break}
    // Same-layer continuous small steps. No high step, gap or direct jump.
    if(Math.abs(next.pose.y-previous.pose.y)>.12){clear=false;break}
    const boxes=merge(previous.context.boxes,next.context.boxes).filter(b=>!supportedDeck(b,previous.pose,next.pose,shape)),
      obstacles=merge(previous.context.traffic,next.context.traffic).map(movingObstacle);
    const hit=physics.sweep({from:groundBody(previous.pose),to:groundBody(next.pose),shape:shapeFor(shape),boxes,obstacles,fromYaw:state.yaw,toYaw:state.yaw,yaw:state.yaw,skin:.002});
    if(hit!==null){clear=false;break}
    path.push(next.pose);previous=next;
   }
   if(clear)return finish(path,'local-release');
  }
  return fail('no-safe-local-route');
 }catch{return fail('collision-query-unavailable')}
}
export const RIDE_RECOVERY_MAX_DISTANCE=MAX_DISTANCE;
