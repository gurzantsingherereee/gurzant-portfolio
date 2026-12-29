// AIR Phase 4 opt-in race controller. Every route point is
// sourced from the existing lane network; no independent roads or hidden
// AI position updates. All four rides share the physical ground controller.
import {advanceGroundRide,safeGroundSpawn,groundShape,applyRideDamage} from './manual-traffic.js';

const ROADS=Object.freeze(['ring-north','ring-northeast-west','ring-northeast-east','ring-east','ring-southeast-east','ring-southeast-south','ring-south','ring-southwest-south','ring-southwest-west','ring-west','ring-northwest-west','ring-northwest-north']);
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const mod=(n,m)=>((n%m)+m)%m,dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const shape=groundShape('car'),MAX_STEP=.05;
export const STREET_RACE_ID='air-ring-race';
export const STREET_RACE_NAME='AIR Ring Circuit';
export const STREET_RACE_CARS=Object.freeze([
 {id:'street-race-player',name:'You',colour:'#ff682e',track:0,row:1},
 {id:'street-race-rival-1',name:'Rival 01',colour:'#43959e',track:1,row:0,throttle:.88},
 {id:'street-race-rival-2',name:'Rival 02',colour:'#c9b64e',track:0,row:0,throttle:.80},
 {id:'street-race-rival-3',name:'Rival 03',colour:'#b76d9f',track:1,row:1,throttle:.73}
]);
function sample(track,along){
 const d=mod(along,track.length),c=track.cumulative,p=track.points;let lo=0,hi=c.length-1;
 while(hi-lo>1){const i=(lo+hi)>>1;if(c[i]<=d)lo=i;else hi=i}
 const a=p[lo],b=p[hi],f=(d-c[lo])/Math.max(1e-8,c[hi]-c[lo]),dx=b.x-a.x,dz=b.z-a.z,n=Math.hypot(dx,dz)||1;
 return{x:a.x+dx*f,y:a.y+(b.y-a.y)*f,z:a.z+dz*f,dx:dx/n,dz:dz/n,yaw:Math.atan2(-dx,-dz),along:d,segment:lo};
}
function nearest(track,s,hint,window=24){
 // Limit the search to the last physically reached segment's neighbourhood.
 // This prevents a shortcut, nearby bridge or opposite lane snapping progress.
 const d=mod(hint,track.length),mid=sample(track,d).segment,n=track.points.length-1;
 let best=null;const p=track.points,c=track.cumulative;
 const consider=i=>{const a=p[i],b=p[i+1],base=c[i],gap=Math.abs(mod(base-d+track.length/2,track.length)-track.length/2);
  if(gap>window+3)return;const dx=b.x-a.x,dz=b.z-a.z,l=dx*dx+dz*dz||1,t=clamp(((s.x-a.x)*dx+(s.z-a.z)*dz)/l,0,1),q={x:a.x+dx*t,z:a.z+dz*t,y:a.y+(b.y-a.y)*t};
  const distance=Math.hypot(s.x-q.x,s.z-q.z),error=distance+Math.abs((s.y-.1)-q.y)*3;
  if(!best||error<best.error)best={...q,error,distance,along:base+(c[i+1]-base)*t,yaw:Math.atan2(-dx,-dz)};
 };
 // Source samples are densely spaced; scan until cumulative distance exceeds
 // the window instead of scanning the full 1.5 km circuit every frame.
 consider(mid);for(const side of [-1,1])for(let k=1;k<n;k++){const i=mod(mid+k*side,n),gap=Math.abs(mod(c[i]-d+track.length/2,track.length)-track.length/2);if(gap>window+4)break;consider(i);}
 return best;
}
function trackFrom(network,index){
 const lanes=ROADS.map(id=>network.lanes.find(l=>l.roadId===id&&l.direction===1&&l.index===index&&l.types.includes('sedan')));
 if(lanes.some(l=>!l))throw Error('Street race circuit missing a continuous existing ring lane');
 const arcs=[];for(let i=0;i<lanes.length;i++){const a=lanes[i],b=lanes[(i+1)%lanes.length],turn=a.next.map(id=>network.turnMap.get(id)).find(t=>t?.toLane===b.id&&t.types.includes('sedan'));if(!turn)throw Error('Street race circuit missing physical connector: '+a.id+' → '+b.id);arcs.push(a,turn);}
 const points=[],cumulative=[],sections=[];let seam=0,length=0;
 for(const arc of arcs){const from=length,p=arc.path.points;
  if(points.length){const prev=points.at(-1);seam=Math.max(seam,Math.hypot(prev.x-p[0].x,prev.y-p[0].y,prev.z-p[0].z));}
  for(const q of p){const prev=points.at(-1);if(prev&&dist(prev,q)<1e-5)continue;if(prev)length+=dist(prev,q);points.push({x:q.x,y:q.y,z:q.z});cumulative.push(length);}
  sections.push({from,to:length,id:arc.id,road:arc.roadId??network.laneMap.get(arc.fromLane)?.roadId,arc});
 }
 const end=points.at(-1),first=points[0];seam=Math.max(seam,Math.hypot(end.x-first.x,end.y-first.y,end.z-first.z));
 if(seam>.09)throw Error('Street race source lane seam exceeds physical tolerance: '+seam);
 if(dist(end,first)>1e-5){length+=dist(end,first);points.push({...first});cumulative.push(length);}
 return{points,cumulative,length,sections,seam,index};
}
const sectionAt=(track,along)=>track.sections.find(a=>mod(along,track.length)<=a.to+.001)||track.sections.at(-1);
function equivalent(trackA,trackB,along){const sa=sectionAt(trackA,along),i=trackA.sections.indexOf(sa),sb=trackB.sections[i],d=mod(along,trackA.length);return sb.from+clamp((d-sa.from)/Math.max(.001,sa.to-sa.from),0,1)*(sb.to-sb.from);}
export function buildStreetRaceCourse(network){
 if(!network?.lanes||!network?.turnMap)throw TypeError('A real organic lane network is required');
 const tracks=[trackFrom(network,0),trackFrom(network,1)],base=tracks[0],start=46,n=Math.ceil(base.length/95),gates=[];
 for(let i=0;i<n;i++){const along=mod(start+base.length*i/n,base.length),a=sample(base,along),b=sample(tracks[1],equivalent(base,tracks[1],along)),dx=a.dx+b.dx,dz=a.dz+b.dz,norm=Math.hypot(dx,dz)||1;
  gates.push({id:i,along,x:(a.x+b.x)/2,y:(a.y+b.y)/2,z:(a.z+b.z)/2,dx:dx/norm,dz:dz/norm,halfWidth:dist(a,b)/2+1.9});
 }
 const grid=STREET_RACE_CARS.map(c=>({...c,...sample(tracks[c.track],equivalent(base,tracks[c.track],start-8-c.row*10))}));
 return Object.freeze({id:STREET_RACE_ID,name:STREET_RACE_NAME,tracks,base,start,gates,grid,length:base.length,roadIds:ROADS,gateSpacing:base.length/n});
}
// Gate crossings must be forward, swept, laterally inside the real same-
// direction carriageway and on the same grade. A flyover above does not count.
export function crossesStreetRaceGate(prev,next,gate){
 if(!prev||!next||!gate)return false;
 const a=(prev.x-gate.x)*gate.dx+(prev.z-gate.z)*gate.dz,b=(next.x-gate.x)*gate.dx+(next.z-gate.z)*gate.dz;
 if(a>=0||b<0||b-a<1e-6)return false;const t=-a/(b-a),x=prev.x+(next.x-prev.x)*t,z=prev.z+(next.z-prev.z)*t,y=prev.y+(next.y-prev.y)*t-.1;
 return Math.abs((x-gate.x)*gate.dz-(z-gate.z)*gate.dx)<=gate.halfWidth&&Math.abs(y-gate.y)<.55;
}
function trafficPose(c){return{id:c.id,kind:'vehicle',shape,pose:{...c.state,y:c.state.y-.1,velocity:c.state.groundSpeed||0,visible:true}};}
function aiInput(c,course,others,signalAllows){
 const tr=course.tracks[c.track],near=nearest(tr,c.state,c.hint,20);if(near)c.hint=near.along;
 const speed=Math.max(0,c.state.groundSpeed||0),aim=sample(tr,c.hint+clamp(3.0+speed*.38,3,7.7)),heading=Math.atan2(c.state.x-aim.x,c.state.z-aim.z),err=wrap(heading-c.state.yaw);
 const further=sample(tr,c.hint+15),bend=Math.abs(wrap(further.yaw-aim.yaw));
 let throttle=c.throttle*clamp(1.05-bend*.78,.38,1),turn=clamp(err*2.4,-1,1);
 if(Math.abs(err)>.45)throttle=Math.min(throttle,.35);
 // Bounded gap controller. Do not teleport past a stalled racer; wait behind
 // it or let the player overtake on the parallel physical lane.
 for(const other of others){const p=other.pose,dx=p.x-c.state.x,dz=p.z-c.state.z,fx=-Math.sin(c.state.yaw),fz=-Math.cos(c.state.yaw),ahead=dx*fx+dz*fz,lateral=Math.abs(dx*fz-dz*fx);
  if(ahead>0&&ahead<15&&lateral<2.25&&Math.abs(p.y-(c.state.y-.1))<.8)throttle=Math.min(throttle,clamp((ahead-5.1)/8,0,1));}
 // Probe only the small stopping-distance corridor along the actual lane.
 // Red signals remain a physical driving rule for computer-controlled cars;
 // the player retains the existing courtesy warning and direct control.
 const brakingDistance=Math.max(2.5,speed*speed/(2*5.8)+1.4);
 for(let ahead=.6;ahead<=brakingDistance+.6;ahead+=.6){
  const q=sample(tr,c.hint+ahead);
  if(!signalAllows({...q,y:q.y+.1},c.state,c)){
   const safePace=Math.sqrt(2*5.8*Math.max(0,ahead-.95));
   throttle=Math.min(throttle,safePace/shape.max);break;
  }
 }
 return{forward:throttle,turn};
}
function carProgress(c,course){
 const tr=course.tracks[c.track],q=nearest(tr,c.state,c.hint,24);if(q){c.hint=q.along;const base=equivalent(tr,course.base,q.along),fromStart=mod(base-course.start,course.length);
  // Ranking bounded by validated gates, not merely highest projected distance.
  const lower=c.started?c.laps*course.length+c.passed*course.gateSpacing:-40;
  const upper=c.started?c.laps*course.length+(c.passed+1)*course.gateSpacing:0;
  const raw=c.started?c.laps*course.length+fromStart:(fromStart>course.length/2?fromStart-course.length:0);
  c.progress=clamp(raw,lower,upper);
 }
}
function actualRoad(c,course){
 const tr=course.tracks[c.track],q=nearest(tr,c.state,c.hint,24),sec=sectionAt(tr,q?.along??c.hint);
 return{distance:q?.distance??99,yaw:q?.yaw??c.state.yaw,lane:sec?.arc?.road??{kind:'expressway'}};
}
// API uses the already-approved Rapier adapter and existing live scene wheel
// surface callback. The owner keeps adapter lifetime and ambient traffic,
// rendering and UI ownership. Restart is an explicit, validated reset only.
export function createStreetRace(course,{laps=2,countdown=3,maxSeconds=laps*300,surfaceAt,nearbyStatic=()=>[],trafficAt=()=>[],physics=null,weather=()=> 'clear',signalAllows=()=>true,onImpact=()=>{},onRule=()=>{},nearestRoad=null}={}){
 if(!course?.tracks?.length||typeof surfaceAt!=='function')throw TypeError('Street race requires surveyed route and physical wheel surface');
 if(!Number.isInteger(laps)||laps<1||laps>4)throw RangeError('Street race laps must be 1–4');
 if(!Number.isFinite(countdown)||countdown<0||countdown>10||!Number.isFinite(maxSeconds)||maxSeconds<=0)throw RangeError('Street race timer must be finite');
 let cars=[],phase='idle',remaining=countdown,elapsed=0,clock=0,stepCount=0,failure=null,finishOrder=[];
 const EMPTY=Object.freeze([]),rivalTraffic=STREET_RACE_CARS.slice(1).map(c=>({id:c.id,kind:'vehicle',type:'sedan',shape,pose:{x:0,y:0,z:0,yaw:0,visible:false,velocity:0}}));
 const ambient=rivalTraffic.map(c=>({id:c.id,x:0,y:0,z:0,yaw:0,visible:false,velocity:0,type:'sedan',footprint:shape}));
 const walker=rivalTraffic.map(c=>({id:c.id,kind:'vehicle',minX:0,maxX:0,minY:0,maxY:0,minZ:0,maxZ:0}));
 const isActive=()=>['countdown','racing','finished'].includes(phase);
 function syncExternal(){
  for(let i=0;i<rivalTraffic.length;i++){
   const c=cars[i+1],pose=rivalTraffic[i].pose;
   if(!c||!isActive()){pose.visible=false;ambient[i].visible=false;continue}
   const s=c.state,x=s.x,y=s.y-.1,z=s.z,yaw=s.yaw||0,velocity=phase==='finished'?0:s.groundSpeed||0,co=Math.abs(Math.cos(yaw)),si=Math.abs(Math.sin(yaw)),hw=(shape.w*co+shape.l*si)/2,hl=(shape.w*si+shape.l*co)/2;
   Object.assign(pose,{x,y,z,yaw,velocity,visible:true});
   Object.assign(ambient[i],{x,y,z,yaw,velocity,visible:true});
   Object.assign(walker[i],{minX:x-hw,maxX:x+hw,minY:y,maxY:y+shape.h,minZ:z-hl,maxZ:z+hl});
  }
 }
 function restart({playerDamage=cars[0]?.state?.rideDamage}={}){const proposed=[];for(const g of course.grid){const ambient=trafficAt(g)||[],others=proposed.map(trafficPose),state=safeGroundSpawn({...g,exact:true},'car',{surfaceAt,staticBoxes:[...nearbyStatic(g,12)],traffic:[...ambient,...others]});
   if(!state){failure='Race starting grid occupied or physically unsupported';return false;}
   if(g.id===STREET_RACE_CARS[0].id&&playerDamage)state.rideDamage={...playerDamage};
   proposed.push({...g,state,hint:g.along,started:false,laps:0,passed:0,nextGate:0,progress:-(8+g.row*10),finishTime:null});
  }
  cars=proposed;phase=countdown?'countdown':'racing';remaining=countdown;elapsed=0;clock=0;stepCount=0;failure=null;finishOrder=[];syncExternal();return true;
 }
 function score(c,before){if(c.finishTime!==null)return;
  const g=course.gates[c.nextGate];if(crossesStreetRaceGate(before,c.state,g)){
   if(c.nextGate===0){if(c.started){c.laps++;if(c.laps>=laps){c.finishTime=elapsed;c.progress=laps*course.length;finishOrder.push(c.id);return;}}else c.started=true;c.passed=0;c.nextGate=1;}
   else{c.passed=c.nextGate;c.nextGate=(c.nextGate+1)%course.gates.length;}
  }
  carProgress(c,course);
 }
 function substep(dt,input){clock+=dt;
  if(phase==='countdown'){remaining=Math.max(0,remaining-dt);if(remaining<=1e-6){remaining=0;phase='racing';}return;}
  if(phase!=='racing')return;elapsed+=dt;stepCount++;
  // Rotate processing order: two cars closing simultaneously cannot use the
  // same stale snapshot, but neither gets a permanent update priority.
  const order=cars.slice(stepCount%cars.length).concat(cars.slice(0,stepCount%cars.length));
  for(const c of order){const before={...c.state},rivals=cars.filter(x=>x!==c).map(trafficPose),ambient=(trafficAt(c.state)||[]).filter(o=>!cars.some(x=>x.id===o.id)),traffic=[...rivals,...ambient];
   const human=c.id===STREET_RACE_CARS[0].id,command=human?input:aiInput(c,course,traffic,signalAllows);
   advanceGroundRide(c.state,command||{},dt,{mode:'car',surfaceAt,nearestRoad:p=>nearestRoad?.(p)??actualRoad(c,course),staticBoxes:[...nearbyStatic(c.state,12)],traffic,physics,now:clock,weather:weather(),signalAllows:(p,prev)=>signalAllows(p,prev,c),onRule:reason=>onRule({car:c.id,reason}),onImpact:e=>{
    const other=cars.find(r=>r.id===e.other?.id);if(other&&e.impact>.75&&(other.state.lastImpactAt===undefined||clock-other.state.lastImpactAt>.45)){other.state.rideDamage=applyRideDamage(other.state.rideDamage,e.npcSide||'front',e.impact);other.state.lastImpactAt=clock;}
    onImpact({...e,car:c.id});
   }});
   // Failsafe for the last centimetres of braking if the signal changes on
   // this very step. Keep the last legal supported pose; never teleport the
   // dashing AI or disable collision. This is not applied to player controls.
   if(!human&&!signalAllows(c.state,before,c)){
    const damage=c.state.rideDamage,lastImpactAt=c.state.lastImpactAt;
    Object.assign(c.state,before,{groundSpeed:0,vx:0,vz:0,rideSteer:0,rideDamage:damage,lastImpactAt});
    onRule({car:c.id,reason:'yield'});
   }
   score(c,before);
  }
  if(cars[0]?.finishTime!==null||elapsed>=maxSeconds){phase='finished';if(cars[0]?.finishTime===null)failure='Time limit reached';for(const c of cars)Object.assign(c.state,{groundSpeed:0,vx:0,vz:0,rideSteer:0});}
  syncExternal();
 }
 function step(dt,input){if(!Number.isFinite(dt)||dt<=0)return;dt=Math.min(.13,dt);const n=Math.ceil(dt/MAX_STEP);for(let i=0;i<n;i++)substep(dt/n,input);}
 function tick(dt,input){step(dt,input);return snapshot();}
 function snapshot(){const ranking=[...cars].sort((a,b)=>a.finishTime!==null&&b.finishTime!==null?a.finishTime-b.finishTime:a.finishTime!==null?-1:b.finishTime!==null?1:b.progress-a.progress).map((c,i)=>({id:c.id,name:c.name,position:i+1,lap:c.laps,checkpoint:c.nextGate,finishTime:c.finishTime,progress:c.progress,damage:c.state.rideDamage?.total||0}));
  return{phase,elapsed,countdown:Math.ceil(remaining),laps,failure,ranking,player:cars[0]?.state??null,playerPosition:ranking.find(c=>c.id===STREET_RACE_CARS[0].id)?.position??null,cars:cars.map(c=>({id:c.id,name:c.name,colour:c.colour,state:c.state,track:c.track,nextGate:c.nextGate,laps:c.laps,finishTime:c.finishTime})),finishOrder:[...finishOrder]};
 }
 return{course,restart,step,tick,snapshot,traffic:()=>isActive()?rivalTraffic:EMPTY,externalTraffic:()=>isActive()?ambient:EMPTY,groundObstacles:()=>isActive()?ambient:EMPTY,walkObstacles:()=>isActive()?walker:EMPTY,cancel(){phase='cancelled';syncExternal();},get player(){return cars[0]?.state??null;}};
}
// Optional deterministic route-following test driver; never used as an
// automated player in production. It emits ordinary steering/throttle input.
export function streetRaceTestInput(course,state,track=0,hint=course.start-18,throttle=1){const tr=course.tracks[track],q=nearest(tr,state,hint,25),along=q?.along??hint,aim=sample(tr,along+clamp(3+Math.abs(state.groundSpeed||0)*.38,3,7.7)),err=wrap(Math.atan2(state.x-aim.x,state.z-aim.z)-state.yaw),bend=Math.abs(wrap(sample(tr,along+15).yaw-aim.yaw));return{along,input:{forward:Math.min(throttle,clamp(1.05-bend*.78,.38,1),Math.abs(err)>.45?.35:1),turn:clamp(err*2.4,-1,1)}}}
