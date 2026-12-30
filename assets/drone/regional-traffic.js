// Nearby left-hand traffic on the authored, physically paved regional network.
// Never place traffic on survey-only continental corridors. Existing city
// traffic remains separate. Each route is accepted only after wheel/body survey.
import * as T from 'three';
import {cedarTrafficCircuits} from './cedar-life-routes.js';
import {createFleetVisuals} from './vehicle-assets.js';
import {FLEET_BODY_BOUNDS,FLEET_VARIANTS,trafficVariant} from './fleet-visuals.js';
import {fitVehicleGrounding} from './vehicle-grounding.js';
import {applyRideDamage,groundShape,RIDE_SHAPES} from './manual-traffic.js';
import {renderVehicleDamage,clearVehicleDamage} from './vehicle-damage.js';
const BUDGETS=Object.freeze({low:{count:3,radius:84,detail:17,height:42},medium:{count:5,radius:115,detail:25,height:58},high:{count:8,radius:150,detail:36,height:80}});
export const REGIONAL_TRAFFIC_BUDGETS=BUDGETS;
const tier=t=>BUDGETS[t]?t:'low',distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),lerp=(a,b,t)=>a+(b-a)*t,clamp=(a,l,h)=>Math.max(l,Math.min(h,a));
const valid=p=>Number.isFinite(p?.x)&&Number.isFinite(p?.z);
const PAINTS=['#d4d8d6','#315b7f','#8d4937','#687e72','#a4a39b'];
function clean(points){return points.filter((p,i)=>!i||distance(p,points[i-1])>.001).map(p=>({x:p.x,z:p.z,y:p.y??0}));}
function measure(points){let d=0;return points.map((p,i)=>({...p,d:i?(d+=distance(p,points[i-1])):0}));}
function at(points,d){d=clamp(d,0,points.at(-1).d);let lo=0,hi=points.length-1;while(lo+1<hi){const m=(lo+hi)>>1;if(points[m].d<=d)lo=m;else hi=m}const a=points[lo],b=points[hi],u=(d-a.d)/(b.d-a.d||1);return{x:lerp(a.x,b.x,u),y:lerp(a.y,b.y,u),z:lerp(a.z,b.z,u)}}
function sectionBetween(path,a,b){const first=path.reduce((best,p,i)=>distance(p,a)<distance(path[best],a)?i:best,0),last=path.reduce((best,p,i)=>distance(p,b)<distance(path[best],b)?i:best,0),part=first<=last?path.slice(first,last+1):path.slice(last,first+1).reverse();return [a,...part,b];}
// Round only hard junction corners at neighbouring path joins. Existing
// soft road curves are kept unchanged. Smooth connector geometry is itself
// surveyed below; an unsafe turn is never made an AI path.
function round(points,closed,cornerRadius=4.1){
 const q=measure(clean(points));if(closed&&distance(q[0],q.at(-1))>.001)q.push({...q[0],d:q.at(-1).d+distance(q[0],q.at(-1))});
 const length=q.at(-1).d;if(length<8)return [];
 const sample=d=>at(q,closed?((d%length)+length)%length:d);
 const corners=[];
 for(let i=closed?0:1;i<q.length-1;i++){
  const p=q[i],prev=q[(i-1+q.length-1)%(q.length-1)],next=q[i+1],a={x:p.x-prev.x,z:p.z-prev.z},b={x:next.x-p.x,z:next.z-p.z},norm=Math.hypot(a.x,a.z)*Math.hypot(b.x,b.z);
  if(norm&&((a.x*b.x+a.z*b.z)/norm)<.82)corners.push({d:p.d,p,r:cornerRadius});
 }
 const row=[];
 for(let i=0,n=Math.ceil(length/.45);i<=n;i++){
  let d=length*i/n,v=sample(d);
  const c=corners.find(c=>Math.abs(d-c.d)<c.r||closed&&Math.abs(d-c.d-length)<c.r||closed&&Math.abs(d-c.d+length)<c.r);
  if(c){let diff=d-c.d;if(closed){if(diff>length/2)diff-=length;if(diff< -length/2)diff+=length}const a=sample(c.d-c.r),b=sample(c.d+c.r),u=clamp((diff+c.r)/(2*c.r),0,1),w=1-u;v={x:w*w*a.x+2*u*w*c.p.x+u*u*b.x,z:w*w*a.z+2*u*w*c.p.z+u*u*b.z,y:w*w*a.y+2*u*w*c.p.y+u*u*b.y};}
  row.push(v);
 }
 return measure(clean(row));
}
function leftLane(center,dir,offset,closed){const p=dir===1?center:center.slice().reverse(),last=p.length-1;
 return measure(p.map((q,i)=>{const a=p[i===0&&closed?last-1:Math.max(0,i-1)],b=p[i===last&&closed?1:Math.min(last,i+1)],dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz)||1;return {...q,x:q.x+dz*offset/l,z:q.z-dx*offset/l};}));
}
function poseAt(path,d){const L=path.length,s=path.closed?(d%L+L)%L:clamp(d,0,L),p=at(path.points,s),a=at(path.points,Math.max(0,s-.45)),b=at(path.points,Math.min(L,s+.45));let dx=b.x-a.x,dz=b.z-a.z;if(Math.abs(dx)+Math.abs(dz)<.0001){dx=path.points[1].x-path.points[0].x;dz=path.points[1].z-path.points[0].z}return {...p,yaw:Math.atan2(-dx,-dz)};}
function floorSurface(sample){return{sample(x,z,expected){const q=sample(x,z);return q?.kind==='road'&&Number.isFinite(q.y)&&Math.abs(q.y-expected)<.42?q.y:null;}}}
function fitPose(p,variant,sample,underRoad=sample){const f=FLEET_BODY_BOUNDS[variant],spec=FLEET_VARIANTS[variant],y=sample(p.x,p.z);if(y?.kind!=='road')return null;p={...p,y:y.y};
 // Four visible corners (actual fleet envelope) must be on physical asphalt.
 // A larger car must not borrow pavement from an adjacent raised sidewalk.
 const cs=Math.cos(p.yaw),sn=Math.sin(p.yaw),ground=fitVehicleGrounding(p,spec.type,true,floorSurface(sample),null,0,null,variant);
 if(!ground.contact)return null;
 for(const x of [-f.w*.5,f.w*.5])for(const z of [-f.l*.5,f.l*.5]){
  const xx=p.x+x*cs+z*sn,zz=p.z-x*sn+z*cs,q=sample(xx,zz);
  if(q?.kind==='sidewalk'){
   // Rare overlapping curb at joined T-junctions: wheel contacts remain
   // real asphalt. The chassis overhang may clear a low kerb, but only
   // if an actual asphalt triangle is present beneath it and its underside
   // has at least 18cm ride clearance on the fitted chassis plane.
   const road=underRoad(xx,zz),under=ground.y+.18+x*Math.sin(ground.roll)-z*Math.sin(ground.pitch);
   if(road?.kind!=='road'||q.y-road.y>.121||q.y>under-.015)return null;
  }else if(q?.kind!=='road'||Math.abs(q.y-p.y)>.38)return null;
 }
 return ground.contact?{...p,...ground,roadY:p.y}:null;
}
function* surveyedRoute(id,center,dir,offset,closed,sample,underRoad,cornerRadius=4.1){
 const points=leftLane(round(center,closed,cornerRadius),dir,offset,closed);if(points.length<5)return null;
 const path={id:id+':'+dir,points,closed,length:points.at(-1).d,dir,offset};
 const variants=['Compact','Sedan','SUV'],accepted=[];let probes=0;
 for(const variant of variants){let safe=true;for(let i=0,n=Math.ceil(path.length/.7);i<=n;i++){probes++;if(probes%24===0)yield null;if(!fitPose(poseAt(path,path.length*i/n),variant,sample,underRoad)){safe=false;break}}if(safe)accepted.push(variant);}
 if(!accepted.length)return null;return {...path,variants:accepted,probes};
}
function* scanRegionalTraffic({highway,capitalExpansion,cedar=null,sample=cedar?.sample||capitalExpansion?.sample||highway?.sample,focus=null}={}){
 if(!highway?.sections||typeof sample!=='function')return;
 const jobs=[],loop=highway.loop,add=(id,center,width,closed,fallback=[])=>{for(const dir of [1,-1])jobs.push({id,center,width,closed,dir,fallback});};
 if(loop){
  const rejoin=loop.rejoin,terminal=highway.last;
  const main=[...sectionBetween(highway.sections,rejoin,terminal),...loop.sections,rejoin];
  add('scenic-connector-circuit',main,6,true);
  // Physical closed intervals above the loop junction stay separate from
  // capital traffic. Streaming vehicles only enter/leave outside local view.
  const spur=highway.sections.filter(p=>p.d>34&&p.d<rejoin.d-14);
  if(spur.length>12)add('northern-through-lanes',spur,6,false);
  const plans=capitalExpansion?.plans||[capitalExpansion].filter(Boolean);
  let prior=loop.sections;
  for(const [i,plan] of plans.entries()){
   const outer=plan.paths?.[0];if(!outer)continue;
   const a=outer[0],b=outer.at(-1);
   add(i?'east-gardens-circuit':'north-quarter-circuit',[...outer,...sectionBetween(prior,b,a)],6.8,true);
   prior=outer;
   // Inner collector forms another real closed circuit via the east
   // perimeter, so no fictional T-junction turnaround is needed.
   const inner=plan.paths?.[1];if(inner?.length>15)add(i?'east-gardens-cross-circuit':'north-quarter-cross-circuit',[...inner,...sectionBetween(outer,inner.at(-1),inner[0])],6.8,true);
  }
 }
 for(const c of cedarTrafficCircuits(cedar,capitalExpansion))add(c.id,c.points,c.width,c.closed,c.fallback);
 if(valid(focus)){const cost=j=>Math.min(...j.center.filter((p,i)=>i%6===0).map(p=>distance(focus,p)));jobs.sort((a,b)=>cost(a)-cost(b));}
 const underRoad=(x,z)=>[highway.sample(x,z),capitalExpansion?.localSample(x,z,false),cedar?.localSample(x,z,false)].filter(q=>q?.kind==='road').sort((a,b)=>b.y-a.y)[0]||null;
 for(const job of jobs){let r=null;for(const center of [job.center,...job.fallback]){for(const c of [4.1,3.3,4.9]){r=yield* surveyedRoute(job.id,center,job.dir,job.width/4,job.closed,sample,underRoad,c);if(r)break;}if(r)break;}if(r)yield r;}
}
function* scanHarvestTraffic(town,sample,underRoad){
 if(!town?.plan?.roads)return;
 for(const [i,road] of town.plan.roads.entries()){
  if(!road.closed)continue;const center=town.mapPaths?.[i];if(!center?.length)continue;
  for(const dir of [1,-1]){const r=yield* surveyedRoute(road.id,center,dir,road.width/4,true,sample,underRoad,4.1);if(r)yield r;}
 }
}
// Two real Sylvan loops, sharing the existing inner collector. The northern
// circuit uses the surveyed regional highway; neither loop adds geometry.
function* scanSylvanTraffic(town,highway,sample,underRoad){
 const [west,east,outer,inner]=town?.paths||[];
 if(!west?.length||!east?.length||!outer?.length||!inner?.length||!highway?.sections?.length)return;
 const a=west[0],b=east[0],c=inner[0],d=inner.at(-1);
 const highwaySlice=highway.sections.filter(p=>p.x>Math.min(a.x,b.x)+.001&&p.x<Math.max(a.x,b.x)-.001&&Math.abs(p.z-a.z)<.5).sort((p,q)=>b.x>a.x?q.x-p.x:p.x-q.x);
 const north=[a,c,d,b,...highwaySlice,a],south=[c,outer[0],outer.at(-1),d,c];
 for(const [id,center] of [['sylvan-highway-circuit',north],['sylvan-market-circuit',south]])for(const dir of [1,-1]){
  let r=null;
  for(const radius of [4.1,3.3,4.9,2.5,5.7]){r=yield* surveyedRoute(id,center,dir,1.8,true,sample,underRoad,radius);if(r)break;}
  if(r)yield r;
 }
}
export function planSylvanTraffic({sylvanTown,sylvanRoad,sample,underRoad=sample}){return [...scanSylvanTraffic(sylvanTown,sylvanRoad,sample,underRoad)].filter(Boolean);}
export function planRegionalTraffic(options){return [...scanRegionalTraffic(options)].filter(Boolean);}
function hull(p,variant){const f=FLEET_BODY_BOUNDS[variant],c=Math.abs(Math.cos(p.yaw)),s=Math.abs(Math.sin(p.yaw)),pitch=Math.abs(p.pitch||0),roll=Math.abs(p.roll||0),raise=Math.sin(pitch)*f.l/2+Math.sin(roll)*f.w/2;
 return{minX:p.x-(c*f.w+s*f.l)/2-.045,maxX:p.x+(c*f.w+s*f.l)/2+.045,minZ:p.z-(s*f.w+c*f.l)/2-.045,maxZ:p.z+(s*f.w+c*f.l)/2+.045,minY:p.y-raise-.03,maxY:p.y+f.h+raise+.08};
}
const overlap=(a,b,m=0)=>a.minX<b.maxX+m&&a.maxX>b.minX-m&&a.minZ<b.maxZ+m&&a.maxZ>b.minZ-m&&a.minY<b.maxY+.2&&a.maxY>b.minY-.2;
const playerHull=p=>{
 // Match the manual controller's true footprint, conservatively projected to
 // a world-aligned box. A 4.9m-wide square made properly separated opposing
 // lanes look occupied and stopped both cars. Keep an extra 5cm clearance,
 // plus the normal explicit yielding margin used by the caller.
 const ground=RIDE_SHAPES[p.rideMode]&&!p.walking;
 if(ground){const f=groundShape(p.rideMode),c=Math.abs(Math.cos(p.yaw||0)),s=Math.abs(Math.sin(p.yaw||0)),x=(c*f.w+s*f.l)/2+.05,z=(s*f.w+c*f.l)/2+.05;
  return{minX:p.x-x,maxX:p.x+x,minZ:p.z-z,maxZ:p.z+z,minY:p.y-.25,maxY:p.y+f.h+.1};}
 const r=(p.rideMode==='walk'||p.walking===true)?.7:p.rideMode==='drone'?.55:2.45;return{minX:p.x-r,maxX:p.x+r,minZ:p.z-r,maxZ:p.z+r,minY:p.y-.5,maxY:p.y+1.8};
};
export function createRegionalTraffic(scene,{highway,capitalExpansion,cedar=null,harvestTown=null,sylvanTown=null,sylvanRoad=null,sample=(x,z)=>sylvanTown?.sample(x,z)||sylvanRoad?.sample(x,z)||harvestTown?.sample(x,z)||cedar?.sample(x,z)||capitalExpansion?.sample(x,z)||highway?.sample(x,z),tier:initial='low',nearObstacles=()=>[],insideCity=()=>false,existingVehicles=()=>[],visualFactory=createFleetVisuals}={}){
 const routes=[];let survey=null,surveyDone=false,harvestSurvey=null,harvestDone=false,sylvanSurvey=null,sylvanDone=false;const root=new T.Group();root.name='AIR physical regional traffic';scene.add(root);
 const underRoad=(x,z)=>[highway?.sample(x,z),capitalExpansion?.localSample(x,z,false),cedar?.localSample(x,z,false),harvestTown?.sample(x,z),sylvanTown?.sample(x,z),sylvanRoad?.sample(x,z)].filter(q=>q?.kind==='road').sort((a,b)=>b.y-a.y)[0]||null;
 const visuals=visualFactory(),active=new Map(),stats={routes:0,active:0,real:0,stopped:0,draws:0,tier:tier(initial)};let current=tier(initial),closed=false,last=-Infinity,lastSelect=-Infinity,lastP=null,selection=0;
 function remove(a){active.delete(a.id);a.removed=true;clearVehicleDamage(a.obj);a.obj.removeFromParent();}
 function obstacles(p,r=24){return [...active.values()].filter(a=>distance(a.pose,p)<r+3).map(a=>({...a.box,id:a.id,kind:'regional vehicle'}));}
 function trafficNear(p,r=20){return [...active.values()].filter(a=>distance(a.pose,p)<r).map(a=>({id:a.id,kind:'vehicle',type:FLEET_VARIANTS[a.variant].type,shape:FLEET_BODY_BOUNDS[a.variant],pose:{...a.pose,visible:true,velocity:a.speed}}));}
 function impactTraffic(id,side,impact){const a=active.get(id);if(!a||!['front','rear','left','right'].includes(side)||!Number.isFinite(impact))return false;a.damage=applyRideDamage(a.damage,side,impact);a.speed=0;a.waitUntil=last+Math.min(2.2,.25+impact*.16);renderVehicleDamage(a.obj,a.damage);return true;}
 function setTier(t){t=tier(t);if(current!==t){current=t;lastSelect=-Infinity;}}
 function candidate(r,d,p){const variant=r.variants[0],pose=fitPose(poseAt(r,d),variant,sample,underRoad);if(!pose||insideCity(pose.x,pose.z)||distance(pose,p)<24)return null;return pose;}
 function select(p,b,t,sylvanLoaded){
  for(const a of [...active.values()])if(distance(a.pose,p)>b.radius+24)remove(a);
  if(active.size>b.count){const far=[...active.values()].sort((a,b)=>distance(b.pose,p)-distance(a.pose,p));for(const a of far.slice(0,active.size-b.count))remove(a);}
  const candidates=[];
  for(const r of routes){
   if(r.id.startsWith('sylvan-')&&!sylvanLoaded)continue;
   if(!r.closed&&distance(p,poseAt(r,r.length))<b.radius+12)continue;
   // Only the nearby slice is scanned, bounded by actual serviced road
   // length. Deterministic station offsets remain stable across visits.
   for(let i=0,d=10;d<r.length-8;d+=29,i++){
    const q=poseAt(r,d),range=distance(p,q);if(range<28||range>b.radius)continue;
    const id=r.id+':'+i;if(active.has(id))continue;
    const pose=candidate(r,d,p);if(pose)candidates.push({r,d,id,range,pose});
   }
  }
  const circuit=r=>r.id; // directional circuit, not just street loop
  const served=id=>[...active.values()].filter(a=>circuit(a.r)===id).length;
  const missingSylvan=candidates.find(c=>sylvanLoaded&&c.r.id.startsWith('sylvan-')&&!served(circuit(c.r)));
  // A survey completes incrementally. If the first local circuit filled the
  // budget before the second was accepted, admit one car from the newly
  // surveyed directional circuit by retiring an out-of-detail actor, not by teleporting
  // an on-screen vehicle or increasing the budget.
  if(missingSylvan&&active.size>=b.count){
   const retire=[...active.values()].filter(a=>a.r.id.startsWith('sylvan-')&&served(circuit(a.r))>1&&distance(a.pose,p)>b.detail+5).sort((a,b)=>distance(b.pose,p)-distance(a.pose,p))[0];
   if(retire)remove(retire);
  }
  candidates.sort((a,b)=>(sylvanLoaded&&a.r.id.startsWith('sylvan-')&&b.r.id.startsWith('sylvan-')?(served(circuit(a.r))-served(circuit(b.r))):0)||a.range-b.range||a.id.localeCompare(b.id));
  if(active.size>=b.count&&candidates.length){const far=[...active.values()].sort((a,b)=>distance(b.pose,p)-distance(a.pose,p))[0];if(distance(far.pose,p)>Math.max(2*b.detail,b.radius*.66)&&distance(far.pose,p)-candidates[0].range>28)remove(far);}
  for(const c of candidates){
   if(active.size>=b.count)break;
   const i=selection++,colour=PAINTS[i%PAINTS.length];
   // Only choose actual surveyed model variants; a fleet proxy and close
   // model share the original wheel contact coordinates.
   const variant=c.r.variants[i%c.r.variants.length],usedType=FLEET_VARIANTS[variant].type,usedSlot=0;
   if(trafficVariant(usedType,usedSlot)!==variant)continue;
   const pose=fitPose(poseAt(c.r,c.d),variant,sample,underRoad);if(!pose)continue;
   const box=hull(pose,variant);
   if([...active.values()].some(a=>overlap(box,a.box,7))||overlap(box,playerHull(p),5)||nearObstacles(pose.x,pose.z,5).some(q=>overlap(box,q,.25))||existingVehicles(pose,6).some(q=>overlap(box,q,.5)))continue;
   const obj=new T.Group(),proxy=visuals.proxy(usedType,usedSlot,colour,true);obj.add(proxy);root.add(obj);
   const a={...c,variant,pose,box,obj,proxy,colour,speed:0,removed:false,wheels:[],real:null,pending:false};active.set(a.id,a);
   present(a);
  }
 }
 function present(a){a.obj.position.set(a.pose.x,a.pose.y,a.pose.z);a.obj.rotation.set(a.pose.pitch||0,a.pose.yaw,a.pose.roll||0,'YXZ');}
 function upgrade(a,b,p,t){const d=distance(a.pose,p);if(d>b.detail+8&&a.real){clearVehicleDamage(a.obj);a.real.root.removeFromParent();a.real=null;a.wheels=[];a.proxy.visible=true;if(a.damage)renderVehicleDamage(a.obj,a.damage);}
  if(d>b.detail||a.pending||a.real||t<(a.retryAt??-Infinity))return;a.pending=true;visuals.closeModel(a.obj,a.variant,current==='low',a.colour).then(model=>{a.pending=false;if(!model)return;if(closed||a.removed){model.root.removeFromParent();return;}clearVehicleDamage(a.obj);a.real=model;a.wheels=model.wheels;a.proxy.visible=false;if(a.damage)renderVehicleDamage(a.obj,a.damage);}).catch(()=>{a.pending=false;a.retryAt=t+10;});
 }
 function update(p,t,{quality,heightAboveGround=0,force=false}={}){
  if(closed||!valid(p)||!Number.isFinite(t))return stats;if(quality)setTier(quality);const b=BUDGETS[current];
  if(insideCity(p.x,p.z)||heightAboveGround>b.height){for(const a of [...active.values()])remove(a);last=t;lastSelect=-Infinity;lastP=null;Object.assign(stats,{active:0,real:0,stopped:0,draws:0,tier:current});return stats;}
  const h=harvestTown?.destination,harvestNearby=!!h&&distance(p,h)<180,harvestLoaded=harvestNearby&&!!harvestTown.sample(h.x,h.z);
  const sylvanNearby=!!sylvanTown?.developmentNear(p.x,p.z,b.radius+30),sylvanLoaded=sylvanNearby&&!!sylvanTown?.stats.loaded;
  if(!surveyDone&&!harvestNearby&&!sylvanNearby){
   if(!survey){const all=[...(highway?.mapPaths||[]),...(capitalExpansion?.mapPaths||[]),...(cedar?.mapPaths||[])];if(all.some(path=>path.some((q,i)=>i%10===0&&distance(p,q)<b.radius+45)))survey=scanRegionalTraffic({highway,capitalExpansion,cedar,sample,focus:p});}
   const begin=performance.now();
   if(survey)do{const q=survey.next();if(q.done){surveyDone=true;survey=null;break}if(q.value){routes.push(q.value);stats.routes=routes.length;lastSelect=-Infinity;}}while(performance.now()-begin<3.5);
  }
  if(!harvestLoaded)for(const a of [...active.values()])if(a.r.id.startsWith('harvest-'))remove(a);
  if(!harvestDone&&harvestLoaded){
   harvestSurvey??=scanHarvestTraffic(harvestTown,sample,underRoad);
   const begin=performance.now();do{const q=harvestSurvey.next();if(q.done){harvestDone=true;harvestSurvey=null;break}if(q.value&&!routes.some(r=>r.id===q.value.id)){routes.push(q.value);stats.routes=routes.length;lastSelect=-Infinity;}}while(performance.now()-begin<3.5);
  }else if(!harvestLoaded&&!harvestDone){harvestSurvey=null;}
  if(!sylvanLoaded)for(const a of [...active.values()])if(a.r.id.startsWith('sylvan-'))remove(a);
  if(!sylvanDone&&sylvanLoaded){
   sylvanSurvey??=scanSylvanTraffic(sylvanTown,sylvanRoad,sample,underRoad);
   const begin=performance.now();do{const q=sylvanSurvey.next();if(q.done){sylvanDone=true;sylvanSurvey=null;break}if(q.value&&!routes.some(r=>r.id===q.value.id)){routes.push(q.value);stats.routes=routes.length;lastSelect=-Infinity;}}while(performance.now()-begin<3.5);
  }else if(!sylvanLoaded&&!sylvanDone){sylvanSurvey=null;}
  if(lastP&&distance(lastP,p)>100){for(const a of [...active.values()])remove(a);lastSelect=-Infinity;}
  const dt=Number.isFinite(last)?clamp(t-last,0,.10):0;last=t;lastP={x:p.x,z:p.z};
  if(force||t-lastSelect>.55||t<lastSelect){select(p,sylvanLoaded?{...b,count:Math.min(b.count,current==='high'?4:current==='medium'?3:2)}:b,t,sylvanLoaded);lastSelect=t;}
  // Stop before another car, visitor, resident or solid object. Advance
  // sequentially but compare both current pose and a forward reservation.
  const visitor=playerHull(p),ordered=[...active.values()].sort((a,b)=>a.id.localeCompare(b.id));
  for(const a of ordered){
   if(t<(a.waitUntil??-Infinity)){a.speed=0;continue;}
   const limit=a.r.closed?Infinity:a.r.length-2,desired=(a.r.id.includes('through')?7.3:5.2)*(1-.3*(a.damage?.total||0));
   if(!a.r.closed&&a.d>=limit-.02){a.speed=0;continue;}
   let speed=Math.min(desired,a.speed+dt*2),d=Math.min(limit,a.d+speed*dt);
   const next=fitPose(poseAt(a.r,d),a.variant,sample,underRoad),ahead=fitPose(poseAt(a.r,Math.min(limit,d+3.5)),a.variant,sample,underRoad);
   if(!next||insideCity(next.x,next.z)){a.speed=0;continue;}
   const box=hull(next,a.variant),reserve=ahead?hull(ahead,a.variant):box;
   const near=nearObstacles(next.x,next.z,9),external=existingVehicles(next,9),blocked=q=>{
    const departing=RIDE_SHAPES[p.rideMode]&&!p.walking&&((p.x-a.pose.x)*-Math.sin(a.pose.yaw)+(p.z-a.pose.z)*-Math.cos(a.pose.yaw))< -2&&Math.hypot(next.x-p.x,next.z-p.z)>Math.hypot(a.pose.x-p.x,a.pose.z-p.z)+.0001;
    const visitorBlocked=overlap(q,visitor,.45)&&(!departing||overlap(q,visitor));
    return visitorBlocked||near.some(o=>overlap(q,o,.3))||external.some(o=>overlap(q,o,.7))||ordered.some(o=>o!==a&&(overlap(q,o.box,.65)));};
   if(blocked(box)||blocked(reserve)){a.speed=0;continue;}
   a.pose=next;a.box=box;a.speed=speed;a.d=a.r.closed?d%a.r.length:d;present(a);
   for(const w of a.wheels)w.rotateX(-speed*dt/.28);
  }
  for(const a of active.values())upgrade(a,b,p,t);
  let draws=0;root.traverseVisible(o=>{if(o.isMesh)draws++});
  Object.assign(stats,{active:active.size,real:[...active.values()].filter(a=>a.real).length,stopped:[...active.values()].filter(a=>a.speed<.1).length,draws,tier:current});return stats;
 }
 return{root,get routes(){return routes||[];},stats,setTier,update,obstacles,trafficNear,impactTraffic,snapshot:()=>[...active.values()].map(a=>({id:a.id,route:a.r.id,variant:a.variant,d:a.d,speed:a.speed,damage:a.damage?{...a.damage}:null,pose:{...a.pose},box:{...a.box}})),dispose(){if(closed)return;closed=true;for(const a of [...active.values()])remove(a);root.removeFromParent();visuals.dispose();}};
}
