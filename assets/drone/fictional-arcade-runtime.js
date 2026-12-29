// Optional original fictional token-and-tag scene adapter. The normal city does
// not instantiate meshes or run this simulation until a voluntary room opt-in.
import * as T from 'three';
import {createFictionalArcadePatrol} from './fictional-arcade-patrol.js';
import {makeFleetProxyGeometry} from './fleet-visuals.js';
import {fitVehicleGrounding} from './vehicle-grounding.js';
import {safeGroundSpawn,groundShape} from './manual-traffic.js';
import {createColliderQuery} from './spatial-colliders.js';
import {aabb,segmentHit} from './collision.js';
import {vehicleSpec,vehicleOverlap} from './planning/organic-lane-network.js';
const compact=vehicleSpec('compact');
const valid=p=>p&&[p.x,p.y,p.z].every(Number.isFinite);
const distance=(p,q)=>Math.hypot(p.x-q.x,p.y-q.y,p.z-q.z);
function boxToTraffic(b){const {minX,maxX,minY,maxY,minZ,maxZ}=b;
 return {id:b.id,pose:{x:(minX+maxX)/2,y:minY,z:(minZ+maxZ)/2,yaw:0,visible:true},shape:{w:maxX-minX,h:maxY-minY,l:maxZ-minZ},type:'pedestrian'};
}
function trafficBounds({pose:p,shape:f,id}){const c=Math.abs(Math.cos(p.yaw)),s=Math.abs(Math.sin(p.yaw));return {...aabb(p.x,p.y+f.h/2,p.z,c*f.w+s*f.l,f.h,s*f.w+c*f.l),kind:'fictional-arcade-patrol',id};}
export function createArcadeRuntime(model,{canRespawn,canOccupy,canTag}={}){
 const scene=model?.scene,life=model?.cityLife,network=model?.organicLaneNetwork,ordinary=model?.organicTraffic,surface=life?.roadSurface,colliders=model?.colliders;
 if(!scene?.add||!network||!surface?.sample||!surface.sampleKind||!ordinary?.signalSnapshot||!colliders||typeof canRespawn!=='function')return null;
 const query=createColliderQuery(),group=new T.Group(),meshes=[];group.name='AIR purely fictional arcade patrols';
 let material=null,geometry=null,markerGeometry=null,markerMaterial=null,closed=false,currentTraffic=[],snap;
 const sourceTraffic=()=>(life.vehicles||[]).filter(v=>valid(v.pose)&&v.pose.visible).map(v=>({id:v.slot?.id,pose:v.pose,shape:vehicleSpec(v.type),type:v.type}));
 const residentBodies=p=>[...(life.walkerObstacles?.(p)||[]),...(life.pedestrianObstacles?.(p)||[]).filter(b=>b.maxY-b.minY<.95)];
 function parked(p){const v=p?.parkedRide;return valid(v)?[{id:'owned-parked-ride',pose:{...v,y:v.y-.1,visible:true},shape:groundShape(v.rideMode),type:'parked'}]:[];}
 function allowTurn(turn,lane){
  const control=ordinary.signalSnapshot().find(c=>c.id===turn.junction);
  if(control&&(control.reserved||control.phase!=='green'||control.approaches[control.index]!==lane.roadId+':'+lane.direction))return false;
  if((snap?.patrols||[]).some(p=>network.allArcs.get(p.arc)?.kind==='turn'&&network.allArcs.get(p.arc).junction===turn.junction))return false;
  // Reserve no real junctions. Leave adequate room and yield to ordinary cars.
  const q=turn.path.points[Math.min(1,turn.path.points.length-1)];
  return currentTraffic.every(v=>!v.pose?.visible||Math.hypot(v.pose.x-q.x,v.pose.z-q.z)>2.5||Math.abs(v.pose.y-q.y)>.9);
 }
 function occupy(p,previous,shape){
  const wheel=fitVehicleGrounding(p,'compact',true,surface);
  if(!wheel.contact||previous&&distance(p,previous)>.48)return false;
  query.sync(colliders);
  const near=query.near(p.x,p.z,7);
  if(!safeGroundSpawn({...p,exact:true},'car',{surfaceAt:(x,z,y)=>surface.sampleKind(x,z,y,false),staticBoxes:near}))return false;
  // Residents and pets are checked at the proposed actor location, not only
  // around the player; the central simulation additionally checks other cars.
  const people=residentBodies(p);
  if(people.some(b=>{const t=boxToTraffic(b);return vehicleOverlap({...p,visible:true},t.pose,shape,t.shape)}))return false;
  if(canOccupy&&canOccupy(p,previous,shape)!==true)return false;
  return true;
 }
 function tag(p,target){
  if(Math.abs(p.y-target.y)>.7)return false;
  const a={x:p.x,y:p.y+1.1,z:p.z},b={x:target.x,y:target.y+.9,z:target.z};query.sync(colliders);
  if(query.movement(a,b,.2).some(box=>segmentHit(a,b,box,.08)!==null))return false;
  return !canTag||canTag(p,target)===true;
 }
 function checkpointValid(c){
  if(!valid(c)||canRespawn(c)!==true)return false;
  // Recheck actual live occupancy at the exact checkpoint; never move the
  // player to an unchecked fallback.
  if(sourceTraffic().some(v=>vehicleOverlap({...c,yaw:c.yaw??0,visible:true},v.pose,{w:.8,l:.8,h:1.8},v.shape)))return false;
  return !residentBodies(c).some(b=>{const t=boxToTraffic(b);return vehicleOverlap({...c,yaw:c.yaw??0,visible:true},t.pose,{w:.8,l:.8,h:1.8},t.shape)});
 }
 const controller=createFictionalArcadePatrol(network,{allowTurn,canOccupy:occupy,canTag:tag,canRespawn:checkpointValid});
 snap=controller.snapshot();
 function makeVisuals(){
  if(geometry)return;
  // Existing original Compact proxy geometry (not another downloaded model).
  geometry=makeFleetProxyGeometry('Compact','#4cc7bc','far');
  material=new T.MeshStandardMaterial({vertexColors:true,roughness:.77,metalness:.05});
  markerGeometry=new T.BoxGeometry(.78,.10,.22);markerMaterial=new T.MeshBasicMaterial({color:'#e9bd39'});
  for(let i=0;i<3;i++){
   const g=new T.Group(),car=new T.Mesh(geometry,material),marker=new T.Mesh(markerGeometry,markerMaterial);
   g.name='AIR arcade token patrol '+i;marker.position.set(0,1.42,0);g.add(car,marker);g.visible=false;group.add(g);meshes.push(g);
  }scene.add(group);
 }
 function show(){
  if(!meshes.length)return;
  for(let i=0;i<meshes.length;i++){
   const g=meshes[i],v=snap.patrols[i];g.visible=!!v;if(!v)continue;
   const p=v.pose,ground=fitVehicleGrounding(p,'compact',true,surface);
   if(!ground.contact){g.visible=false;continue;}
   g.position.set(p.x,ground.y,p.z);g.rotation.set(ground.pitch,p.yaw,ground.roll,'YXZ');
  }
 }
 function traffic(p){
  return snap.patrols.filter(v=>!p||Math.hypot(p.x-v.pose.x,p.z-v.pose.z)<32).map(v=>({...v,pose:{...v.pose},shape:{...v.shape}}));
 }
 function externalTraffic(){return traffic().map(v=>({...v.pose,id:v.id,type:v.type,footprint:v.shape}));}
 function walkObstacles(p){return traffic(p).map(trafficBounds);}
 function start(opts){
  if(closed||opts?.shop!=='music'||opts?.player?.rideMode!=='walk'||!valid(opts.safeCheckpoint)||distance(opts.player,opts.safeCheckpoint)>.8)return {ok:false,reason:'walk-from-fictional-music-room-required'};
  currentTraffic=[...sourceTraffic(),...parked(opts.player),...(opts.traffic||[])];const r=controller.start({...opts,traffic:currentTraffic});
  currentTraffic=[];snap=controller.snapshot();if(r.ok){makeVisuals();show();}return r;
 }
 function update(dt,{player,traffic:others=[],paused=false}={}){
  if(closed||snap.phase!=='active')return snap;
  if(!valid(player)||player.rideMode!=='walk'){return reset();}
  currentTraffic=[...sourceTraffic(),...parked(player),...others];
  snap=controller.update(dt,{player,paused,traffic:currentTraffic});currentTraffic=[];show();return snap;
 }
 function reset(){snap=controller.reset();show();currentTraffic=[];return snap;}
 function safeRespawn(){const c=snap.outcome==='tagged'&&snap.checkpoint;
  return c&&checkpointValid(c)?{...c}:null;
 }
 function dispose(){if(closed)return;reset();closed=true;group.removeFromParent();geometry?.dispose();material?.dispose();markerGeometry?.dispose();markerMaterial?.dispose();meshes.length=0;}
 return {start,update,snapshot:()=>snap,traffic,groundObstacles:traffic,externalTraffic,walkObstacles,safeRespawn,reset,dispose};
}
