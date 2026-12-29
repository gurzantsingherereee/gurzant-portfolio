import {Vector3} from 'three';
import {DISTRICTS,headingToward,wrapAngle} from './flight.js';
import {RINGS,rewards} from './games.js';

// AIR points are fictional in-game rewards, not portfolio/client metrics.
// Derive from already persisted completed accomplishments; reading a HUD,
// reloading, resetting flight, or reopening a result never awards twice.
export const GAME_POINTS=Object.freeze({race:100,delivery:50,poster:25,stamp:10,secret:10});
const unique=a=>[...new Set(Array.isArray(a)?a.filter(v=>typeof v==='string'&&v.length>0):[])];
const count=n=>Number.isSafeInteger(n)&&n>=0?n:0;
const hasRace=n=>Number.isFinite(n)&&n>0;
export function gameScore(progress={}){
 const stamps=unique(progress.stamps),posters=unique(progress.posters),secrets=unique(progress.secrets);
 const counts={race:hasRace(progress.bestRace)?1:0,delivery:count(progress.deliveries),poster:posters.length,stamp:stamps.length,secret:secrets.length};
 const breakdown=Object.fromEntries(Object.entries(counts).map(([id,n])=>[id,n*GAME_POINTS[id]]));
 return {points:Object.values(breakdown).reduce((a,b)=>a+b,0),breakdown,counts,rewards:rewards({stamps}),bestRace:hasRace(progress.bestRace)?progress.bestRace:null,bestDance:count(progress.bestDance)};
}

const point=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z);
function nav(state,target,dimension){
 if(!point(state)||!point(target))return {distance:null,bearing:null,relativeBearing:null,arrowDegrees:null};
 const dx=target.x-state.x,dz=target.z-state.z,dy=dimension===3&&Number.isFinite(target.y)&&Number.isFinite(state.y)?target.y-state.y:0;
 const distance=Math.hypot(dx,dy,dz);
 // If aligned on the horizontal plane, vertical movement is the relevant
 // cue. Avoid an arbitrary atan2(-0,-0) arrow.
 const horizontal=Math.hypot(dx,dz),bearing=horizontal>.001?headingToward(state,target):null;
 const relativeBearing=bearing!==null?wrapAngle(bearing-(Number.isFinite(state.yaw)?state.yaw:0)):null;
 return {distance,bearing,relativeBearing,arrowDegrees:relativeBearing===null?null:-relativeBearing*180/Math.PI,vertical:dy};
}
function snapshot(kind,id,label,detail,count,total,target,state,dimension=2,areaOnly=false){
 return {kind,id,label,detail,count,total,target,areaOnly,completed:count>=total,...nav(state,target,dimension)};
}

// Snapshot the true campaign mesh centres once after the city is built (or
// after authored display locations change), not every rendered frame. Do not
// infer a poster's exact coordinates from a district. A texture may still be
// streaming while walking to a display; framedPoster remains authoritative
// for whether a real, ready, unobstructed artwork can actually be collected.
export function objectiveTargetLocations(scene,posters=[]){
 const ids=new Set(posters.map(p=>p.id)),out=[],v=new Vector3();
 if(!scene?.traverse||!ids.size)return out;
 scene.traverse(o=>{
  const id=o.userData?.campaignPoster;
  if(!o.isMesh||!ids.has(id)||!o.material?.map||!o.getWorldPosition)return;
  o.getWorldPosition(v);if([v.x,v.y,v.z].every(Number.isFinite))out.push({id,x:v.x,y:v.y,z:v.z});
 });
 return out;
}

// Prefer measured public street viewing points from existing campaign mounts
// to avoid routing directly against a billboard/building face.
export function objectivePosterViewpoints(mounts=[],posters=[]){
 const ids=new Set(posters.map(p=>p.id));
 return mounts.filter(m=>ids.has(m.id)&&point(m.eye)&&Number.isFinite(m.eye.y)).map(m=>({id:m.id,x:m.eye.x,y:m.eye.y,z:m.eye.z,viewpoint:true}));
}

// Race and delivery use precisely the existing objective completion shapes:
// 3D ring proximity vs horizontal district delivery. For a poster, rank
// physical billboard locations first; district-only direction is honest if
// no surveyed display has been loaded. This helper never mutates game state.
export function getGameObjective({state,race=null,delivery=null,hunt=false,posters=[],progress={},posterLocations=[]}={}){
 if(race&&!race.done){
  const i=count(race.index),target=RINGS[i];
  if(target)return snapshot('race','ring-'+(i+1),'Ring race','Fly through ring '+(i+1)+' of '+RINGS.length,i,RINGS.length,{...target},state,3);
 }
 if(delivery&&!delivery.done&&point(delivery.target)){
  const d=delivery.target,item=delivery.item;
  return snapshot('delivery',d.id||'delivery','Delivery','Deliver '+(item?.name||'product')+' to '+(d.name||'destination'),0,1,{x:d.x,z:d.z},state);
 }
 if(!hunt)return null;
 const cards=[...new Map(posters.filter(p=>typeof p?.id==='string').map(p=>[p.id,p])).values()],seen=new Set(unique(progress.posters));
 const collected=cards.filter(p=>seen.has(p.id)).length,available=cards.filter(p=>!seen.has(p.id));
 if(!available.length)return snapshot('poster','complete','Poster hunt',cards.length?'All posters collected':'No posters available',collected,cards.length,null,state);
 let best=null;
 const find=(list,areaOnly)=>{
  for(const p of list){
   const card=available.find(a=>a.id===p.id);
   if(!card||!point(p))continue;
   const distance=nav(state,p,areaOnly?2:3).distance??Infinity;
   if(!best||distance<best.distance)best={card,p,distance,areaOnly};
  }
 };
 find(Array.isArray(posterLocations)?posterLocations:[],false);
 if(!best)find(available.flatMap(card=>DISTRICTS.filter(d=>d.id===card.zone).map(d=>({id:card.id,x:d.x,z:d.z,name:d.name}))),true);
 if(!best)return snapshot('poster','unlocated','Poster hunt','Find and photograph an undiscovered poster',collected,cards.length,null,state);
 const {card,p,areaOnly}=best;
 return snapshot('poster',card.id,'Poster hunt',areaOnly?'Search '+p.name+' for '+card.name:p.viewpoint?'Photo viewpoint: '+card.name:'Photograph '+card.name,collected,cards.length,{x:p.x,z:p.z,...(!areaOnly&&Number.isFinite(p.y)?{y:p.y}:{})},state,areaOnly?2:3,areaOnly);
}
