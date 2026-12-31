// Real, nearby rural residents using the existing licensed Rocketbox human kit.
// No national actor simulation. A resident is collidable and interactable only
// after the original GLB and skeletal animations have successfully mounted.
import * as T from 'three';
import {planCedarWalkRoutes,cedarWalkPoint,cedarResidentFloor,advanceCedarWalker} from './cedar-life-routes.js';
import {createHumanUpgrader} from './rocketbox-human.js';
import {animateResidentTravel} from './character-motion.js';
import {planHarvestWalkRoutes,harvestWalkAdapter} from './harvest-town-life.js';

const CELL=48,EDGE=840,HUMAN_RADIUS=.38;
const budgets=Object.freeze({low:{count:1,radius:45,height:13,hz:8},medium:{count:2,radius:60,height:18,hz:12},high:{count:3,radius:75,height:24,hz:18}});
export const REGIONAL_RESIDENT_BUDGETS=budgets;
const quality=q=>budgets[q]?q:'low';
const valid=p=>Number.isFinite(p?.x)&&Number.isFinite(p?.z);
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const hash=(i,j,s)=>{let n=(Math.imul(i,374761393)^Math.imul(j,668265263)^Math.imul(s,1274126177))|0;n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296;};
const roles={
  farmer:{roleKey:'farmer',name:'Farmer',role:'Farmer',variant:'chai'},
  elder:{roleKey:'elder',name:'Village elder',role:'Elder',variant:'post'},
  artisan:{roleKey:'desert-artisan',name:'Stone artisan',role:'Stone artisan',variant:'chai'},
  host:{roleKey:'desert-host',name:'Courtyard host',role:'Courtyard host',variant:'curator'},
  ranger:{roleKey:'forest-guard',name:'Forest ranger',role:'Forest guard',variant:'ranger'}
};
const homeModel=q=>q.model==='House_Dhaba'||q.model==='DesertHouse'||q.model==='HarvestCottage';
const hit=(x,z,b,r=HUMAN_RADIUS)=>x>=b.minX-r&&x<=b.maxX+r&&z>=b.minZ-r&&z<=b.maxZ+r;
export function residentFloor(x,z,{profile,nearObstacles=()=>[],hasTileAt=()=>false,fields=[]}){
 if(Math.max(Math.abs(x),Math.abs(z))<=EDGE+2||!hasTileAt(x,z)||profile.capitalDevelopmentNear?.(x,z,2)||profile.waterAt(x,z,1.1)||profile.continentalRoadNear?.(x,z,1.2)||profile.roadAt?.(x,z,{radius:1.2}))return null;
 const y=profile.heightAt(x,z);if(!Number.isFinite(y))return null;
 for(const [dx,dz] of [[-.4,0],[.4,0],[0,-.4],[0,.4]]){const yy=profile.heightAt(x+dx,z+dz);if(!Number.isFinite(yy)||Math.abs(y-yy)>.12)return null;}
 if(nearObstacles(x,z,2).some(b=>hit(x,z,b)&&(!Number.isFinite(b.minY)||!Number.isFinite(b.maxY)||b.minY<y+1.85&&b.maxY>y+.03))||fields.some(f=>hit(x,z,f.bounds||f,.6)))return null;
 return y;
}
function candidate(id,role,x,z,phase,context,player,range){
 const y=residentFloor(x,z,context);if(y===null||distance({x,z},player)>range||distance({x,z},player)<3.6)return null;
 return {id,...roles[role],x,y,z,home:{x,y,z},phase,yaw:phase,speed:0};
}
// Only activate hamlet NPCs once the matching building GLB is loaded and
// physically represented; forest rangers use actual loaded clear ground.
export function regionalResidentCandidates(player,tier,{profile,settlements=[],fields=[],settlementReady=()=>false,nearObstacles,hasTileAt}){
 const out=[];if(!valid(player))return out;
 const b=budgets[quality(tier)],context={profile,nearObstacles,hasTileAt,fields};
 for(const s of settlements){
  if(!settlementReady(s))continue;
  const i=Math.floor(s.x/CELL),j=Math.floor(s.z/CELL),home=s.items?.find(homeModel);if(!home?.bounds)continue;
  for(let n=0;n<2;n++){
   const role=s.biome==='desert'?(n?'host':'artisan'):(n?'elder':'farmer'),phase=hash(i,j,74+n)*Math.PI*2,rect=(s.biome==='desert'?(s.items[n+1]??home):home).bounds;
   for(let k=0;k<12;k++){
    const angle=phase+k*Math.PI/6,distX=(rect.maxX-rect.minX)/2+2,distZ=(rect.maxZ-rect.minZ)/2+2;
    const q=candidate('regional-resident:'+i+':'+j+':'+n,role,(rect.minX+rect.maxX)/2+Math.cos(angle)*distX,(rect.minZ+rect.maxZ)/2+Math.sin(angle)*distZ,phase,context,player,b.radius);
    if(q&&out.every(a=>distance(a,q)>2)){out.push(q);break;}
   }
  }
 }
 // Forest guard in a subset of fixed cells, no roads/field intrusion.
 const i0=Math.floor(player.x/CELL),j0=Math.floor(player.z/CELL),span=Math.ceil(b.radius/CELL);
 for(let i=i0-span;i<=i0+span;i++)for(let j=j0-span;j<=j0+span;j++){
  if(hash(i,j,111)>.38)continue;
  for(let k=0;k<5;k++){
   const x=(i+.19+.62*hash(i,j,200+k*2))*CELL,z=(j+.19+.62*hash(i,j,201+k*2))*CELL;
   const geo=profile.continentSample?.(x,z)??profile.continentGeography?.(x,z);
   if(!geo||geo.biome!=='forest')continue;
   const q=candidate('regional-resident:'+i+':'+j+':2','ranger',x,z,hash(i,j,222)*Math.PI*2,context,player,b.radius);
   if(q&&out.every(a=>distance(a,q)>2)){out.push(q);break;}
  }
 }
 return out.sort((a,b)=>distance(a,player)-distance(b,player)||a.id.localeCompare(b.id));
}
export function createRegionalResidents(scene,{profile,tier='low',nearObstacles=()=>[],hasTileAt=()=>false,features=()=>null,cedar=null,harvestTown=null,sandstoneDistricts=null,upgraderFactory=createHumanUpgrader}={}){
 if(!profile?.waterAt||!profile?.heightAt)throw TypeError('Regional profile required');
 const root=new T.Group();root.name='AIR local regional Rocketbox residents';scene.add(root);
 let current=quality(tier),lastSelect=-Infinity,lastPose=-Infinity,last=-Infinity,lastPlayer=null,closed=false,ox=0,oz=0;
 let cedarPaths=null,harvestPaths=null;const harvestAdapter=harvestWalkAdapter(harvestTown);
 const active=new Map(),stats={residents:0,loading:0,walkers:0,tier:current};
 // Only real human source; dummy handle is detached and cannot be drawn.
 const upgrader=upgraderFactory({lite:true,limit:5});
 const actual=a=>!!a.obj.userData.character.realMesh?.parent;
 const fields=()=>[...(features()?.layout?.fields||[]),...(features()?.layout?.basin?.fields||[])];
 function context(){return {profile,nearObstacles,hasTileAt,fields:fields()};}
 function cedarContext(zone){return {cedar:zone==='harvest'?harvestAdapter:cedar,nearObstacles,hasTileAt};}
 function floor(a){return a.cedarPath?cedarResidentFloor(a.walkZone==='harvest'?harvestAdapter:cedar,a.x,a.z,cedarContext(a.walkZone)):residentFloor(a.x,a.z,context());}
 function townCandidates(p){const surveys=[];if(cedar?.developmentNear?.(p.x,p.z,90)){cedarPaths??=planCedarWalkRoutes(cedar);surveys.push({zone:'cedar',routes:cedarPaths,adapter:cedar});}
  if(harvestTown?.frontagesReady&&harvestTown.developmentNear(p.x,p.z,90)){harvestPaths??=planHarvestWalkRoutes(harvestTown);if(harvestPaths.length)surveys.push({zone:'harvest',routes:harvestPaths,adapter:harvestAdapter});}else harvestPaths=null;
  const b=budgets[current],rows=[];
  for(const {zone,routes,adapter} of surveys)for(const path of routes){let best=null;for(let d=1;d<path.length;d+=3){const q=cedarWalkPoint(path,d),r=distance(q,p);if(r<3.6||r>b.radius||best&&r>=best.range)continue;const y=cedarResidentFloor(adapter,q.x,q.z,cedarContext(zone));if(y===null)continue;best={id:path.id,roleKey:path.roleKey,name:path.name,role:path.role,variant:path.variant,x:q.x,y,z:q.z,home:{x:q.x,y,z:q.z},phase:.5+d*.08,yaw:q.yaw,speed:0,cedarPath:path,walkZone:zone,walkAlong:d,walkDir:1,dwell:0,range:r};}if(best)rows.push(best);}
  return rows;
 }
 function clear(){upgrader.setActive([]);for(const a of active.values())a.obj.removeFromParent();active.clear();root.visible=false;Object.assign(stats,{residents:0,loading:0,walkers:0,tier:current});}
 function spawn(a){const obj=new T.Group(),mesh=new T.Group();mesh.visible=false;const ch={mesh,animate:()=>{},variant:a.variant,roleKey:a.roleKey,appearanceKey:a.id};obj.userData.character=ch;obj.name=a.role+' · game fiction';obj.position.set(a.x-ox,a.y,a.z-oz);obj.rotation.y=a.yaw;root.add(obj);return {...a,obj};}
 function choose(p,t){
  ox=Math.floor(p.x/CELL)*CELL;oz=Math.floor(p.z/CELL)*CELL;root.position.set(ox,0,oz);
  for(const a of active.values())a.obj.position.set(a.x-ox,a.y,a.z-oz);
  const f=features(),settlements=[...(f?.layout?.settlements||[]),...(f?.layout?.cottages||[]).map(c=>({id:c.bounds.id,biome:'farmland',x:c.x,z:c.z,items:[{...c,model:'HarvestCottage'}]}))],rows=regionalResidentCandidates(p,current,{...context(),settlements,settlementReady:s=>s.items.some(q=>homeModel(q)&&f.nearObstacles(q.x,q.z,16).some(b=>b.id===q.bounds.id))});
  rows.push(...townCandidates(p));
  // The field worker has a measured dry service strip and is only mounted
  // through the existing licensed animated human kit, never a block figure.
  const tractor=f?.layout?.basin?.tractor;
  if(tractor&&f.nearObstacles(tractor.x,tractor.z,8).some(q=>q.id==='harvest-basin-tractor')){
   for(const [dx,dz] of [[-4,3],[-5,-3],[5,3],[5,-3]]){const q=candidate('regional-resident:'+Math.floor(tractor.x/CELL)+':'+Math.floor(tractor.z/CELL)+':0','farmer',tractor.x+dx,tractor.z+dz,1.73,context(),p,budgets[current].radius);if(q){rows.push({...q,farmWorker:true});break;}}
  }
  // Stream only nearby actual licensed market/household residents. More
  // are admitted within the new neighborhood blocks, not country-wide.
  const district=sandstoneDistricts?.zoneAt(p),b=budgets[current],count=district?{low:2,medium:4,high:5}[current]:b.count;
  if(district){for(const [i,a] of sandstoneDistricts.residentAnchors().entries()){const id='regional-resident:'+Math.floor(a.x/CELL)+':'+Math.floor(a.z/CELL)+':'+(i%3),q=candidate(id,a.role,a.x,a.z,1.18+i*.56,context(),p,b.radius);if(q&&!rows.some(r=>r.id===q.id))rows.push({...q,desertNeighborhood:a.site});}}
  const validRows=new Map(rows.map(a=>[a.id,a]));
  // Keep existing nearby residents even when the player approaches their
  // anchor. Their current feet still must remain on loaded clear ground.
  const retained=[...active.values()].filter(a=>distance(a,p)<b.radius+5&&floor(a)!==null&& (a.cedarPath||a.roleKey==='forest-guard'||a.desertNeighborhood&&district||a.farmWorker&&f?.layout?.basin?.tractor||settlements.some(s=>s.items.some(q=>homeModel(q)&&'regional-resident:'+Math.floor(s.x/CELL)+':'+Math.floor(s.z/CELL)===a.id.split(':').slice(0,3).join(':')&&f.nearObstacles(q.x,q.z,16).some(b=>b.id===q.bounds.id)))));
  for(const a of retained)validRows.set(a.id,a);
  const picks=[...validRows.values()].sort((a,b)=>distance(a,p)-distance(b,p)||a.id.localeCompare(b.id)).slice(0,count),ids=new Set(picks.map(a=>a.id));
  for(const [id,a] of active)if(!ids.has(id)){active.delete(id);a.obj.removeFromParent();}
  for(const a of picks)if(!active.has(a.id))active.set(a.id,spawn(a));
  upgrader.setActive([...active.values()].map(a=>a.obj));lastSelect=t;
 }
 function move(a,p,t,dt){
  a.speed=0;if(!actual(a))return;
  const angle=t*.19+a.phase,target={x:a.home.x+Math.cos(angle)*3.2,z:a.home.z+Math.sin(angle)*3.2};
  // Stop when the visitor walks up to speak; face them naturally.
  if(distance(a,p)<3.2&&Math.abs(a.y-p.y)<2){a.yaw=Math.atan2(a.x-p.x,a.z-p.z);}
  else if(dt>0&&a.cedarPath){Object.assign(a,advanceCedarWalker(a,dt,p,{...cedarContext(a.walkZone),peers:[...active.values()]}));}
  else if(dt>0){
   const heading=Math.atan2(target.z-a.z,target.x-a.x),travel=Math.min(.85*dt,distance(a,target));
   for(const shift of [0,.45,-.45,.9,-.9]){
    if(travel<.01)break;
    const ang=heading+shift,x=a.x+Math.cos(ang)*travel,z=a.z+Math.sin(ang)*travel;
    if(distance({x,z},a.home)>4.8||distance({x,z},p)<1.35||[...active.values()].some(o=>o!==a&&distance(o,{x,z})<1.3))continue;
    const mid=residentFloor((x+a.x)/2,(z+a.z)/2,context()),y=residentFloor(x,z,context());
    if(mid===null||y===null||Math.abs(a.y-mid)>.15||Math.abs(mid-y)>.15)continue;
    Object.assign(a,{x,z,y,speed:travel/dt,yaw:Math.atan2(-Math.cos(ang),-Math.sin(ang))});break;
   }
  }
  a.obj.position.set(a.x-ox,a.y,a.z-oz);a.obj.rotation.y=a.yaw;
 }
 function setTier(t){t=quality(t);if(t!==current){current=t;lastSelect=-Infinity;}}
 function update(p,t,{quality:next,heightAboveGround,force=false}={}){
  if(closed||!valid(p)||!Number.isFinite(p.y)||!Number.isFinite(t))return stats;
  if(next)setTier(next);const b=budgets[current],y=profile.heightAt(p.x,p.z);
  if(Math.max(Math.abs(p.x),Math.abs(p.z))<=EDGE+2||(heightAboveGround??p.y-y)>b.height){
   if(active.size)clear();last=t;lastPlayer=null;lastSelect=-Infinity;return stats;
  }
  const moved=lastPlayer&&distance(p,lastPlayer)>CELL*2,t0=Number.isFinite(last)?Math.max(0,Math.min(.12,t-last)):0;
  if(moved){clear();lastSelect=-Infinity;}
  if(force||t-lastSelect>.65||t<lastSelect)choose(p,t);
  last=t;lastPlayer={x:p.x,z:p.z};root.visible=active.size>0;
  for(const a of active.values())move(a,p,t,moved?0:t0);
  if(t-lastPose>=1/b.hz||t<lastPose){for(const a of active.values())if(actual(a))animateResidentTravel(a.obj,t,a.speed,a.phase);lastPose=t;}
  const visible=[...active.values()].filter(actual);
  Object.assign(stats,{residents:visible.length,loading:active.size-visible.length,walkers:visible.filter(a=>a.speed>.05).length,tier:current});return stats;
 }
 function obstacles(p){return [...active.values()].filter(a=>actual(a)&&distance(a,p)<18).map(a=>({kind:'regional-resident',id:a.id,minX:a.x-HUMAN_RADIUS,maxX:a.x+HUMAN_RADIUS,minZ:a.z-HUMAN_RADIUS,maxZ:a.z+HUMAN_RADIUS,minY:a.y,maxY:a.y+1.85}));}
 function nearest(p){if(!valid(p))return null;let best=null;
  for(const a of active.values())if(actual(a)&&Math.abs(a.y-p.y)<1.5){
   const d=distance(a,p);if(d>4.4||best&&d>=best.distance)continue;
   // Check eye-level line for intervening building/tree geometry.
   if(Array.from({length:Math.ceil(d/.25)},(_,i)=>(i+1)/(Math.ceil(d/.25)+1)).some(f=>{const x=a.x*f+p.x*(1-f),z=a.z*f+p.z*(1-f),y=a.y*f+p.y*(1-f)+1.4;return nearObstacles(x,z,.2).some(b=>hit(x,z,b,.08)&&b.minY<y&&b.maxY>y)}))continue;
   best={...a,distance:d};
  }return best;
 }
 return {root,stats,update,setTier,obstacles,nearest,dispose(){if(closed)return;clear();closed=true;upgrader.dispose();root.removeFromParent();}};
}
