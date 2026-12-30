// Nearby-only regional wildlife. The capital's existing population, deer and
// portfolio missions are deliberately not modified or duplicated. Reuse the
// original skinned deer and instanced birds, without creating a national NPC list.
import * as T from 'three';
import {createBirdBatch,createDeerAssets} from './wildlife-models.js';
const CELL=48,EDGE=840,TAU=Math.PI*2;
export const CONTINENTAL_LIFE_BUDGETS=Object.freeze({
 low:{deer:3,birds:6,radius:54,height:19,poseHz:8},medium:{deer:5,birds:10,radius:76,height:25,poseHz:12},high:{deer:8,birds:16,radius:100,height:32,poseHz:18}
});
const tierName=t=>CONTINENTAL_LIFE_BUDGETS[t]?t:'low';
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const hash=(i,j,s=1)=>{let n=(Math.imul(i,374761393)^Math.imul(j,668265263)^Math.imul(s,1274126177))|0;n=Math.imul(n^(n>>>13),1274126177);return ((n^(n>>>16))>>>0)/4294967296;};
const validPoint=p=>Number.isFinite(p?.x)&&Number.isFinite(p?.z);
const inCapital=(x,z)=>Math.max(Math.abs(x),Math.abs(z))<=EDGE;
const deerBiome=b=>b==='forest'||b==='grassland'||b==='mountain';
const birdBiome=b=>deerBiome(b)||b==='coast';
/** Deterministic fixed-cell survey with bounded work independent of country size. */
export function regionalLifeCandidates(p,radius,terrain,nearObstacles=()=>[]){
 const out=[];if(!validPoint(p)||!Number.isFinite(radius)||radius<=0)return out;
 const span=Math.min(4,Math.ceil(radius/CELL)+1),ci=Math.floor(p.x/CELL),cj=Math.floor(p.z/CELL);
 const ground=(x,z)=>terrain.heightAt(x,z);
 for(let j=cj-span;j<=cj+span;j++)for(let i=ci-span;i<=ci+span;i++)for(let k=0;k<5;k++){
  const kind=k<2?'deer':'bird',x=(i+.12+.76*hash(i,j,10+k*3))*CELL,z=(j+.12+.76*hash(i,j,11+k*3))*CELL;
  if(inCapital(x,z)||kind==='deer'&&terrain.capitalDevelopmentNear?.(x,z,3)||Math.hypot(x-p.x,z-p.z)>radius)continue;
  const s=terrain.continentSample?.(x,z)??terrain.continentGeography?.(x,z);if(!s||!(kind==='deer'?deerBiome(s.biome):birdBiome(s.biome))||terrain.waterAt(x,z,kind==='deer'?1.5:0))continue;
  const y=ground(x,z);if(!Number.isFinite(y))continue;
  if(kind==='deer'){
   if(terrain.continentalRoadNear?.(x,z,1.2)||terrain.roadAt?.(x,z,{radius:1.2}))continue;
   if(Math.max(Math.abs(ground(x+.75,z)-ground(x-.75,z)),Math.abs(ground(x,z+.75)-ground(x,z-.75)))>.45)continue;
   if(nearObstacles(x,z,2).some(b=>x>=b.minX-.8&&x<=b.maxX+.8&&z>=b.minZ-.8&&z<=b.maxZ+.8))continue;
  }
  const phase=hash(i,j,22+k*3)*TAU,scale=kind==='deer'?.85+hash(i,j,23+k*3)*.22:.8+hash(i,j,23+k*3)*.35;
  out.push({id:`regional-${kind}:${i}:${j}:${k}`,kind,x,y,z,home:{x,y,z},phase,scale,variant:k===0&&hash(i,j,91)>.45?'stag':'doe',yaw:phase,speed:0,mode:'wander'});
 }
 return out.sort((a,b)=>distance(a,p)-distance(b,p)||a.id.localeCompare(b.id));
}
export function createContinentalLife(scene,{terrain,terrainLayer=null,tier='low'}={}){
 if(!terrain?.heightAt||!terrain?.waterAt)throw new TypeError('Continental terrain profile required');
 const root=new T.Group();root.name='Regional wildlife · original AIR deer and birds';scene.add(root);
 const deer=new Map(),birds=new Map();let assets=null,batch=null,closed=false,quality=tierName(tier),last=-Infinity,lastSelect=-Infinity,lastKey='',ox=0,oz=0,lastPose=-Infinity;
 const stats={deer:0,birds:0,rigs:0,activeTotal:0,fleeing:0,tier:quality};
 const treeBoxes=(x,z,r)=>terrainLayer?.nearObstacles?.(x,z,r)||[];
 function releaseDeer(a){a.model?.dispose();}
 function release(){for(const d of deer.values())releaseDeer(d);deer.clear();birds.clear();assets?.dispose();assets=null;batch?.dispose();batch=null;root.visible=false;lastKey='';lastSelect=-Infinity;Object.assign(stats,{deer:0,birds:0,rigs:0,activeTotal:0,fleeing:0,tier:quality});}
 function setTier(next){next=tierName(next);if(next!==quality){quality=next;lastSelect=-Infinity;}}
 function groundAt(x,z){return terrain.heightAt(x,z);}
 function deerFloor(x,z,prior,player){
  if(inCapital(x,z)||terrain.capitalDevelopmentNear?.(x,z,2)||terrain.waterAt(x,z,1.2)||terrain.continentalRoadNear?.(x,z,1.2)||terrain.roadAt?.(x,z,{radius:1.2}))return null;const q=terrain.continentSample?.(x,z)??terrain.continentGeography?.(x,z);
  if(!q||!deerBiome(q.biome))return null;const y=groundAt(x,z);if(!Number.isFinite(y)||Math.abs(y-prior)>.24)return null;
  if(treeBoxes(x,z,1.6).some(b=>x>=b.minX-.68&&x<=b.maxX+.68&&z>=b.minZ-.68&&z<=b.maxZ+.68))return null;
  if(Math.hypot(x-player.x,z-player.z)<1.25&&Math.abs(y-player.y)<2)return null;return y;
 }
 function choose(rows,kind,n){return rows.filter(a=>a.kind===kind).slice(0,n);}
 function reselect(p,t,b){const rows=regionalLifeCandidates(p,b.radius,terrain,treeBoxes);const dRows=choose(rows,'deer',b.deer),bRows=choose(rows,'bird',b.birds),dKeys=new Set(dRows.map(a=>a.id)),bKeys=new Set(bRows.map(a=>a.id));
  for(const [k,a] of deer)if(!dKeys.has(k)){releaseDeer(a);deer.delete(k);}
  for(const [k] of birds)if(!bKeys.has(k))birds.delete(k);
  for(const a of dRows)if(!deer.has(a.id)){assets??=createDeerAssets();a.model=assets.mount(a.variant);a.model.root.scale.setScalar(a.scale);root.add(a.model.root);deer.set(a.id,a);}
  for(const a of bRows)if(!birds.has(a.id))birds.set(a.id,a);
  if(birds.size&&!batch)batch=createBirdBatch(root,CONTINENTAL_LIFE_BUDGETS.high.birds);
  lastSelect=t;
 }
 function updateDeer(a,p,t,dt){
  const d=distance(a,p),near=d<11&&Math.abs(p.y-a.y)<5;
  const angle=near?Math.atan2(a.z-p.z,a.x-p.x):Math.atan2(a.home.z+Math.sin(t*.20+a.phase)*9-a.z,a.home.x+Math.cos(t*.20+a.phase)*9-a.x);
  const speed=near?3.0:1.05,step=dt*speed;a.mode=near?'flee':'wander';a.speed=0;
  for(const shift of [0,.5,-.5,1,-1,1.7,-1.7]){const dir=angle+shift,x=a.x+Math.cos(dir)*step,z=a.z+Math.sin(dir)*step;
   if(Math.hypot(x-a.home.x,z-a.home.z)>18&&!(near&&d<3))continue;
   if(near&&Math.hypot(x-p.x,z-p.z)<d-.015)continue;
   if([...deer.values()].some(o=>o!==a&&Math.hypot(x-o.x,z-o.z)<1.7))continue;
   const mid=deerFloor((x+a.x)/2,(z+a.z)/2,a.y,p),end=mid!==null&&deerFloor(x,z,mid,p);
   if(mid===null||end===null||end===false)continue;a.x=x;a.z=z;a.y=end;a.yaw=Math.atan2(-Math.cos(dir),-Math.sin(dir));a.speed=speed;break;
  }
  const obj=a.model.root;obj.position.set(a.x-ox,a.y,a.z-oz);obj.rotation.y=a.yaw;
 }
 function birdRow(a,t){const ang=a.phase+t*.72,r=8+Math.sin(a.phase)*2,x=a.home.x+Math.cos(ang)*r,z=a.home.z+Math.sin(ang)*r;
  const floor=Math.max(groundAt(x,z),terrain.waterAt(x,z)?.level??-Infinity),y=floor+10+Math.sin(t*.51+a.phase)*1.5;
  if(!Number.isFinite(y))return null;
  return{x:x-ox,y,z:z-oz,yaw:Math.atan2(Math.sin(ang),-Math.cos(ang)),phase:a.phase,scale:a.scale,mode:'flight'};
 }
 function update(player,t,context={}){
  if(closed||!validPoint(player)||!Number.isFinite(player.y)||!Number.isFinite(t))return stats;
  if(context.quality)setTier(context.quality);const b=CONTINENTAL_LIFE_BUDGETS[quality];
  const height=context.heightAboveGround??Math.max(0,player.y-Math.max(groundAt(player.x,player.z),terrain.waterAt(player.x,player.z)?.level??-Infinity));
  if(inCapital(player.x,player.z)||height>b.height){if(assets||batch||deer.size||birds.size)release();last=t;return stats;}
  const k=`${Math.floor(player.x/CELL)}:${Math.floor(player.z/CELL)}:${quality}`,teleported=lastKey&&k!==lastKey&&(Math.abs(ox-player.x)>CELL*3||Math.abs(oz-player.z)>CELL*3),dt=Number.isFinite(last)&&!teleported&&t>=last?Math.min(.12,t-last):0;
  if(teleported)release();last=t;
  if(k!==lastKey||t-lastSelect>.55||t<lastSelect||context.force){ox=Math.floor(player.x/CELL)*CELL;oz=Math.floor(player.z/CELL)*CELL;root.position.set(ox,0,oz);reselect(player,t,b);lastKey=k;}
  root.visible=deer.size>0||birds.size>0;
  for(const a of deer.values())updateDeer(a,player,t,dt);
  if(t-lastPose>=1/b.poseHz||t<lastPose||!Number.isFinite(lastPose)){for(const a of deer.values())a.model.animate(t,a.speed,a.mode==='flee',a.phase);lastPose=t;}
  batch?.update([...birds.values()].map(a=>birdRow(a,t)).filter(Boolean),t);
  Object.assign(stats,{deer:deer.size,birds:birds.size,rigs:assets?.stats().rigs||0,activeTotal:deer.size+birds.size,fleeing:[...deer.values()].filter(a=>a.mode==='flee').length,tier:quality});return stats;
 }
 function obstacles(player){if(!validPoint(player))return[];return [...deer.values()].filter(a=>distance(a,player)<18).map(a=>({id:a.id,kind:'wildlife',minX:a.x-.56*a.scale,maxX:a.x+.56*a.scale,minZ:a.z-.72*a.scale,maxZ:a.z+.72*a.scale,minY:a.y,maxY:a.y+1.48*a.scale}));}
 return {root,stats,update,setTier,obstacles,dispose(){if(closed)return;release();closed=true;root.removeFromParent();}};
}
