// Isolated controller adapter for the exact review geometry. No game registration.
// Uses native surface rays, actual visible cube geometry, and stock walk controller.
import * as T from 'three';
import {advanceWalk,pedestrianClear} from './pedestrian.js';
const d=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const must=(v,m)=>{if(!v)throw Error(m)};
function hull(points){
 const p=points.sort((a,b)=>a.x-b.x||a.z-b.z),cross=(a,b,c)=>(b.x-a.x)*(c.z-a.z)-(b.z-a.z)*(c.x-a.x),lo=[],hi=[];
 for(const x of p){while(lo.length>=2&&cross(lo.at(-2),lo.at(-1),x)<=1e-8)lo.pop();lo.push(x)}
 for(const x of p.slice().reverse()){while(hi.length>=2&&cross(hi.at(-2),hi.at(-1),x)<=1e-8)hi.pop();hi.push(x)}
 return lo.slice(0,-1).concat(hi.slice(0,-1));
}
function colliders(root){
 const boxes=[];root.updateMatrixWorld(true);
 root.traverse(o=>{
  if(!o.isMesh||!o.visible||o.geometry?.type!=='BoxGeometry'||!/gate|interlock|shaft|column|jamb|infill|cabin side|cabin back|brace|upright|guard|handrail|header|roof portal/i.test(o.name))return;
  // Conservative horizontal hull of actual oriented native box geometry.
  const pts=[];for(const x of [-.5,.5])for(const y of [-.5,.5])for(const z of [-.5,.5])pts.push(new T.Vector3(x,y,z).applyMatrix4(o.matrixWorld));
  boxes.push({kind:o.name,minX:Math.min(...pts.map(p=>p.x)),maxX:Math.max(...pts.map(p=>p.x)),minY:Math.min(...pts.map(p=>p.y)),maxY:Math.max(...pts.map(p=>p.y)),minZ:Math.min(...pts.map(p=>p.z)),maxZ:Math.max(...pts.map(p=>p.z)),corners:hull(pts.map(p=>({x:p.x,z:p.z})))});
 });return boxes;
}
export function createInactiveLiftWalk(native,extension,roadAccess,{profile,roadSample,oldObstacles=()=>[]}){
 const t=extension.tower,parts=[native.root,roadAccess.root],decks=[...native.bridges.map(b=>b.walkDeck),...native.towers.flatMap(t=>[t.landing,t.cabinFloor,...t.doors.map(d=>d.threshold)]),extension.walkDeck,roadAccess.deck],ray=new T.Raycaster(),down=new T.Vector3(0,-1,0);
 // Walk from the same physical floor height. Closed doors exclude access
 // through their exact dynamic obstacle hull; no elevated deck snap.
 function surface(x,z,{priorY=null,spawnFromY=null}={}){
  const options=[],hint=Number.isFinite(priorY)?priorY-.025:null,top=Number.isFinite(spawnFromY)?spawnFromY+.05:Number.isFinite(hint)?hint+.55:100;
  ray.set(new T.Vector3(x,top,z),down);
  for(const o of decks){const hit=ray.intersectObject(o,false)[0];if(hit)options.push({kind:'review transport deck',y:hit.point.y})}
  const r=roadSample(x,z);if(r&&r.y<=top)options.push(r);
  const ground=profile.heightAt(x,z);if(Number.isFinite(ground)&&!profile.waterAt(x,z,.25)&&ground<=top)options.push({kind:'ground',y:ground});
  const nearest=Number.isFinite(hint)?options.filter(q=>Math.abs(q.y-hint)<=.5).sort((a,b)=>Math.abs(a.y-hint)-Math.abs(b.y-hint))[0]:options.sort((a,b)=>b.y-a.y)[0];return nearest||null;
 }
 function obstacles(s){return[...parts.flatMap(colliders),...oldObstacles(s.x,s.z)].filter(b=>s.x>b.minX-3&&s.x<b.maxX+3&&s.z>b.minZ-3&&s.z<b.maxZ+3)}
 function walk(s,p,dt=.05){const yaw=Math.atan2(-(p.x-s.x),-(p.z-s.z));s.yaw=yaw;advanceWalk(s,{forward:1},dt,obstacles(s),surface);return s}
 function ride(s,target,dt=.05){
  must(d(s,t.site.anchor)<.9&&Math.abs(s.y-t.state.y-.025)<.06,'must board actual cabin');
  if(t.state.target!==target||t.state.open!==null)t.request(target);
  t.advance(dt);
  // Rider is supported by the actual cabin mesh, not an arbitrary height
  // teleport. Verify native floor and collision at every moving step.
  const y=native.floor(t.cabinFloor,s.x,s.z,t.state.y);
  must(y!==null&&Math.abs(y-t.state.y)<.01,'native lift floor missing');
  const next={...s,y:y+.025};must(pedestrianClear(next,obstacles(next)),'moving cabin blocked');Object.assign(s,next);return !t.state.travel;
 }
 return{surface,obstacles,walk,ride,live:false};
}
