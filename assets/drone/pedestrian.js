import {TERRAIN_EDGE_STEP,terrainEdgeRecord} from './regional-travel-surface.js';
import {attrIfChanged} from './hud-dom.js';
import {cameraBoom} from './camera-profiles.js';
import {walkerSweepBlocked} from './physics-gameplay.js';
import {ORGANIC_V2,organicRuntimeFloor,activeTerrain} from './planning/organic-runtime.js';
import {organicMinimap,organicMapPercent} from './planning/organic-plan.js';
import {roomForWalkEntrance} from './walk-entrances.js';
import {METRO_LOOP,METRO_STATIONS,METRO_SURFACE,metroWalkSurface} from './metro-network.js';
// Street locomotion and context helpers for the fictional portfolio city.
// Coordinates match the existing authored geometry. No procedural street geometry is added.
import {DISTRICTS,CONTACT,LAUNCH,ROAD_LINKS,LIMITS,forwardVector,rightVector,clamp} from './flight.js';
import {roadRoutes,downtownHighway,ROAD_WIDTH,railRoutes,nearestPathPoint,junctionApproach,JUNCTION_RADIUS,districtStreetRoutes,localStreetFloor,stationPedestrianLinks,distanceToMetroAccess,HIGHWAY_DECK,HIGHWAY_WIDTH,HIGHWAY_MEDIAN} from './traffic-paths.js';
import {OLD_BAZAAR_LAYOUT,OLD_BAZAAR_COLLIDERS,bazaarPropEnvelope} from './bazaar/layout.js';
import {AVENUE} from './avenue/layout.js';
const tech=DISTRICTS.find(d=>d.id==='tech'),food=DISTRICTS.find(d=>d.id==='food'),beauty=DISTRICTS.find(d=>d.id==='beauty');
import architecture from './planning/organic-architecture-data.json' with {type:'json'};
import backlots from './planning/organic-backlot-data.json' with {type:'json'};
const pads=[LAUNCH,...DISTRICTS,CONTACT],R=.34,HEIGHT=1.72,STEP=.24;
const physicalLots=new Map([...architecture.lots,...backlots.lots].map(l=>[l.id,l.corners||l.building?.corners]));
const boxKey=b=>[b.minX,b.maxX,b.minY,b.maxY,b.minZ,b.maxZ].map(x=>x.toFixed(4)).join(',');
const bazaarBoxes=new Map();
for(let i=0;i<OLD_BAZAAR_LAYOUT.houses.length;i++){
 const h=OLD_BAZAAR_LAYOUT.houses[i],old=OLD_BAZAAR_COLLIDERS[i],s=h.scale||1,c=Math.cos(h.yaw),n=Math.sin(h.yaw);
 // Decoded original House_2/3/4 actual geometry below pedestrian head height:
 // X +/-4.37, Z -3.295..4.165; the larger +5.13 awning overhang is above the walker.
 const corners=[[-4.38,-3.31],[4.38,-3.31],[4.38,4.18],[-4.38,4.18]].map(([x,z])=>({x:food.x+h.x+s*(x*c+z*n),z:food.z+h.z+s*(-x*n+z*c)}));
 const key=boxKey({...old,minX:old.minX+food.x,maxX:old.maxX+food.x,minZ:old.minZ+food.z,maxZ:old.maxZ+food.z});
 bazaarBoxes.set(key,corners);
}
const walkBoxCache=new WeakMap();
export function prepareWalkObstacles(obstacles=[]){return obstacles.map(b=>{if(walkBoxCache.has(b))return walkBoxCache.get(b);
 const corners=physicalLots.get(b.id)||(!b.id&&[b.minX,b.maxX,b.minY,b.maxY,b.minZ,b.maxZ].every(Number.isFinite)&&b.minZ<food.z+63&&b.maxZ>food.z-63?bazaarBoxes.get(boxKey(b)):null);
 const out=corners?.length>=3?{...b,corners,minX:Math.min(...corners.map(p=>p.x)),maxX:Math.max(...corners.map(p=>p.x)),minZ:Math.min(...corners.map(p=>p.z)),maxZ:Math.max(...corners.map(p=>p.z))}:b;
 walkBoxCache.set(b,out);return out;});}
const roadPaths=roadRoutes();
function nearSegment(x,z,a,b){
 const dx=b.x-a.x,dz=b.z-a.z,n=dx*dx+dz*dz||1;
 const f=clamp(((x-a.x)*dx+(z-a.z)*dz)/n,0,1);
 const xx=a.x+dx*f,zz=a.z+dz*f;return {x:xx,z:zz,y:a.y+(b.y-a.y)*f,d:Math.hypot(x-xx,z-zz)};
}
export function distanceToPath(x,z,points){
 let hit=null;for(let i=1;i<points.length;i++){const q=nearSegment(x,z,points[i-1],points[i]);if(!hit||q.d<hit.d)hit=q}return hit;
}
export function walkSurface(x,z,{priorY=null}={}){
 if(x<LIMITS.minX+R||x>LIMITS.maxX-R||z<LIMITS.far+R||z>LIMITS.near-R)return null;
 const metro=metroWalkSurface(x,z,{priorY});if(metro)return metro;
 if(ORGANIC_V2)return organicRuntimeFloor(x,z,{priorY});
 // Actual Downtown flyover is at Y=6.50. At ground level the same XY is UNDER the deck, not atop it.
 const high=distanceToPath(x,z,downtownHighway.points),local=localStreetFloor(x,z,priorY);
 if(local&&local.y>.25&&priorY!==null&&Math.abs(local.y-priorY)<Math.abs(HIGHWAY_DECK-priorY))return local;
 if(high&&high.d<=HIGHWAY_WIDTH/2-.15&&(priorY===null||Math.abs(priorY-HIGHWAY_DECK)<.73))return {y:HIGHWAY_DECK,kind:'flyover'};
 const tx=x-tech.x,tz=z-tech.z;
 // Waterfront's river rectangle is x=19.5..48.5 in local model and z +/- 44.
 if(tx>19.65&&tx<48.35&&Math.abs(tz)<44.15)return local&&local.y>=.25?local:null;
 // Lake surface matches the existing ellipse in scene.js.
 if(((x-(beauty.x-27))/20.2)**2+((z-(beauty.z+21))/14.2)**2<1)return null;
 if(local&&local.y>.25)return local;
 if(distanceToMetroAccess({x,z})<.92&&(priorY===null||priorY<.5))return {y:.12,kind:'metro footpath'};
 if(pads.some(p=>Math.hypot(x-p.x,z-p.z)<4.4))return {y:.145,kind:'landing pad'};
 // Same apron elevation and curved ribbons as scene.js. Do not invent sidewalks in trimmed junctions.
 if(pads.some(p=>p.id!=='food'&&p.id!=='tech'&&Math.hypot(x-p.x,z-p.z)<JUNCTION_RADIUS))return{y:.070,kind:'junction'};
 let sidewalk=false;for(const p of roadPaths){
  const hit=nearestPathPoint({x,z},p.path),j=junctionApproach(p);
  if(hit.distance<ROAD_WIDTH/2+.08)return{y:.058,kind:'road'};
  if(hit.distance<ROAD_WIDTH/2+2.07&&hit.along>=j.start-.07&&hit.along<=p.path.length-j.end+.07)sidewalk=true;
 }
 if(local&&local.kind==='road')return local;
 if(sidewalk)return{y:.153,kind:'sidewalk'};
 if(local)return local;
 if(Math.abs(x-food.x)<7.9&&Math.abs(z-food.z)<57.5)return {y:Math.abs(x-food.x)<6.24?.004:.129,kind:Math.abs(x-food.x)<6.24?'road':'sidewalk'};
 if(Math.abs(tx+4)<4.9&&Math.abs(tz)<37||Math.abs(tz)<4.9&&tx>-38&&tx<18)return {y:.01,kind:'road'};
 // Continuous terrain is genuinely present under the rest of the city. District plazas are slightly raised.
 const raised=pads.some(p=>p===LAUNCH?Math.abs(x-p.x)<23.45&&Math.abs(z-p.z)<23.45:p!==food&&p!==tech&&Math.abs(x-p.x)<41.9&&Math.abs(z-p.z)<41.9);
 return{y:raised?.015:-.10,kind:raised?'plaza':'ground'};
}
// Use the actual road/sidewalk triangle sampler at the walker's previous elevation.
// Dry terrain remains a genuine floor even where there is no road, and layer selection
// never teleports through a flyover, raised deck, or onto an overhead metro platform.
export function resolvePedestrianFloor(x,z,{priorY=null,spawnFromY=null}={},{
 terrain=activeTerrain(),roadSurface=null,authoredSurface=null,fallback=walkSurface
}={}){
 if(x<LIMITS.minX+R||x>LIMITS.maxX-R||z<LIMITS.far+R||z>LIMITS.near-R)return null;
 const wet=terrain?.waterAt(x,z,R),dryY=terrain&&!wet?terrain.heightAt(x,z):null;
 const candidates=[];const add=(q,actual=false)=>{if(!q||!Number.isFinite(q.y))return;
  // Genuine bridges/piers and tagged elevated surfaces may be over water; terrain may not.
  if(wet&&!(q.kind==='bridge'||q.kind==='raised road'||q.kind==='marina pier'||q.kind==='metro stairs'||q.kind==='metro platform'||actual&&q.y>=wet.level+.18))return;
  if(!candidates.some(v=>Math.abs(v.y-q.y)<.012&&v.kind===q.kind))candidates.push({...q,actual});
 };
 const base=fallback?.(x,z,{priorY});const metro=metroWalkSurface(x,z,{priorY});add(metro,true);
 if(Number.isFinite(priorY)){
  const hint=priorY-.025;
  // At an accessible riser, the real metro staircase is the walking top above
  // the coincident dry terrain. Preferring lowest delta would keep feet below
  // every upward riser and strand the walker beneath the station.
  if(metro&&Math.abs(metro.y-hint)<=.43)return {...metro,actual:true};
  let actual=roadSurface?.sampleKind?.(x,z,hint,true);
  if(!actual&&Number.isFinite(dryY))actual=(roadSurface?.sampleLayers?.(x,z,true)||[]).find(q=>Math.abs(q.y-dryY)<=TERRAIN_EDGE_STEP&&Math.abs(q.y-hint)<=TERRAIN_EDGE_STEP)||null;
  if(actual)add(terrainEdgeRecord(actual,dryY),true);
  // Actual authored Palm paths and station access are retained where tagged road triangles
  // omit their geometry. Do not override a physically separated flyover with the ground.
  const custom=authoredSurface?.(x,z,{priorY});if(custom&&!wet&&Math.abs(custom.y-hint)<=(Math.abs(custom.y-dryY)<=TERRAIN_EDGE_STEP?TERRAIN_EDGE_STEP:.5))add(terrainEdgeRecord(custom,dryY),true);
  if(base&&(/metro|landing pad|marina pier/.test(base.kind)||!roadSurface||base.kind==='sidewalk'&&!actual&&!wet&&Math.abs(base.y-(dryY??base.y))<.24))add(base,true);
  if(wet&&base&&(/bridge|raised road/.test(base.kind))&&!roadSurface)add(base,true);
  // A nearby real road/kerb covers the lower terrain; stand on that visible top
  // rather than walking slightly inside the asphalt. A separated deck is never selected here.
  if(Number.isFinite(dryY)){
   // Actual paving with dry soil directly beneath is a single walkable
   // ground level, not two intersecting layers. Suppress only the covered
   // surface near the current feet; a high flyover remains independent.
   const atGrade=candidates.filter(q=>q.terrainEdge&&Math.abs(q.y-hint)<=TERRAIN_EDGE_STEP);
   if(!atGrade.some(q=>q.y>=dryY&&q.y-dryY<=TERRAIN_EDGE_STEP))add(terrainEdgeRecord({y:dryY,kind:'ground'},dryY),true);
   if(atGrade.length&&Math.abs(dryY-hint)<=TERRAIN_EDGE_STEP){const top=Math.max(dryY,...atGrade.map(q=>q.y));for(let i=candidates.length-1;i>=0;i--)if(candidates[i].terrainEdge&&candidates[i].y<top-.012)candidates.splice(i,1);}
  }
  if(!candidates.length)return null;
  candidates.sort((a,b)=>Math.abs(a.y-hint)-Math.abs(b.y-hint)||Number(b.actual)-Number(a.actual)||b.y-a.y);
  const best=candidates[0];return Math.abs(best.y-hint)<=(best.terrainEdge?TERRAIN_EDGE_STEP:.50)?best:null;
 }
 // Switch from air onto the highest actual walkable layer beneath the aircraft,
 // never a surface above it. On ordinary no-history queries prefer ground.
 const layers=roadSurface?.sampleLayers?.(x,z,true)||[];
 for(const q of layers)add(terrainEdgeRecord(q,dryY),true);
 if(!layers.length&&roadSurface?.sampleKind){for(const q of [base?.y,dryY].filter(Number.isFinite))add(roadSurface.sampleKind(x,z,q,true),true)}
 if(base&&(!roadSurface||/metro|landing pad|marina pier/.test(base.kind)))add(base,true);
 const custom=authoredSurface?.(x,z,{priorY:null});if(custom&&!wet)add(terrainEdgeRecord(custom,dryY),true);
 if(Number.isFinite(dryY))add(terrainEdgeRecord({y:dryY,kind:'ground'},dryY),true);
 if(wet&&terrain){const pier=terrain.surfaceAt(x,z,{priorY:wet.level+.43,radius:R});if(pier?.kind==='marina pier')add(pier,true)}
 if(Number.isFinite(spawnFromY)){const below=candidates.filter(q=>q.y<=spawnFromY+.05).sort((a,b)=>b.y-a.y);return below[0]||null;}
 if(Number.isFinite(dryY))candidates.sort((a,b)=>Number(!!b.terrainEdge)-Number(!!a.terrainEdge)||(a.terrainEdge&&b.terrainEdge?b.y-a.y:Math.abs(a.y-dryY)-Math.abs(b.y-dryY)||b.y-a.y));
 return candidates[0]||null;
}
function polygonDistance(p,corners){let inside=false,min=Infinity;for(let i=0,j=corners.length-1;i<corners.length;j=i++){
 const a=corners[j],b=corners[i];if((a.z>p.z)!==(b.z>p.z)&&p.x<(b.x-a.x)*(p.z-a.z)/(b.z-a.z)+a.x)inside=!inside;
 min=Math.min(min,nearSegment(p.x,p.z,{...a,y:0},{...b,y:0}).d);
 }return inside?0:min;}
function intersectsWalker(p,b,r){
 if(b.kind==='transport-deck'&&p.y>=b.maxY-.12)return false;
 if(!(p.x>b.minX-r&&p.x<b.maxX+r&&p.z>b.minZ-r&&p.z<b.maxZ+r&&p.y+.10<b.maxY&&p.y+HEIGHT>b.minY))return false;
 if(b.corners?.length>=3&&polygonDistance(p,b.corners)>=r)return false;
 return true;
}
function stepOnLowKerb(p,obstacles){
 const hit=obstacles.filter(b=>intersectsWalker(p,b,R));if(!hit.length)return p;
 // A real raised kerb or low median can be stepped onto, not silently passed through.
 // Walls, building volumes and guardrails still block at their full pedestrian height.
 if(hit.some(b=>b.maxY-p.y>STEP||b.minY>p.y+.12))return null;
 const stepped={...p,y:Math.max(...hit.map(b=>b.maxY))+.025};return pedestrianClear(stepped,obstacles)?stepped:null;
}
export function pedestrianClear(p,obstacles=[],r=R){
 return !obstacles.some(b=>intersectsWalker(p,b,r));
}
export function safeWalkSpawn(s,obstacles=[],surface=walkSurface,maxDistance=42){
 const accept=(x,z)=>{
  const onGround=s.walking||['car','bike','cycle','jeep','dirtbike','walk'].includes(s.rideMode);const flat=surface(x,z,{priorY:onGround?s.y:null,spawnFromY:onGround?null:s.y});if(!flat)return null;
  const p={x,z,y:flat.y+.025,kind:flat.kind};return stepOnLowKerb(p,obstacles);
 };
 // Preserve position when stepping off above solid ground; otherwise find nearby dry, unoccupied pavement.
 let result=accept(s.x,s.z);if(result)return result;
 for(let radius=.8;radius<=maxDistance;radius+=.8){
  let best=null;for(let i=0;i<Math.max(12,Math.ceil(radius*6));i++){
   const angle=i*Math.PI*2/Math.max(12,Math.ceil(radius*6));
   const p=accept(s.x+Math.cos(angle)*radius,s.z+Math.sin(angle)*radius);
   if(p&&(!best||((p.kind==='sidewalk'||p.kind==='plaza')&&best.kind==='road')))best=p;
  }if(best)return best;
 }
 return null;
}
// Fixed-step vertical controller; the avatar, camera and collision all use
// the same actual feet position. Clearance below is requested from the real
// surface sampler (highest layer below these feet), never from an invented plane.
const WALK_GRAVITY=13.4,WALK_JUMP_V=4.15,WALK_DROP_LIMIT=2.2,WALK_SKIN=.025;
function beneath(surface,x,z,y){
 const p=surface(x,z,{spawnFromY:y-WALK_SKIN+.045});
 return p&&Number.isFinite(p.y)&&p.y+WALK_SKIN<=y+.075?{...p,y:p.y+WALK_SKIN}:null;
}
function startWalkAir(s,vy,time=0){
 s.walkAir={vy,elapsed:0,anchor:{x:s.x,y:s.y,z:s.z},startY:s.y};
 s.bodyAction={kind:'jump',physical:true,start:time,progress:0};
}
function finishWalkAir(s){delete s.walkAir;if(s.bodyAction?.physical)delete s.bodyAction;}
export function beginWalkJump(s,time,obstacles=[],surface=walkSurface){
 if(s.walkAir)return false;
 const support=surface(s.x,s.z,{priorY:s.y});
 if(!support||Math.abs(s.y-support.y-WALK_SKIN)>.18||!pedestrianClear(s,obstacles))return false;
 // Reject a jump where the immediate launch head clearance is blocked.
 if(!pedestrianClear({...s,y:s.y+.24},obstacles))return false;
 startWalkAir(s,WALK_JUMP_V,time);return true;
}
// The licensed walking clip's planted foot travels about 0.95 m/s at unit speed.
// Its established 1.8x pace limit supports a realistic 1.7 m/s brisk walk.
export const WALK_SPEED=1.7,WALK_SPRINT_SPEED=4.5;
export function advanceWalk(s,input,dt,obstacles=[],surface=walkSurface,physics=null){
 dt=clamp(dt,0,.13);
 s.yaw=(s.yaw||0)+(input.turn||0)*dt*2.35+(input.swipeYaw||0);
 const f=forwardVector(s.yaw),r=rightVector(s.yaw),a=input.forward||0,b=input.strafe||0,n=Math.max(1,Math.hypot(a,b));
 const speed=input.sprint?WALK_SPRINT_SPEED:WALK_SPEED,blend=1-Math.exp(-10*dt);
 s.vx+=(speed*(a*f.x+b*r.x)/n-s.vx)*blend;s.vz+=(speed*(a*f.z+b*r.z)/n-s.vz)*blend;
 const dx=s.vx*dt,dz=s.vz*dt,oldX=s.x,oldZ=s.z;
 // Bound horizontal and vertical displacement together. Even the lowest
 // supported frame rate cannot tunnel through a short wall or a landing.
 const steps=Math.max(1,Math.ceil(Math.max(Math.hypot(dx,dz)/.16,Math.abs(s.walkAir?.vy||0)*dt/.11))),sub=dt/steps;
 const tryAt=(x,z)=>{
  if(s.walkAir){
   const floor=beneath(surface,x,z,s.y);
   // Do not step beyond a verified dry landing or off a high/water edge.
   if(!floor||s.y-floor.y>WALK_DROP_LIMIT||!pedestrianClear({...s,x,z},obstacles))return false;
   const p={x,z,y:s.y};
   if(walkerSweepBlocked(physics,s,p,obstacles))return false;
   s.x=x;s.z=z;return true;
  }
  const surf=surface(x,z,{priorY:s.y});
  if(surf){
   const stepLimit=surf.terrainEdge===true?.62:.43;
   if(Math.abs(s.y-(surf.y+WALK_SKIN))<=stepLimit){
    const p=stepOnLowKerb({x,z,y:surf.y+WALK_SKIN},obstacles);
    if(!p||Math.abs(s.y-p.y)>stepLimit||walkerSweepBlocked(physics,s,p,obstacles))return false;
    Object.assign(s,p);return true;
   }
  }
  // Walk off a real low dry ledge, but never a cliff or unsupported water.
  const lower=beneath(surface,x,z,s.y);
  if(!lower||s.y-lower.y<=.43||s.y-lower.y>WALK_DROP_LIMIT)return false;
  const p={x,z,y:s.y};
  if(!pedestrianClear(p,obstacles)||walkerSweepBlocked(physics,s,p,obstacles))return false;
  startWalkAir(s,0);s.x=x;s.z=z;return true;
 };
 for(let i=0;i<steps;i++){
  if(!tryAt(s.x+dx/steps,s.z+dz/steps)){
   if(!tryAt(s.x+dx/steps,s.z))s.vx=0;
   if(!tryAt(s.x,s.z+dz/steps))s.vz=0;
  }
  const air=s.walkAir;if(!air)continue;
  air.elapsed+=sub;
  const previousY=s.y,nextV=air.vy-WALK_GRAVITY*sub,nextY=s.y+(air.vy+nextV)*.5*sub;
  const floor=beneath(surface,s.x,s.z,Math.max(previousY,nextY));
  if(nextV<=0&&floor&&nextY<=floor.y+.001&&pedestrianClear({...s,y:floor.y},obstacles)){
   s.y=floor.y;finishWalkAir(s);continue;
  }
  if(!pedestrianClear({...s,y:nextY},obstacles)){
   if(nextV>0){air.vy=0;continue;}
   // An unwalkable obstacle under the boots is not a new platform. Stay
   // safe at the last measured ground position, rather than embed or tunnel.
   Object.assign(s,air.anchor);s.vx=s.vz=0;finishWalkAir(s);continue;
  }
  if(!floor||nextY<air.startY-WALK_DROP_LIMIT-.10){
   Object.assign(s,air.anchor);s.vx=s.vz=0;finishWalkAir(s);continue;
  }
  s.y=nextY;air.vy=nextV;
  if(s.bodyAction?.physical)s.bodyAction.progress=Math.min(.95,.15+air.elapsed/.9);
 }
 // Actual walked velocity drives leg animation (no moonwalk while stopped against a wall).
 if(dt>0){s.vx=(s.x-oldX)/dt;s.vz=(s.z-oldZ)/dt}
 s.height=4.4;s.roll=0;s.pitch=0;s.walking=true;return s;
}
export function walkCameraPose(s,mode=0,lookYaw=0,lookPitch=0){
 const f=forwardVector((s.yaw||0)+lookYaw),r=rightVector((s.yaw||0)+lookYaw);
 if(mode===2){const {distance,height}=cameraBoom('walk',mode),eye=s.y+height;return{position:[s.x+f.x*distance,eye,s.z+f.z*distance],target:[s.x+f.x*14,eye+Math.tan(lookPitch)*7,s.z+f.z*14]};}
 // Let the avatar and side-by-side dog fit in the same follow frame,
 // including a narrow portrait display. First person remains a manual choice.
 const {distance:back,height}=cameraBoom('walk',mode),shoulder=.10;
 return {position:[s.x-f.x*back+r.x*shoulder,s.y+height+Math.sin(lookPitch)*1.3,s.z-f.z*back+r.z*shoulder],target:[s.x+f.x*1.65,s.y+1.15+Math.tan(lookPitch)*2.8,s.z+f.z*1.65]};
}
// Incidental companion prompts require a rendered, accessible dog in deliberate
// forward view, not merely a dog that follows the visitor just behind them.
export function companionInReach(s,pet,radius=2.65){
 return !!pet&&Math.abs((pet.y||0)-s.y)<.95&&Math.hypot(pet.x-s.x,pet.z-s.z)<radius
}
export function companionInView(s,pet,screen,unobstructed=true){
 if(!companionInReach(s,pet)||!screen||!unobstructed)return false;
 const dx=pet.x-s.x,dz=pet.z-s.z,d=Math.hypot(dx,dz),f=forwardVector(s.yaw||0);
 return d>.3&&(dx*f.x+dz*f.z)/d>.2&&screen.z>=-1&&screen.z<=1&&Math.abs(screen.x)<.87&&Math.abs(screen.y)<.87
}
export function nearContext(s,{npc=null,vehicles=[],shops=[],stations=[],pads:destinations=pads,companion=null}={}){
 const list=[];
 const add=(kind,label,p,radius,value,priority)=>{if(!p||Math.abs((p.y||0)-s.y)>3.6)return;const distance=Math.hypot(s.x-p.x,s.z-p.z);if(distance<radius)list.push({kind,label,distance,value,priority})};
 if(npc?.distance<5.5)list.push({kind:'npc',label:'Talk to '+npc.name,distance:npc.distance,value:npc,priority:1});
 for(const v of vehicles){const p=v.pose;if(!p?.visible)continue;const name=v.special?'Sports car':v.type==='bus'?'Bus':v.type==='cycle'?'Bicycle':v.type==='compact'?'Compact car':'City vehicle';add('vehicle','Inspect '+name,p,4.5,{...v,name},2)}
 for(const shop of shops)if(shop.type!=='companion'){
  const room=roomForWalkEntrance(shop),registered=room&&shop.interactionId;
  // New registered thresholds require a real close street-side approach rather
  // than opening the room while crossing the opposite carriageway. Existing
  // authored entrances remain backward compatible.
  if(registered&&Number.isFinite(shop.nx)&&Number.isFinite(shop.nz)&&((s.x-shop.x)*shop.nx+(s.z-shop.z)*shop.nz)<-.65)continue;
  add('shop',shop.type==='dance'?shop.label:'Inspect '+shop.name,shop,shop.type==='dance'?4.5:registered?2.8:5.7,shop,shop.type==='dance'?-1:room?0:shop.frontageFocus===true&&Math.hypot(s.x-shop.x,s.z-shop.z)<1.65?.5:2);
 }
 for(const station of stations)add('metro','Metro / '+station.name,station,5,station,0);
 for(const p of destinations)add('district','Explore '+p.name,p,5.2,p,0);
 // Keep the real portfolio, walk-in doors and transit reachable even when
 // Goldie follows or a passing car is closer. The companion is the fallback.
 if(companionInReach(s,companion))add('companion','Meet Goldie',companion,2.65,companion,3);
 return list.sort((a,b)=>a.priority-b.priority||a.distance-b.distance)[0]||null;
}
// Context records use actual authored storefront signs, prop placements and elevated station endpoints.
export const bazaarContexts=OLD_BAZAAR_LAYOUT.signs.map(s=>({name:s.secondary,zone:food.id,x:food.x+s.x-Math.sign(s.x)*1.8,z:food.z+s.z,y:.13}))
 .concat(OLD_BAZAAR_LAYOUT.props.filter(p=>['MarketStall','TeaCart','Rickshaw','ScooterRed','ScooterBlue'].includes(p.model)).map(p=>({name:{MarketStall:'Market stall',TeaCart:'Chai cart',Rickshaw:'Rickshaw',ScooterRed:'Scooter',ScooterBlue:'Scooter'}[p.model],zone:food.id,x:food.x+p.x,z:food.z+p.z,y:p.y})));
export const bazaarPropBounds=OLD_BAZAAR_LAYOUT.props.filter(p=>['MarketStall','TeaCart','Rickshaw','ScooterRed','ScooterBlue','Tree','StreetLamp','Crates','Sacks'].includes(p.model)).map(p=>{
 const b=bazaarPropEnvelope(p,true);
 return {...b,minX:b.minX+food.x,maxX:b.maxX+food.x,minZ:b.minZ+food.z,maxZ:b.maxZ+food.z,corners:b.corners.map(c=>({x:c.x+food.x,z:c.z+food.z}))}
});
export const stationContexts=METRO_STATIONS.flatMap(s=>[{name:s.name,zone:s.zone,...s.access},{name:s.name,zone:s.zone,x:s.x+s.dz*s.side*4.7,z:s.z-s.dx*s.side*4.7,y:METRO_SURFACE+.21}]);
export const MAP_MARGIN=22,MAP_SPAN=LIMITS.x*2+MAP_MARGIN*2;
export function mapPercent(x,z){if(ORGANIC_V2)return organicMapPercent(x,z);return {left:100*(x+LIMITS.x+MAP_MARGIN)/MAP_SPAN,top:100*(z-LIMITS.far+MAP_MARGIN)/(LIMITS.near-LIMITS.far+2*MAP_MARGIN)}}
export function makeCityMap(doc){
 if(ORGANIC_V2)return organicMinimap(doc,{loop:METRO_LOOP,stations:METRO_STATIONS});
 const ns='http://www.w3.org/2000/svg',create=(tag,attrs={})=>{const el=doc.createElementNS(ns,tag);for(const [k,v] of Object.entries(attrs))el.setAttribute(k,String(v));return el};
 const svg=create('svg',{viewBox:`${-LIMITS.x-MAP_MARGIN} ${LIMITS.far-MAP_MARGIN} ${MAP_SPAN} ${LIMITS.near-LIMITS.far+2*MAP_MARGIN}`,class:'flight-city-map','aria-hidden':'true'});
 // Real current road segments (including trimmed entrances and exact curved flyover) and water surfaces.
 svg.append(create('rect',{x:tech.x+19.5,y:tech.z-44,width:29,height:88,rx:1,fill:'#366273',opacity:.68}));
 svg.append(create('ellipse',{cx:beauty.x-27,cy:beauty.z+21,rx:20,ry:14,fill:'#366273',opacity:.68}));
 for(const road of roadPaths){svg.append(create('polyline',{points:road.path.points.map(p=>p.x+','+p.z).join(' '),stroke:'#5a777d','stroke-width':8,'stroke-linecap':'round','stroke-linejoin':'round',fill:'none'}))}
 for(const street of districtStreetRoutes())svg.append(create('polyline',{points:street.path.points.map(p=>p.x+','+p.z).join(' '),stroke:street.graded?'#9cbbc2':'#5a777d','stroke-width':street.width*.57,'stroke-linecap':'round','stroke-linejoin':'round',fill:'none'}));
 // Rail lines are drawn separately (dashed), reflecting the actual elevated corridors rather than curved roads.
 svg.append(create('polyline',{'data-map-city-rail':'',points:METRO_LOOP.points.map(p=>p.x+','+p.z).join(' '),stroke:'#79d8e4','stroke-width':2.2,fill:'none','stroke-linejoin':'round'}));
 for(const p of stationPedestrianLinks())svg.append(create('polyline',{points:p.path.points.map(p=>p.x+','+p.z).join(' '),stroke:'#bbe1d3','stroke-width':1,fill:'none','stroke-dasharray':'2 2'}));
 for(const s of METRO_STATIONS)svg.append(create('circle',{'data-map-city-station':s.id,'data-map-station-name':s.name,cx:s.x,cy:s.z,r:2.8,fill:'#b5f4ff',stroke:'#1b4b62','stroke-width':.6}));
 svg.append(create('line',{x1:AVENUE.start.x,y1:AVENUE.start.z,x2:AVENUE.end.x,y2:AVENUE.end.z,stroke:'#f1c897','stroke-width':5,'stroke-linecap':'round'}));
 svg.append(create('polyline',{points:downtownHighway.points.map(p=>p.x+','+p.z).join(' '),stroke:'#9cbbc2','stroke-width':5,fill:'none','stroke-linejoin':'round','stroke-linecap':'round'}));
 for(const p of pads)svg.append(create('circle',{cx:p.x,cy:p.z,r:p===LAUNCH?14:22,fill:p.color,opacity:.11,stroke:p.color,'stroke-width':1.4}));
 svg.append(create('path',{d:'M -205 -193 L -205 -212 L -214 -202 M -205 -212 L -196 -202',stroke:'#e7ede9','stroke-width':2,fill:'none'}));
 const route=create('line',{stroke:'#ffc781','stroke-width':3,'stroke-dasharray':'7 7',opacity:.9,'stroke-linecap':'round'});svg.append(route);
 return{svg,guide(s,destination){attrIfChanged(route,'x1',s.x);attrIfChanged(route,'y1',s.z);attrIfChanged(route,'x2',destination?.x??s.x);attrIfChanged(route,'y2',destination?.z??s.z)}};
}
