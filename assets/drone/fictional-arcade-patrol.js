// AIR optional fictional arcade tag challenge. This pure simulation has no
// relation to real shops, police, offences, penalties, surveillance, or money.
// There are no weapons, physical arrests, damage, injury, or real-world tactics.
// Existing game lanes/turns are the sole travel routes; not a new city system.
import {sampleLane,vehicleOverlap,vehicleSpec} from './planning/organic-lane-network.js';
const SHAPE=Object.freeze({...vehicleSpec('compact')});
const SHOPS=new Set(['music']); // Original fictional interior ids only.
const RULES=Object.freeze({1:{seconds:25,patrols:1,speed:6},2:{seconds:35,patrols:2,speed:7.5},3:{seconds:45,patrols:3,speed:9}});
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const validPose=p=>p&&[p.x,p.y,p.z].every(Number.isFinite);
const allowed=a=>a?.types?.includes('compact');
const nextArcIds=a=>a.kind==='turn'?[a.toLane]:a.next||[];
export const FICTIONAL_ARCADE_SHOPS=Object.freeze([...SHOPS]);
export const FICTIONAL_ARCADE_COPY=Object.freeze({
 title:'Fictional arcade tag',consent:'Optional make-believe music-room challenge: claim a virtual game token and play a timed cartoon patrol tag. This is not a real transaction or crime.',
 ready:'Start fictional challenge',escape:'Time complete · arcade escape',tagged:'Cartoon tag · return to safe checkpoint',reset:'Arcade challenge ended',
});
// Integration must provide actual scene occupancy, traffic signal permission
// and tag line-of-sight plus checkpoint checks. Missing callbacks fail closed (no active mode).
// Player y is actual game floor height, not a camera or airborne position.
// Traffic obstacles use {pose, shape}; arbitrary residents may give footprint.
export function createFictionalArcadePatrol(network,{canOccupy,allowTurn,canTag,canRespawn}={}){
 if(!network?.allArcs||!network?.closestLane||!network?.paved)throw Error('Validated AIR lane network required');
 const ready=[canOccupy,allowTurn,canTag,canRespawn].every(x=>typeof x==='function');
 const arcs=network.allArcs,lanes=network.lanes.filter(l=>allowed(l)&&l.spawnTypes?.includes('compact'));
 const reverse=new Map();for(const arc of arcs.values())if(allowed(arc))for(const n of nextArcIds(arc))if(allowed(arcs.get(n))){if(!reverse.has(n))reverse.set(n,[]);reverse.get(n).push(arc.id)}
 let phase='inactive',wanted=0,remaining=0,shopId=null,patrols=[],checkpoint=null,tagTime=0,routeClock=0,targetId=null,distanceToTarget=new Map(),lastOutcome=null;
 function snapshot(){return{phase,wantedLevel:wanted,remainingSeconds:remaining,shopId,checkpoint:checkpoint&&{...checkpoint},outcome:lastOutcome,patrols:patrols.map(v=>({id:v.id,type:'compact',kind:'fictional-arcade-patrol',shape:{...SHAPE},arc:v.arc,along:v.along,pose:{...v.pose}}))}}
 function end(result){phase=result==='reset'?'inactive':'complete';wanted=0;remaining=0;patrols=[];tagTime=0;targetId=null;distanceToTarget.clear();lastOutcome=result;return snapshot()}
 function reset(){end('reset');shopId=null;checkpoint=null;lastOutcome=null;return snapshot()}
 function guarded(call,...args){try{return call(...args)===true}catch{return false}}
 function blocked(p,from,player,traffic,own=null){
  if(!validPose(p)||!network.paved(p,0,.45)||!guarded(canOccupy,{...p},from&&{...from},SHAPE))return true;
  const q={...p,visible:true},person=validPose(player)?{...player,yaw:player.yaw||0,visible:true}:null,playerShape=player?.shape||{w:.75,l:.75,h:1.8};
  if(person&&vehicleOverlap(q,person,SHAPE,playerShape))return true;
  for(const v of patrols)if(v!==own&&vehicleOverlap(q,v.pose,SHAPE,SHAPE))return true;
  for(const v of traffic||[]){const o=v.pose||v;if(!validPose(o)||o.visible===false)continue;if(vehicleOverlap(q,{...o,yaw:o.yaw||0,visible:true},SHAPE,v.shape||v.footprint||vehicleSpec(v.type)))return true;}
  return false;
 }
 function roadPose(arc,s,speed=0){return{...sampleLane(arc.path,s),visible:true,velocity:speed,fictional:true}}
 function spawn(player,traffic,n){
  // Bounded, deterministic game placement entirely on the surveyed route.
  // Each car stays in that real lane from its first pose, no visible teleport.
  const choices=[];for(const l of lanes){const margin=SHAPE.l*.65;if(l.path.length<2*margin)continue;for(const f of [.22,.50,.78]){const along=clamp(l.path.length*f,margin,l.path.length-margin),p=roadPose(l,along);const d=dist(player,p);if(d>=19&&d<=65&&Math.abs(p.y-player.y)<1.1)choices.push({l,p,along,score:Math.abs(d-(31+n*8))})}}
  choices.sort((a,b)=>a.score-b.score||a.l.id.localeCompare(b.l.id));
  for(const {l,p,along} of choices.slice(0,90))if(!blocked(p,null,player,traffic)){patrols.push({id:'arcade-patrol-'+n,arc:l.id,along,speed:0,pose:p});return true}return false;
 }
 function start({fictionalConsent=false,shop,player,safeCheckpoint,difficulty=1,traffic=[]}={}){
  if(!ready)return{ok:false,reason:'scene-safety-callbacks-required'};
  if(phase==='active')return{ok:false,reason:'challenge-active'};
  if(fictionalConsent!==true||!SHOPS.has(shop))return{ok:false,reason:'fictional-shop-opt-in-required'};
  if(!Number.isInteger(difficulty)||!RULES[difficulty]||!validPose(player)||!validPose(safeCheckpoint)||!guarded(canRespawn,safeCheckpoint))return{ok:false,reason:'invalid-start'};
  // A real safe exit/checkpoint must be supplied by the interior controller.
  // Validate the checkpoint using the host’s actual walkable floor.
  reset();const rule=RULES[difficulty];
  for(let n=0;n<rule.patrols;n++)if(!spawn(player,traffic,n)){reset();return{ok:false,reason:'no-safe-patrol-placement'}}
  phase='active';wanted=difficulty;remaining=rule.seconds;shopId=shop;checkpoint={x:safeCheckpoint.x,y:safeCheckpoint.y,z:safeCheckpoint.z,yaw:Number.isFinite(safeCheckpoint.yaw)?safeCheckpoint.yaw:0};routeClock=1;
  return{ok:true,state:snapshot()};
 }
 function updateTarget(player){
  const hit=network.closestLane(player,{levelAware:true,maxDistance:15,priorY:player.y});
  const next=allowed(hit?.lane)?hit.lane.id:null;if(next===targetId)return;targetId=next;distanceToTarget=new Map();if(!next)return;
  // Reverse breadth-first map over the existing directed game graph; bounded
  // to one network traversal when the target moves to a different game lane.
  const q=[next];distanceToTarget.set(next,0);
  for(let i=0;i<q.length&&i<arcs.size;i++)for(const prev of reverse.get(q[i])||[])if(!distanceToTarget.has(prev)){distanceToTarget.set(prev,distanceToTarget.get(q[i])+1);q.push(prev)}
 }
 function choose(arc,player){
  const options=nextArcIds(arc).map(id=>arcs.get(id)).filter(allowed);
  return options.sort((a,b)=>(distanceToTarget.get(a.id)??1e6)-(distanceToTarget.get(b.id)??1e6)||dist(a.path.points.at(-1),player)-dist(b.path.points.at(-1),player)||a.id.localeCompare(b.id))[0]||null;
 }
 function move(v,dt,player,traffic){
  const a=arcs.get(v.arc);if(!allowed(a)){v.speed=0;v.pose.velocity=0;return;}
  const rule=RULES[wanted],nextSpeed=Math.min(rule.speed,a.speed??4,v.speed+2.4*dt),nextAlong=Math.min(a.path.length,v.along+nextSpeed*dt),p=roadPose(a,nextAlong,nextSpeed);
  // Every small swept step is checked against the surveyed road, live static
  // colliders, player, residents and traffic. The police never ram anything.
  if(blocked(p,v.pose,player,traffic,v)){v.speed=0;v.pose.velocity=0;return;}
  v.along=nextAlong;v.speed=nextSpeed;v.pose=p;if(nextAlong<a.path.length-1e-5)return;
  const next=choose(a,player);if(!next||next.kind==='turn'&&(!guarded(allowTurn,next,a)||patrols.some(other=>other!==v&&arcs.get(other.arc)?.kind==='turn'&&arcs.get(other.arc)?.junction===next.junction))){v.speed=0;v.pose.velocity=0;return;}
  // No shortcuts through geometry or from upper lane to lower lane.
  const first=roadPose(next,0,0);if(Math.hypot(first.x-p.x,first.y-p.y,first.z-p.z)>.12||blocked(first,p,player,traffic,v)){v.speed=0;v.pose.velocity=0;return;}
  v.arc=next.id;v.along=0;v.pose=first;v.speed=Math.min(v.speed,2.8);
 }
 function update(dt,{player,traffic=[],paused=false}={}){
  if(phase!=='active'||paused||!validPose(player))return snapshot();
  dt=clamp(Number.isFinite(dt)?dt:0,0,.25);if(!dt)return snapshot();
  routeClock+=dt;if(routeClock>=.75){routeClock=0;updateTarget(player);}
  // The only objective is an arcade timer and nonviolent proximity tag,
  // not practical evasion, concealment or criminal procedures.
  const steps=Math.ceil(dt/.035),step=dt/steps;
  for(let i=0;i<steps;i++){
   for(const v of patrols)move(v,step,player,traffic);
   const tagged=patrols.some(v=>Math.abs(v.pose.y-player.y)<.7&&dist(v.pose,player)<4.8&&guarded(canTag,v.pose,player));
   tagTime=tagged?tagTime+step:0;remaining=Math.max(0,remaining-step);
   if(tagTime>=1.25)return end('tagged');
   if(remaining<=1e-6)return end('escape');
  }
  return snapshot();
 }
 return{start,update,reset,snapshot};
}
