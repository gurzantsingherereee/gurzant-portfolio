// Isolated full-access controller adapter; no game registration or live service.
// Native mesh floor layers plus conservative, geometry-derived physical guards.
import * as T from 'three';
import {advanceWalk,pedestrianClear} from './pedestrian.js';
const d=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),must=(v,m)=>{if(!v)throw Error(m)};
function hull(points){
 const p=points.sort((a,b)=>a.x-b.x||a.z-b.z),cross=(a,b,c)=>(b.x-a.x)*(c.z-a.z)-(b.z-a.z)*(c.x-a.x),lo=[],hi=[];
 for(const x of p){while(lo.length>=2&&cross(lo.at(-2),lo.at(-1),x)<=1e-8)lo.pop();lo.push(x)}
 for(const x of p.slice().reverse()){while(hi.length>=2&&cross(hi.at(-2),hi.at(-1),x)<=1e-8)hi.pop();hi.push(x)}
 return lo.slice(0,-1).concat(hi.slice(0,-1));
}
function obstacle(o,pts,pad=0){
 const outline=pts.flatMap(p=>pad?[{x:p.x-pad,z:p.z-pad},{x:p.x-pad,z:p.z+pad},{x:p.x+pad,z:p.z-pad},{x:p.x+pad,z:p.z+pad}]:[{x:p.x,z:p.z}]);
 return {kind:o.name,minX:Math.min(...outline.map(p=>p.x)),maxX:Math.max(...outline.map(p=>p.x)),minY:Math.min(...pts.map(p=>p.y)),maxY:Math.max(...pts.map(p=>p.y)),minZ:Math.min(...outline.map(p=>p.z)),maxZ:Math.max(...outline.map(p=>p.z)),corners:hull(outline)};
}
function colliders(o){
 if(o.geometry?.type==='BoxGeometry'){
  const pts=[];for(const x of [-.5,.5])for(const y of [-.5,.5])for(const z of [-.5,.5])pts.push(new T.Vector3(x,y,z).applyMatrix4(o.matrixWorld));
  return [obstacle(o,pts)];
 }
 // Native platform/ramp rail ribbons are six vertices per segment. Build
 // separate thin hulls, never an entire diagonal wall's broad bounding box.
 if(!/handrail|intermediate rail|safety rail/i.test(o.name))return [];
 const p=o.geometry?.attributes?.position;if(!p||p.count%6!==0)return [];
 const boxes=[];for(let i=0;i<p.count;i+=6){const pts=[];for(let j=0;j<6;j++)pts.push(new T.Vector3().fromBufferAttribute(p,i+j).applyMatrix4(o.matrixWorld));boxes.push(obstacle(o,pts,.025));}return boxes;
}
export function createInactiveLiftWalk(native,extension,roadAccess,{profile,roadSample,oldObstacles=()=>[],platforms=null,ramp=null,extraRoadAccess=[]}){
 const parts=[native.root,roadAccess.root,platforms?.root,ramp?.root,...extraRoadAccess.map(a=>a.root)].filter(Boolean),decks=[...native.bridges.map(b=>b.walkDeck),...native.towers.flatMap(t=>[t.landing,t.cabinFloor,...t.doors.map(d=>d.threshold)]),extension.walkDeck,roadAccess.deck,...(platforms?.platforms||[]).map(p=>p.deck),ramp?.deck,...extraRoadAccess.map(a=>a.deck)].filter(Boolean),ray=new T.Raycaster(),down=new T.Vector3(0,-1,0);
 const staticBoxes=[],dynamic=[];
 for(const root of parts){root.updateMatrixWorld(true);root.traverse(o=>{
  if(!o.isMesh||!/gate|interlock|shaft|column|jamb|infill|cabin side|cabin back|brace|upright|guard|handrail|header|roof portal|safety rail|intermediate rail/i.test(o.name))return;
  let moving=false;for(let p=o;p&&p!==root;p=p.parent)if(/moving enclosed lift cabin|gate|interlock/i.test(p.name))moving=true;
  if(moving)dynamic.push(o);else if(o.visible)staticBoxes.push(...colliders(o));
 })}
 // Limit native ray queries by static floor bounds, with moving cabin floors
 // refreshed per query. Native geometry is still authoritative.
 const floorBounds=new Map(decks.map(o=>[o,new T.Box3().setFromObject(o)]));
 function surface(x,z,{priorY=null,spawnFromY=null}={}){
  const options=[],hint=Number.isFinite(priorY)?priorY-.025:null,top=Number.isFinite(spawnFromY)?spawnFromY+.05:Number.isFinite(hint)?hint+.55:100;
  ray.set(new T.Vector3(x,top,z),down);
  for(const o of decks){const b=floorBounds.get(o);if(x<b.min.x-.01||x>b.max.x+.01||z<b.min.z-.01||z>b.max.z+.01)continue;const hit=ray.intersectObject(o,false)[0];if(hit)options.push({kind:'review transport deck',y:hit.point.y})}
  const r=roadSample(x,z);if(r&&r.y<=top)options.push(r);
  const ground=profile.heightAt(x,z);if(Number.isFinite(ground)&&!profile.waterAt(x,z,.25)&&ground<=top)options.push({kind:'ground',y:ground});
  const valid=Number.isFinite(hint)?options.filter(q=>Math.abs(q.y-hint)<=.5):options;
  valid.sort((a,b)=>Number.isFinite(hint)?Math.abs(a.y-hint)-Math.abs(b.y-hint)||b.y-a.y:b.y-a.y);
  // Prefer native walking strip on the same small elevation layer, not ground
  // underneath it, while never snapping through an elevated platform.
  const deck=valid.filter(o=>o.kind==='review transport deck'&&(!Number.isFinite(hint)||Math.abs(o.y-hint)<.25)).sort((a,b)=>b.y-a.y)[0];
  return deck||valid[0]||null;
 }
 function obstacles(s){const local=b=>s.x>b.minX-3&&s.x<b.maxX+3&&s.z>b.minZ-3&&s.z<b.maxZ+3;const dyn=dynamic.filter(o=>o.visible).flatMap(colliders);return[...staticBoxes.filter(local),...dyn.filter(local),...oldObstacles(s.x,s.z).filter(local)]}
 function walk(s,p,dt=.05){const yaw=Math.atan2(-(p.x-s.x),-(p.z-s.z));s.yaw=yaw;advanceWalk(s,{forward:1},dt,obstacles(s),surface);return s}
 function ride(s,target,dt=.05,t=extension.tower){
  must(native.towers.includes(t)&&d(s,t.site.anchor)<.9&&Math.abs(s.y-t.state.y-.025)<.06,'must board actual cabin');
  if(t.state.target!==target||t.state.open!==null)t.request(target);
  t.advance(dt);
  const y=native.floor(t.cabinFloor,s.x,s.z,t.state.y);
  must(y!==null&&Math.abs(y-t.state.y)<.01,'native lift floor missing');
  const next={...s,y:y+.025};must(pedestrianClear(next,obstacles(next)),'moving cabin blocked');Object.assign(s,next);return !t.state.travel;
 }
 return{surface,obstacles,walk,ride,live:false,staticCount:staticBoxes.length,dynamicCount:dynamic.length};
}
