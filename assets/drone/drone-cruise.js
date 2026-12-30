// Optional REAL-TIME flight assistance for long distances. Coordinates still
// advance through the original flight controller and collision sweep. No
// time compression, skipped chunks, teleport, or automatic landing.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const finitePoint=p=>Number.isFinite(p?.x)&&Number.isFinite(p?.z);
export const CRUISE_MAX_SPEED=220; // 792 km/h arcade air travel, at altitude only.
export const CRUISE_LONG_DISTANCE=2000;
export function createCruiseTarget(state,destination,{bounds,clearance=60}={}){
 if(!finitePoint(state)||!finitePoint(destination)||!Number.isFinite(state.y)||!bounds)return null;
 const b={minX:bounds.minX,maxX:bounds.maxX,minZ:bounds.far??bounds.minZ,maxZ:bounds.near??bounds.maxZ};
 if(!Object.values(b).every(Number.isFinite)||destination.x<b.minX+2||destination.x>b.maxX-2||destination.z<b.minZ+2||destination.z>b.maxZ-2)return null;
 const distance=Math.hypot(destination.x-state.x,destination.z-state.z);
 if(distance<12)return null;
 return{target:{x:destination.x,z:destination.z,id:destination.id??'',name:destination.name??'Cruise destination'},distance,long:distance>=CRUISE_LONG_DISTANCE,clearance:clamp(clearance,20,220),arrived:false};
}
/** Desired continuous movement for the current fixed step; caller still applies
 * the normal swept hull and terrain solver. Slow when approaching, never snap
 * the final pose. The altitude is kept rather than auto-descending on arrival.
 */
export function cruiseCommand(state,plan,{floorAt,bounds}={}){
 const p=plan?.target;
 if(!finitePoint(state)||!finitePoint(p)||!Number.isFinite(state.y)||typeof floorAt!=='function')return{valid:false};
 const dx=p.x-state.x,dz=p.z-state.z,d=Math.hypot(dx,dz),speed=Math.hypot(state.vx||0,state.vz||0),u=d>1e-5?dx/d:0,v=d>1e-5?dz/d:0;
 if(d<2.4&&speed<1.7)return{valid:true,arrived:true,distance:d};
 const floor=floorAt(state.x,state.z);if(!Number.isFinite(floor))return{valid:false};
 const sight=Math.min(d,Math.max(25,speed*3+25));
 let ahead=floor;for(const fraction of [.25,.5,.75,1]){const h=floorAt(state.x+u*sight*fraction,state.z+v*sight*fraction);if(!Number.isFinite(h))return{valid:false};ahead=Math.max(ahead,h)}
 const agl=Math.max(0,state.y-floor),vertical=plan.long?975:Math.max(45,plan.clearance);
 const ceiling=Number.isFinite(bounds?.high)?bounds.high:floor+3500;
 // Never command an altitude above the permitted ceiling. If the clearance
 // cannot be met, stop horizontal assistance and climb only within limits.
 const targetY=Math.min(ceiling,Math.max(floor,ahead)+vertical);
 const error=targetY-state.y;
 const climbRate=clamp(4+agl*.08,4,45);
 const height=clamp(error/Math.max(2,climbRate*.35),-1,1);
 const safe=state.y>=ahead+(plan.long?Math.max(120,plan.clearance):Math.max(25,vertical-8));
 const cap=plan.long?Math.min(CRUISE_MAX_SPEED,35+agl*.15):Math.min(80,35+agl*.12);
 const goal=safe?Math.min(cap,Math.sqrt(2*35*d),d*2.4):0;
 const accel=Math.min(1,d);
 return{valid:true,arrived:false,distance:d,yaw:d>1e-5?Math.atan2(-dx,-dz):(state.yaw||0),input:{x:goal>0?u*accel:0,z:goal>0?v*accel:0,height,climbRate,speed:goal||1},targetY,maxKmh:goal*3.6};
}
