import {TERRAIN_EDGE_STEP,terrainEdgeRecord,chooseRegionalTravelSurface} from './regional-travel-surface.js';
// Ground vehicle controller: actual drivable surfaces, bounded acceleration,
// curb crawl, swept oriented body collisions. Pure JS, no renderer or UI.
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const dot=(a,b)=>a.x*b.x+a.z*b.z;
const forward=yaw=>({x:-Math.sin(yaw),z:-Math.cos(yaw)}),right=yaw=>({x:Math.cos(yaw),z:-Math.sin(yaw)});
// Distances are world metres; rates are m/s² and speed m/s. Keep narrow
// lane/sidewalk limits below these engine caps and use the same swept body
// geometry for all kinds irrespective of the visual quality level.
export const RIDE_SHAPES={
 car:{w:2.15,l:4.65,h:1.55,axleX:.84,front:1.35,rear:1.35,accel:6.2,brake:9.2,max:24,reverse:3.5},
 bike:{w:.85,l:2.25,h:2.08,axleX:0,front:.91,rear:.91,accel:5.5,brake:8,max:21,reverse:1.8},
 cycle:{w:.65,l:2.15,h:2.05,axleX:0,front:.93,rear:.93,accel:3.6,brake:5.8,max:8.5,reverse:1.1},
 jeep:{w:2.18,l:4.45,h:2.10,axleX:.82,front:1.37,rear:1.37,accel:5.2,brake:8.5,max:21,reverse:4},
 dirtbike:{w:.84,l:2.22,h:2.18,axleX:0,front:.735,rear:.735,accel:5.8,brake:8,max:20,reverse:2}
};
// Fictional arcade engine envelope; enabled exclusively on the surveyed
// off-city Apex straight at explicit Boost, never on ordinary roads.
const ARCADE_ROUTE='northern-apex-expressway';
export const ARCADE_TRAVEL_CAPS=Object.freeze({car:145,bike:84,jeep:74,dirtbike:35});
const ARCADE_ACCEL=18,ARCADE_BRAKE=32;
export function arcadeTravelLimit(mode,road,kind,material,weather,damage,input){
 const cap=ARCADE_TRAVEL_CAPS[mode],a=road?.arcade;
 if(!cap||road?.road!==ARCADE_ROUTE||!a?.runway||kind!=='road'||material!=='asphalt'||weather!=='clear'||!input.boost||!(input.forward>0)||Math.abs(input.turn||0)>.07||Math.abs(input.swipeYaw||0)>.003||a.headingError>.08)return 0;
 // Sufficient dry braking distance before leaving the physical dedicated
 // lane or approaching the shared junction/terminal. Use only a fraction
 // of braking acceleration for reserve; no tyre certification implied.
 const remaining=Math.max(0,Math.min(a.remaining-110,a.edgeDistance-7));
 return Math.min(cap,Math.sqrt(2*ARCADE_BRAKE*.65*remaining))*(1-.30*Math.min(1,damage?.total||0));
}
// Ordinary free-roam fast-road envelope, distinct from the fictional Shift
// boost. Every value is world metres/second; only surveyed physical dry
// straights qualify. City, special challenges, off-road and bikes on paths
// retain the established limits and wheel/OBB verification.
const COUNTRY_FAST_ROUTE='cedar-sandstone-highway';
export const NORMAL_HIGHWAY_CAPS=Object.freeze({
 apex:Object.freeze({car:300/3.6,bike:200/3.6,jeep:180/3.6,dirtbike:150/3.6}),
 corridor:Object.freeze({car:230/3.6,bike:180/3.6,jeep:150/3.6,dirtbike:130/3.6})
});
const HIGHWAY_ACCEL=Object.freeze({car:9,bike:7.5,jeep:6.5,dirtbike:7});
const HIGHWAY_BRAKE=Object.freeze({car:14,bike:12,jeep:12,dirtbike:11});
const fastRoadType=road=>road?.road===ARCADE_ROUTE?'apex':road?.road===COUNTRY_FAST_ROUTE?'corridor':null;
export function normalHighwayTravelLimit(mode,road,kind,material,weather,damage,input={}){
 const type=fastRoadType(road),cap=NORMAL_HIGHWAY_CAPS[type]?.[mode],a=type==='apex'?road.arcade:road?.normalHighway;
 if(!cap||!a?.runway||kind!=='road'||material!=='asphalt'||weather!=='clear'||!(input.forward>0)||!Number.isFinite(a.remaining)||!(a.edgeDistance>=0)||!Number.isFinite(a.headingError)||a.headingError>.08)return 0;
 // Reserve full manoeuvring distance at a terminal or a projected lane edge.
 // The grip figure is fictional game tuning, not real-world tyre performance.
 const remaining=Math.max(0,Math.min(a.remaining-110,a.edgeDistance-7));
 return Math.min(cap,Math.sqrt(2*HIGHWAY_BRAKE[mode]*.65*remaining))*(1-.30*Math.min(1,damage?.total||0));
}
export const isOffroadRide=mode=>mode==='jeep'||mode==='dirtbike';
export const isFourWheelRide=mode=>mode==='car'||mode==='jeep';
export const isTwoWheelRide=mode=>mode==='bike'||mode==='dirtbike'||mode==='cycle';
export const groundShape=mode=>RIDE_SHAPES[mode]||RIDE_SHAPES.car;
// Closing mismatch at an actual swept contact. Speeds are signed so a car
// backing into a parked car, and two cars closing head-on, stay correct.
// Previously two cars moving together were treated as a stationary rear-end.
export function relativeRideImpact(yaw,speed,otherYaw=0,otherSpeed=0){return Math.sqrt(Math.max(0,speed*speed+otherSpeed*otherSpeed-2*speed*otherSpeed*Math.cos(yaw-otherYaw)))}
export function damageDirection(p,other){const f=forward(p.yaw),r=right(p.yaw),d={x:other.x-p.x,z:other.z-p.z},along=dot(d,f),side=dot(d,r);return Math.abs(along)>=Math.abs(side)?along>=0?'front':'rear':side>=0?'right':'left'}
export function applyRideDamage(old,side,impact){const d={front:0,rear:0,left:0,right:0,...old},amount=clamp((impact-.65)/11,0,.62);if(amount>0){d[side]=clamp(d[side]+amount,0,1);}d.total=Math.min(1,(d.front+d.rear+d.left+d.right)/1.55);return d}
function obb(a,b,fa,fb){
 if(a.y+fa.h<=b.y+.025||b.y+fb.h<=a.y+.025)return false;
 const aa=[right(a.yaw),forward(a.yaw)],bb=[right(b.yaw),forward(b.yaw)],d={x:b.x-a.x,z:b.z-a.z};
 for(const n of [...aa,...bb]){const r=(Math.abs(dot(n,aa[0]))*fa.w+Math.abs(dot(n,aa[1]))*fa.l+Math.abs(dot(n,bb[0]))*fb.w+Math.abs(dot(n,bb[1]))*fb.l)/2;if(Math.abs(dot(n,d))>=r-.015)return false;}return true
}
export function makeGroundColliderIndex(cell=12){
 const grid=new Map();let source=null,count=0;
 function sync(boxes){if(boxes!==source||boxes.length<count){source=boxes;count=0;grid.clear()}for(;count<boxes.length;count++){const b=boxes[count];if(!b||![b.minX,b.maxX,b.minZ,b.maxZ,b.minY,b.maxY].every(Number.isFinite))continue;
  for(let x=Math.floor(b.minX/cell);x<=Math.floor(b.maxX/cell);x++)for(let z=Math.floor(b.minZ/cell);z<=Math.floor(b.maxZ/cell);z++){const k=x+','+z;if(!grid.has(k))grid.set(k,[]);grid.get(k).push(b);}
 }}
 function nearby(p,r=8){const out=new Set();for(let x=Math.floor((p.x-r)/cell);x<=Math.floor((p.x+r)/cell);x++)for(let z=Math.floor((p.z-r)/cell);z<=Math.floor((p.z+r)/cell);z++)for(const b of grid.get(x+','+z)||[])out.add(b);return out}
 return{sync,nearby,get count(){return count}}
}
function staticRideObstacle(p,shape,b){
 const cx=(b.minX+b.maxX)/2,cz=(b.minZ+b.maxZ)/2,fwd=forward(p.yaw),rt=right(p.yaw);
 // Evaluate the actual tilted body plane at the overlapping deck section,
 // not the vehicle centre at the bottom of a ramp. A deck below the wheels
 // supports the ride; a separate overhead deck still blocks insufficient clearance.
 const d={x:cx-p.x,z:cz-p.z},atY=p.y+clamp(dot(d,fwd),-shape.l/2,shape.l/2)*Math.sin(p.pitch||0)+clamp(dot(d,rt),-shape.w/2,shape.w/2)*Math.sin(p.roll||0);
 if(b.kind==='transport-deck'&&atY>=b.maxY-(p.groundKind==='road'?.42:.18))return null;
 if(b.kind==='transport-median'&&b.maxY-atY<=.22)return null;
 if(b.maxY-atY<.075||b.minY>atY+shape.h)return null;
 const obstacle={x:cx,z:cz,y:b.minY,yaw:b.groundYaw??0},f={w:b.groundWidth??b.maxX-b.minX,l:b.groundLength??b.maxZ-b.minZ,h:b.maxY-b.minY};
 return{obstacle,f,atY,bounds:b};
}
function staticCollision(p,shape,boxes,physics=null){
 for(const b of boxes||[]){const q=staticRideObstacle(p,shape,b);if(!q||!obb({...p,y:q.atY},q.obstacle,shape,q.f))continue;
  // A broad AABB corner is not a solid wall when the surveyed footprint
  // and the actual WASM narrow phase independently agree it is empty.
  // Only building survey corners may override the old fallback; never
  // waive decks, medians, people, traffic, or unknown collision failures.
  if((b.kind===undefined||b.kind==='building')&&Array.isArray(b.corners)&&b.corners.length>=3&&physics?.engine==='rapier3d'&&typeof physics.overlap==='function'){
   try{if(physics.overlap({position:{x:p.x,y:p.y,z:p.z},shape:physicsShape(shape),boxes:[b],yaw:p.yaw})===null)continue;}catch{/* retain proven conservative fallback */}
  }
  return {...q.obstacle,bounds:b};
 }
 return null;
}
const physicsShape=s=>({kind:'box',width:s.w,height:s.h,depth:s.l,offsetY:s.h/2});
function groundSweep(physics,prev,body,shape,boxes,traffic){
 if(typeof physics?.sweep!=='function')return null;
 const from={x:prev.x,y:prev.y-.1,z:prev.z},to={x:body.x,y:body.y,z:body.z};
 // Exact same supporting-deck / mountable-median rejection as the
 // wheel-plane/OBB controller. Only actual blocking solids reach the cast.
 const blockers=(boxes||[]).filter(b=>staticRideObstacle(body,shape,b));
 const obstacles=[];
 for(const v of traffic){const p=v?.pose;if(!p?.visible||!v.shape||Math.hypot(p.x-body.x,p.z-body.z)>9)continue;
  obstacles.push({id:v.id,kind:v.kind||'vehicle',position:{x:p.x,y:p.y,z:p.z},shape:physicsShape(v.shape),yaw:p.yaw||0,source:v});
 }
 const hit=physics.sweep({from,to,shape:physicsShape(shape),boxes:blockers,obstacles,yaw:body.yaw,fromYaw:prev.yaw||0,toYaw:body.yaw});
 if(!hit||!Number.isFinite(hit.toi)||hit.toi<0||hit.toi>1)return null;
 // The adapter may return its input object, its original source, or an id.
 const raw=hit.obstacle,source=raw?.source??raw,kind=hit.kind??raw?.kind??source?.kind;
 const other=traffic.find(v=>v===source||v===raw||v.id!==undefined&&(hit.id===v.id||raw?.id===v.id));
 const b=source?.bounds??source?.box??source;
 const bound=blockers.find(v=>v===b||v.id!==undefined&&(hit.id===v.id||b?.id===v.id));
 const q=bound?staticRideObstacle(body,shape,bound):null;
 return{...hit,kind:kind??(other?'vehicle':bound?.kind??'building'),other,wall:q?{...q.obstacle,bounds:bound}:null};
}
function impactNormal(hit,body,target,velocity){
 const raw=hit?.normal,rawLength=Math.hypot(raw?.x??0,raw?.y??0,raw?.z??0);
 // The adapter provides an outward world normal. Preserve vertical contact
 // too: only its horizontal component can produce a ground-ride rebound.
 if(Number.isFinite(rawLength)&&rawLength>.001)return{x:(raw.x??0)/rawLength,y:(raw.y??0)/rawLength,z:(raw.z??0)/rawLength};
 const x=body.x-target.x,z=body.z-target.z,length=Math.hypot(x,z);
 if(length<.001){const n=Math.hypot(velocity.x,velocity.z)||1;return{x:-velocity.x/n,y:0,z:-velocity.z/n};}
 return{x:x/length,y:0,z:z/length};
}

const pavedKinds=new Set(['road','bridge','raised road','flyover','junction']);
const materialRank={asphalt:0,paving:1,ground:2,gravel:3,dirt:3,grass:4,sand:5,mud:6,snow:7,ice:8};
const materialFor=q=>q?.material??(pavedKinds.has(q?.kind)?'asphalt':q?.kind==='ground'?'ground':'paving');
const DRIVE_KINDS=new Set(['road','sidewalk','flyover','bridge','raised road','ground','quay','plaza','landing pad','junction','walk path','metro footpath','marina pier']);
export function resolveGroundRideSurface(x,z,expectedY,{surface,terrain,bounds,authored,mode='car'}={}){
 if(bounds&&(x<bounds.minX||x>bounds.maxX||z<bounds.far||z>bounds.near))return null;
 const water=terrain?.waterAt(x,z),groundY=!water?terrain?.heightAt(x,z):null,hint=Number.isFinite(expectedY)?expectedY:groundY;
 const ground=Number.isFinite(groundY)?{y:groundY,kind:'ground',material:terrain.groundMaterialAt?.(x,z)??'ground'}:null;
 let road=surface?.sampleKind(x,z,hint);
 // A dry at-grade kerb may sit above the old .42m sampler range.
 // Only consider the wider match if it is demonstrably near actual soil.
 if(!road&&ground&&surface?.sampleLayers){const layers=surface.sampleLayers(x,z,true);road=layers.filter(q=>Math.abs(q.y-groundY)<=TERRAIN_EDGE_STEP&&Math.abs(q.y-hint)<=TERRAIN_EDGE_STEP).sort((a,b)=>b.y-a.y)[0]||null;}
 if(road&&(!water||road.kind==='road'&&road.y>=water.level+.19))return chooseRegionalTravelSurface({...road,material:materialFor(road)},ground,hint,{water});
 if(water)return null;
 const special=authored?.(x,z,{priorY:hint});if(special&&DRIVE_KINDS.has(special.kind)){
  const q=terrainEdgeRecord({...special,material:materialFor(special)},groundY);if(Math.abs(q.y-hint)<=(q.terrainEdge?TERRAIN_EDGE_STEP:.42))return q;
 }
 return ground&&Math.abs(ground.y-hint)<=TERRAIN_EDGE_STEP?terrainEdgeRecord(ground,ground.y):null;
}
function physicalSurface(p,shape,query,previous,speed,mode){
 const f=forward(p.yaw),r=right(p.yaw),points=[],rugged=isOffroadRide(mode);
 for(const a of shape.axleX?[-shape.axleX,shape.axleX]:[0])for(const b of [shape.front,-shape.rear]){
  const xx=p.x+r.x*a+f.x*b,zz=p.z+r.z*a+f.z*b,expected=previous.y-.1+b*Math.sin(previous.pitch||0)+a*Math.sin(previous.roll||0),q=query(xx,zz,expected);
  if(!q||!Number.isFinite(q.y)||!DRIVE_KINDS.has(q.kind))return{blocked:'surface'};
  points.push({a,b,y:q.y,kind:q.kind,material:materialFor(q),route:q.route,expected,terrainEdge:q.terrainEdge===true});
 }
 const center=query(p.x,p.z,previous.y-.1);if(!center||!Number.isFinite(center.y)||!DRIVE_KINDS.has(center.kind))return{blocked:'surface'};
 const contacts=[...points,center],allDry=contacts.every(q=>q.terrainEdge===true),hasGround=contacts.some(q=>q.kind==='ground'),hasPaved=contacts.some(q=>q.kind!=='ground');
 const edge=allDry&&((hasGround&&hasPaved)||previous.groundKind==='ground'&&hasPaved||previous.groundKind!=='ground'&&hasGround||previous.edgeTransition===true);
 for(const q of points)if(Math.abs(q.y-q.expected)>(edge?TERRAIN_EDGE_STEP:rugged&&q.kind==='ground'?.56:.42))return{blocked:'surface'};
 if(Math.abs(center.y-(previous.y-.1))>(edge?TERRAIN_EDGE_STEP:rugged&&center.kind==='ground'?.56:.42))return{blocked:'surface'};
 const sidewalk=points.some(q=>q.kind==='sidewalk')||center.kind==='sidewalk',offroad=points.some(q=>!['road','bridge','raised road','flyover','junction'].includes(q.kind))||!['road','bridge','raised road','flyover','junction'].includes(center.kind);
 const oldSide=previous.groundKind==='sidewalk';
 // A mountable physical kerb at walking pace, not an instant climb onto stairs.
 const slowKerb=(sidewalk&&!oldSide||edge)&&Math.abs(speed)>2.8;
 const avg=f=>{const a=points.filter(f);return a.reduce((x,v)=>x+v.y,0)/a.length};
 const front=avg(q=>q.b>0),rear=avg(q=>q.b<0),pitch=Math.atan2(front-rear,shape.front+shape.rear),roll=shape.axleX?Math.atan2(avg(q=>q.a>0)-avg(q=>q.a<0),shape.axleX*2):0;
 // Rugged vehicles can follow a moderately steeper surveyed natural
 // surface, never a larger paved kerb, detached deck or sheer cliff.
 const ruggedGround=rugged&&offroad&&!sidewalk;
 if(Math.abs(pitch)>(edge?.39:ruggedGround?.37:.26)||Math.abs(roll)>(edge?.37:ruggedGround?.32:.25))return{blocked:'step'};
 const wheels=(front*shape.rear+rear*shape.front)/(shape.front+shape.rear);
 // A convex shoulder centre can stand above the axle-fitted plane; do not
 // place the chassis underneath visible soil/paving. Dips remain on wheels.
 const ground=(center.terrainEdge===true||center.kind==='ground')?Math.max(wheels,center.y):wheels;
 if(Math.abs(ground-(previous.y-.1))>(edge?.38:ruggedGround?.24:.19))return{blocked:'step'};
 // Use the least-grippy actual contact (not the centre label) at an edge.
 let groundMaterial=materialFor(center);for(const p of points)if((materialRank[p.material]??2)>(materialRank[groundMaterial]??2))groundMaterial=p.material;
 return{y:ground+.1,pitch,roll,groundMaterial,groundKind:sidewalk?'sidewalk':offroad?'ground':'road',groundHeight:ground,slowKerb,edgeTransition:edge&&hasGround&&hasPaved,speedwaySupport:center.route===ARCADE_ROUTE&&points.every(p=>p.route===ARCADE_ROUTE),highwaySupport:[ARCADE_ROUTE,COUNTRY_FAST_ROUTE].includes(center.route)&&contacts.every(q=>q.route===center.route&&q.kind==='road'&&materialFor(q)==='asphalt')?center.route:null};
}
// Faster on surveyed broad lanes; blind/narrow streets and pedestrians
// retain a deliberately conservative cap. Shift is a real boost
// on surveyed road categories, never off-road or on sidewalks.
function speedLimit(mode,road,kind,damage,boost=false){
 const shape=groundShape(mode),r=road?.lane?.road??road?.lane;
 const offRoad=mode==='jeep'?9.5:mode==='dirtbike'?11:mode==='cycle'?5.7:4.8;
 const limit=kind==='sidewalk'?2.8:kind==='ground'?offRoad:r?.kind==='expressway'?(boost?shape.max:19):r?.kind==='arterial'?(boost?15:13):r?.kind==='collector'?(boost?11:9.5):r?.kind==='local'?(boost?8.5:7.2):5.5;
 return Math.min(shape.max,limit)*(1-.30*Math.min(1,damage?.total||0));
}
// Tuned relative gameplay grip, not road-certified tyre measurements. Snow
// changes all surfaces, including asphalt with the snow weather overlay.
// Terrain may independently expose snow, dirt, mud or ice as a material.
const traction=(accel,brake,turn,speed)=>Object.freeze({accel,brake,turn,speed});
const FULL=traction(1,1,1,1),WET_ROAD=traction(.78,.65,.86,.88),WET_SIDE=traction(.67,.58,.75,.78),WET_GROUND=traction(.60,.53,.70,.72);
const DRY={grass:traction(.78,.76,.78,.82),gravel:traction(.88,.86,.86,.90),dirt:traction(.86,.82,.85,.88),sand:traction(.64,.62,.72,.68),mud:traction(.48,.43,.58,.60),snow:traction(.48,.45,.56,.55),ice:traction(.30,.28,.38,.38)};
const WET={grass:traction(.48,.43,.58,.60),gravel:traction(.57,.54,.67,.70),dirt:traction(.52,.48,.63,.67),sand:traction(.49,.51,.59,.58),mud:traction(.38,.34,.49,.49),snow:DRY.snow,ice:DRY.ice};
const RUGGED={grass:traction(.93,.90,.90,.95),gravel:traction(.95,.92,.93,.98),dirt:traction(.95,.91,.93,.97),sand:traction(.80,.75,.82,.82),mud:traction(.69,.65,.73,.76),snow:traction(.68,.63,.74,.76),ice:traction(.43,.38,.48,.50)};
const RUGGED_WET={grass:traction(.76,.71,.78,.80),gravel:traction(.79,.74,.81,.84),dirt:traction(.74,.69,.78,.81),sand:traction(.67,.64,.73,.72),mud:traction(.62,.57,.69,.70),snow:RUGGED.snow,ice:RUGGED.ice};
const SNOW_ROAD=traction(.56,.48,.62,.66),SNOW_GROUND=traction(.43,.38,.50,.51),SNOW_RUGGED_ROAD=traction(.68,.59,.72,.76),SNOW_RUGGED_GROUND=traction(.61,.56,.69,.70);
const lowerGrip=(a,b)=>a.speed<=b.speed?a:b;
export function rideTraction(kind,weather='clear',material=null,mode='car'){
 const rugged=isOffroadRide(mode),snow=weather==='snow'||material==='snow',rain=weather==='rain';
 const dry=rugged?RUGGED:DRY,wet=rugged?RUGGED_WET:WET;
 if(snow){
  const t=kind==='ground'?(rugged?SNOW_RUGGED_GROUND:SNOW_GROUND):(rugged?SNOW_RUGGED_ROAD:SNOW_ROAD);
  return material&&dry[material]?lowerGrip(t,dry[material]):t;
 }
 const table=rain?wet:dry;
 if(material&&table[material])return table[material];
 if(!rain)return FULL;
 if(kind==='ground')return rugged?RUGGED_WET.dirt:WET_GROUND;
 if(kind==='sidewalk')return WET_SIDE;
 return WET_ROAD;
}
export function advanceGroundRide(s,input,dt,{mode='car',surfaceAt,nearestRoad,staticBoxes=[],traffic=[],onImpact=()=>{},onRule=()=>{},signalAllows=()=>true,now=0,weather='clear',physics=null,freeRoamHighSpeed=false}={}){
 const shape=groundShape(mode),hasPhysics=typeof physics?.sweep==='function';dt=clamp(dt,0,.13);if(!dt||typeof surfaceAt!=='function')return s;
 let speed=Number.isFinite(s.groundSpeed)?s.groundSpeed:dot({x:s.vx||0,z:s.vz||0},forward(s.yaw||0));
 const road=nearestRoad?.(s),traction=rideTraction(s.groundKind,weather,s.groundMaterial,mode),normalLimit=speedLimit(mode,road,s.groundKind,s.rideDamage,!!input.boost)*traction.speed,arcadeLimit=arcadeTravelLimit(mode,road,s.groundKind,s.groundMaterial,weather,s.rideDamage,input),highwayLimit=freeRoamHighSpeed&&s.highwaySupport===road?.road?normalHighwayTravelLimit(mode,road,s.groundKind,s.groundMaterial,weather,s.rideDamage,input):0,limit=Math.max(normalLimit,arcadeLimit,highwayLimit),throttle=clamp(input.forward||0,-1,1),steer=clamp((input.turn||0)+(input.strafe||0),-1,1);
 if(input.boost&&limit<shape.max-.1)onRule('speed-limit');
 const wrongWay=road&&road.distance<1.6&&Math.cos((s.yaw||0)-road.yaw)<-.55&&Math.abs(speed)>1.5;
 if(wrongWay)onRule('keep-left');
 const wanted=throttle>0?limit*throttle:throttle<0?-shape.reverse*Math.abs(throttle):0;
 // At high speed a fully committed steering input brakes toward a
 // controllable turn rather than instantly rotating a fast rigid body.
 const turnLimit=Math.abs(steer)>.65&&wanted>0?Math.max(5.5,limit*.72):limit;
 const effective=wanted>0?Math.min(wanted,turnLimit):wanted;
 const slowing=(Math.abs(speed)>1e-8&&Math.sign(effective)!==Math.sign(speed))||Math.abs(effective)<Math.abs(speed);
 const inArcade=arcadeLimit>Math.max(normalLimit,highwayLimit)&&effective>shape.max,fast=Math.abs(speed)>shape.max+.001;
 const wasNormalHighway=!!(freeRoamHighSpeed&&s.normalHighwaySpeed&&fast),inHighway=highwayLimit>Math.max(normalLimit,arcadeLimit)&&effective>shape.max;
 const highwayCap=NORMAL_HIGHWAY_CAPS[fastRoadType(road)]?.[mode]||NORMAL_HIGHWAY_CAPS.apex[mode]||shape.max;
 const highwayAccel=(HIGHWAY_ACCEL[mode]||shape.accel)*(1-.50*clamp(Math.abs(speed)/highwayCap,0,1));
 // Let go: coast gently only when still safely inside the route envelope.
 // The reserve and explicit reverse/brake input always take precedence.
 const coasting=throttle===0&&wasNormalHighway&&normalHighwayTravelLimit(mode,road,s.groundKind,s.groundMaterial,weather,s.rideDamage,{...input,forward:1})>=Math.abs(speed);
 const rate=slowing?(wasNormalHighway?(coasting?4.5:HIGHWAY_BRAKE[mode]||shape.brake):fast?ARCADE_BRAKE:shape.brake)*traction.brake:(inArcade?ARCADE_ACCEL*traction.accel:inHighway?highwayAccel*traction.accel:shape.accel*traction.accel*(input.boost&&s.groundKind==='road'&&['expressway','arterial','collector','local'].includes(road?.lane?.road?.kind)?1.12:1));
 speed+=clamp(effective-speed,-rate*dt,rate*dt);if(Math.abs(speed)<.03&&Math.abs(effective)<.03)speed=0;
 const pieces=Math.max(1,Math.ceil(Math.max(Math.abs(speed)*dt/.25,Math.abs(steer)*dt/.08))),step=dt/pieces;
 const origin={x:s.x,z:s.z};let hit=false;
 // Neutral-input lane support, not an autopilot or a position snap. Only a
 // physically supported dry surveyed lane with small heading error can use
 // the centreline guide. Deliberate keyboard/touch/swipe steering wins.
 const type=fastRoadType(road),lane=type==='apex'?road?.arcade:road?.normalHighway;
 const laneAssist=!!(freeRoamHighSpeed&&HIGHWAY_ACCEL[mode]&&weather==='clear'&&s.groundKind==='road'&&s.groundMaterial==='asphalt'&&s.highwaySupport===road?.road&&lane?.runway&&lane.headingError<=.08&&throttle>0&&!input.boost&&Math.abs(steer)<.025&&Math.abs(input.swipeYaw||0)<.001&&speed>=8&&Number.isFinite(road.x)&&Number.isFinite(road.z)&&Number.isFinite(road.yaw));
 for(let i=0;i<pieces;i++){
  const prev={...s},steering=steer+(i===0?clamp(input.swipeYaw||0,-.16,.16)/Math.max(step,.015):0);
  let turnRate=(isFourWheelRide(mode)?(mode==='jeep'?.98:1.05):1.55)*rideTraction(s.groundKind,weather,s.groundMaterial,mode).turn*Math.max(.25,Math.min(1,Math.abs(speed)/2.5))*Math.min(1,8/Math.max(8,Math.abs(speed)))*Math.sign(speed||1);
  // At ordinary high speed steer with bounded lateral acceleration. Slow
  // manoeuvring and the established explicitly boosted handling stay intact.
  if((inHighway||wasNormalHighway)&&Math.abs(speed)>shape.max)turnRate=Math.sign(turnRate)*Math.min(Math.abs(turnRate),4.5/Math.abs(speed));
  const guide=laneAssist?(-Math.atan2(dot({x:road.x-s.x,z:road.z-s.z},right(road.yaw)),Math.max(12,speed*.6))):0;
  const laneError=laneAssist?Math.atan2(Math.sin(road.yaw+guide-(s.yaw||0)),Math.cos(road.yaw+guide-(s.yaw||0))):0;
  const yawRate=laneAssist?clamp(laneError*1.8,-Math.min(.18,4.5/speed),Math.min(.18,4.5/speed)):clamp(steering,-1,1)*turnRate;
  const yaw=(s.yaw||0)+yawRate*step,f=forward(yaw),candidate={x:s.x+f.x*speed*step,z:s.z+f.z*speed*step,y:s.y,yaw};
  if(!signalAllows(candidate,prev))onRule('yield'); // courtesy warning, not an invisible wall
  const ground=physicalSurface(candidate,shape,surfaceAt,prev,speed,mode);
  if(ground.blocked){speed=0;onRule(ground.blocked==='step'?'step':'surface');
   // Steering adjustment at rest is allowed only if all wheels and body remain clear.
   const turned={...prev,yaw},rest=physicalSurface(turned,shape,surfaceAt,prev,0,mode);if(!rest.blocked&&!staticCollision({...turned,...rest,y:rest.y-.1},shape,staticBoxes)&&!traffic.some(v=>v.pose?.visible&&obb({...turned,...rest,y:rest.y-.1},v.pose,shape,v.shape)))Object.assign(s,turned,rest);break}
  // The special engine envelope never carries into off-road or onto the
  // old shared network. Stop at last verified road body if steering, a
  // changed surface/weather or an end transition defeats the braking guard.
  if(Math.abs(speed)>shape.max+.1&&!ground.speedwaySupport&&
     !((inHighway||wasNormalHighway)&&ground.highwaySupport&&ground.highwaySupport===s.highwaySupport)){
   speed=0;onRule('speedway-end');break;
  }
  Object.assign(candidate,ground);if(ground.slowKerb){speed=clamp(speed,-2,2.8);onRule('slow-kerb');}
  const body={...candidate,y:candidate.y-.1};
  const swept=groundSweep(physics,prev,body,shape,staticBoxes,traffic);
  const wall=staticCollision(body,shape,staticBoxes,swept?null:physics);
  let other=null;for(const v of traffic){if(!v?.pose?.visible)continue;const p=v.pose;if(Math.hypot(p.x-body.x,p.z-body.z)>9)continue;if(obb(body,p,shape,v.shape)){other=v;break}}
  if(wall||other||swept){
   // Preserve the adapter's earliest TOI when it identifies a real obstacle,
   // otherwise use the proven substep OBB endpoint for a robust fallback.
   const contactedOther=swept?swept.other??(!swept.wall?other:null):other,contactedWall=swept?swept.wall??(!swept.other?wall:null):wall;
   const kind=swept?.kind??contactedOther?.kind??contactedWall?.bounds?.kind??(contactedOther?'vehicle':'building');
   const person=kind==='person'||contactedOther?.kind==='person'||contactedWall?.bounds?.kind==='person';
   const target=contactedOther?.pose||contactedWall||{x:body.x+f.x*Math.sign(speed||1),z:body.z+f.z*Math.sign(speed||1)};
   const relative=contactedOther?relativeRideImpact(yaw,speed,contactedOther.pose.yaw||0,contactedOther.pose.velocity||0):Math.abs(speed),side=damageDirection(body,target);
   const velocity={x:f.x*speed,z:f.z*speed},normal=impactNormal(swept,body,target,velocity);
   if(person){onRule('yield');}else if(isFourWheelRide(mode)&&relative>.75&&(s.lastImpactAt===undefined||now-s.lastImpactAt>.45)){
    s.rideDamage=applyRideDamage(s.rideDamage,side,relative);s.lastImpactAt=now;
    const event={other:contactedOther||null,wall:contactedWall||null,side,impact:relative,player:body,npcSide:contactedOther?damageDirection(contactedOther.pose,body):null};
    if(hasPhysics)Object.assign(event,{normal,toi:swept?.toi??1,kind,surface:contactedWall?.bounds?.kind??(contactedOther?'vehicle':kind)});
    onImpact(event);
   }
   // Keep the last non-overlapping pose. Optional Rapier cast allows a small
   // contact-limited advance on the validated wheel plane without tunneling.
   if(swept&&swept.toi>0){
    const distance=Math.hypot(body.x-prev.x,body.z-prev.z),t=clamp(swept.toi-(distance>.001?.035/distance:.1),0,1);
    if(t>0){const p={...prev,x:prev.x+(body.x-prev.x)*t,z:prev.z+(body.z-prev.z)*t,yaw:(prev.yaw||0)+(yaw-(prev.yaw||0))*t},g=physicalSurface(p,shape,surfaceAt,prev,speed,mode);
     if(!g.blocked&&!staticCollision({...p,...g,y:g.y-.1},shape,staticBoxes,physics)&&!traffic.some(v=>v.pose?.visible&&obb({...p,...g,y:g.y-.1},v.pose,shape,v.shape)))Object.assign(s,{x:p.x,z:p.z,yaw:p.yaw},g);
    }
   }
   // Restitution has no steering impulse, no uncontrolled ragdoll, and a
   // bounded speed projected back onto the existing drive direction.
   const incoming=Math.max(0,-dot(velocity,normal)),bounce=hasPhysics&&!person&&incoming>.8&&(s.lastReboundAt===undefined||now<s.lastReboundAt||now-s.lastReboundAt>.35)?clamp(incoming*.18*Math.abs(dot(f,normal)),0,1.05):0;
   if(bounce>.08){speed=-Math.sign(speed)*bounce;s.lastReboundAt=now;}else speed=0;
   hit=true;
   if(!hasPhysics){const turned={...prev,yaw};const rest=physicalSurface(turned,shape,surfaceAt,prev,0,mode);if(!rest.blocked&&!staticCollision({...turned,...rest,y:rest.y-.1},shape,staticBoxes)&&!traffic.some(v=>v.pose?.visible&&obb({...turned,...rest,y:rest.y-.1},v.pose,shape,v.shape)))Object.assign(s,turned,rest);}
   break;
  }
  Object.assign(s,candidate);if(s.groundKind==='sidewalk'){speed=clamp(speed,-2,2.8);onRule('sidewalk');}
 }
 // Visual-only steering, stationary wheels return to neutral, and bike lean
 // never changes the conservative collision OBB or fitted wheel plane.
 const moving=Math.min(1,Math.abs(speed)/2.5),visualRate=1-Math.exp(-10*dt);
 const visualSteer=hit?0:clamp(steer+(input.swipeYaw||0)/Math.max(dt,.015),-1,1);
 s.rideSteer=(s.rideSteer||0)+(visualSteer-(s.rideSteer||0))*visualRate;
 const lean=isTwoWheelRide(mode)?clamp(visualSteer*moving*Math.sign(speed||1)*Math.PI/22.5,-Math.PI/22.5,Math.PI/22.5):0;
 s.rideLean=(s.rideLean||0)+(lean-(s.rideLean||0))*visualRate;
 s.groundSpeed=speed;s.vx=(s.x-origin.x)/dt;s.vz=(s.z-origin.z)/dt;s.height=4.4;s.rideMode=mode;s.walking=false;s.rideSpeedLimit=limit;s.arcadeTravelActive=arcadeLimit>Math.max(normalLimit,highwayLimit);s.normalHighwaySpeed=!!(freeRoamHighSpeed&&!inArcade&&(inHighway||wasNormalHighway)&&Math.abs(speed)>shape.max);s.rideCollision=hit;return s;
}
export function safeGroundSpawn(road,mode,{surfaceAt,staticBoxes=[],traffic=[]}={}){
 if(!road||typeof surfaceAt!=='function')return null;const shape=groundShape(mode),f=forward(road.yaw||0);
 for(const offset of road.exact?[0]:[0,3,-3,6,-6,10,-10]){const p={x:road.x+f.x*offset,z:road.z+f.z*offset,y:road.y+.1,yaw:road.yaw||0,pitch:0,roll:0,groundKind:'road'};const seed=surfaceAt(p.x,p.z,road.y);if(seed?.kind==='ground')p.groundKind='ground';const ground=physicalSurface(p,shape,surfaceAt,p,0,mode);if(ground.blocked)continue;Object.assign(p,ground);const clear={...p,y:p.y-.1};if(staticCollision(clear,shape,staticBoxes)||traffic.some(v=>v.pose?.visible&&obb(clear,v.pose,shape,v.shape)))continue;return{...p,groundSpeed:0,vx:0,vz:0,rideSteer:0,rideLean:0,rideMode:mode};}
 return null
}
