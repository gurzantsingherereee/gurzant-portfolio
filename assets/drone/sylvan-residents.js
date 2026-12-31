// Local bounded human stream using the existing licensed Rocketbox assets.
// Unloaded or failed rigs are never drawn, collidable or interactable.
import * as T from 'three';
import {animateResidentTravel} from './character-motion.js';
import {planSylvanResidents,sylvanResidentPoint,advanceSylvanResident,sylvanCanTalk,SYLVAN_RESIDENT_BUDGETS as budgets,SYLVAN_RESIDENT_RADIUS as radius} from './sylvan-resident-routes.js';
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const quality=t=>budgets[t]?t:'low';
export function createSylvanResidents(parent,plan,upgraderFactory,site,{hasTileAt=()=>true}={}){
 const root=new T.Group();root.name='Sylvan Riverside licensed animated pedestrians';parent.add(root);
 const routes=planSylvanResidents(plan),upgrader=upgraderFactory({lite:true,limit:budgets.high.count}),active=new Map();
 const stats={visible:0,walkers:0,loading:0,routes:routes.length};let last=-Infinity,lastChoose=-Infinity,lastTier='',closed=false;
 const actual=a=>!!a.obj.userData.character.realMesh?.parent,represented=a=>actual(a)&&a.obj.visible;
 function clear(){upgrader.setActive([]);for(const a of active.values())a.obj.removeFromParent();active.clear();root.visible=false;Object.assign(stats,{visible:0,walkers:0,loading:0});lastChoose=-Infinity;}
 function select(p,t,tier){
  const b=budgets[tier],retained=[...active.values()].filter(a=>distance(a,p)<=b.radius+7&&hasTileAt(a.x,a.z)).sort((a,b)=>distance(a,p)-distance(b,p)||a.id.localeCompare(b.id)).slice(0,b.count),rows=retained.slice();
  for(const route of routes){
   if(retained.some(a=>a.id===route.id))continue;
   let best=null;
   for(let d=.2;d<=route.length;d+=2.1){const q=sylvanResidentPoint(route,d),r=distance(q,p);if(r<6||r>b.radius||!hasTileAt(q.x,q.z)||rows.some(a=>distance(a,q)<2.6)||best&&r>=best.r)continue;best={...q,d,r,route,id:route.id};}
   if(best)rows.push(best);
  }
  const picked=[...retained,...rows.slice(retained.length).sort((a,b)=>distance(a,p)-distance(b,p)||a.id.localeCompare(b.id)).slice(0,b.count-retained.length)],ids=new Set(picked.map(a=>a.id));
  for(const [id,a] of active)if(!ids.has(id)){active.delete(id);a.obj.removeFromParent();}
  for(const a of picked)if(!active.has(a.id)){
   const obj=new T.Group(),mesh=new T.Group();mesh.visible=false;
   obj.visible=false;obj.name=a.route.name+' · game fiction';obj.userData.character={mesh,animate:()=>{},variant:a.route.variant,floorClearance:0};
   obj.position.set(a.x-site.x,a.y,a.z-site.z);obj.rotation.y=a.yaw;root.add(obj);
   active.set(a.id,{...a,obj,name:a.route.name,role:a.route.role,roleKey:a.route.roleKey,dialogue:a.route.dialogue,dir:1,wait:0,walkingSpeed:0});
  }
  upgrader.setActive([...active.values()].map(a=>a.obj));lastChoose=t;
 }
 function update(p,t,tier='low'){
  if(closed||!Number.isFinite(t))return;
  tier=quality(tier);const b=budgets[tier],dt=Number.isFinite(last)?Math.min(.13,Math.max(0,t-last)):0;last=t;
  if(!Number.isFinite(p.y)||!plan.developmentNear(p.x,p.z,b.radius)||Math.abs(p.y-plan.profile.heightAt(p.x,p.z))>b.height){if(active.size)clear();return;}
  root.visible=true;
  if(lastTier!==tier||t-lastChoose>=1.15||t<lastChoose){lastTier=tier;select(p,t,tier);}
  // World orchestrator prepares and updates the same town per frame. Clamp
  // simulation to elapsed time once, with no catch-up teleport on resumes.
  for(const [id,a] of active){
   if(!hasTileAt(a.x,a.z)){active.delete(id);a.obj.removeFromParent();continue;}
   if(actual(a)&&!a.obj.visible&&!(Math.abs(a.y-p.y)<1.9&&distance(a,p)<1.4))a.obj.visible=true;
   if(represented(a)&&dt>0)Object.assign(a,advanceSylvanResident(a,dt,p,[...active.values()],hasTileAt));
   a.obj.position.set(a.x-site.x,a.y,a.z-site.z);a.obj.rotation.y=a.yaw;if(represented(a))animateResidentTravel(a.obj,t,a.walkingSpeed,a.d*.12);
  }
  upgrader.setActive([...active.values()].map(a=>a.obj));
  const visible=[...active.values()].filter(represented);Object.assign(stats,{visible:visible.length,walkers:visible.filter(a=>a.walkingSpeed>.05).length,loading:active.size-visible.length});
 }
 function obstacles(x,z,r=12){return [...active.values()].filter(a=>represented(a)&&hasTileAt(a.x,a.z)&&Math.hypot(a.x-x,a.z-z)<=r+radius).map(a=>({id:a.id,kind:'regional-resident',minX:a.x-radius,maxX:a.x+radius,minZ:a.z-radius,maxZ:a.z+radius,minY:a.y,maxY:a.y+1.86}));}
 function nearest(p){
  return [...active.values()].filter(a=>represented(a)&&hasTileAt(a.x,a.z)&&sylvanCanTalk(plan,a,p)).map(a=>({...a,distance:distance(a,p)})).sort((a,b)=>a.distance-b.distance)[0]||null;
 }
 return {root,stats,update,obstacles,nearest,dispose(){if(closed)return;closed=true;clear();upgrader.dispose();root.removeFromParent();}};
}
