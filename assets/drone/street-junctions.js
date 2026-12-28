// Road-width-aware decoration mask: all street paint, kerbs and sidewalks respect real same-level intersections.
import {roadRoutes,districtStreetRoutes,nearestPathPoint,samplePath,streetWidthAt,ROAD_WIDTH} from './traffic-paths.js';
const main=roadRoutes().map(r=>({source:r,id:r.a.id+'-'+r.b.id,path:r.path,width:ROAD_WIDTH,sidewalk:2.05,primary:true}));
const local=districtStreetRoutes().map(r=>({...r,source:r,primary:false}));
const all=[...main,...local];
const width=(r,d)=>r.primary?ROAD_WIDTH:streetWidthAt(r,d);
function identity(route){return all.find(r=>r.source===route||r.path===route.path)||route}
function allowed(r,d,offset,stripWidth,paint){
 const q=samplePath(r.path,d),p={x:q.x+q.dz*offset,z:q.z-q.dx*offset,y:q.y};
 for(const other of all){if(other.path===r.path)continue;
  const h=nearestPathPoint(p,other.path);if(Math.abs(h.y-p.y)>.19)continue;
  const f=samplePath(other.path,h.along),parallel=Math.abs(q.dx*f.dx+q.dz*f.dz)>.955;
  // Two coincident routes share pavement; keep main-road paint, remove duplicate secondary paint.
  if(paint&&parallel&&(r.primary||(!other.primary&&all.indexOf(r)<all.indexOf(other))))continue;
  const clearance=width(other,h.along)/2+stripWidth/2+(paint?.75:.20);
  if(h.distance<clearance)return false;
 }
 return true;
}
export function decorationSpans(route,from,to,offset,stripWidth,paint=false){
 const r=identity(route),span=[],count=Math.max(1,Math.ceil((to-from)/.72));let start=null;
 if(to-from<.08)return span;
 for(let i=0;i<count;i++){
  const a=from+(to-from)*i/count,b=from+(to-from)*(i+1)/count,ok=allowed(r,(a+b)/2,offset,stripWidth,paint);
  if(ok&&start===null)start=a;
  if(!ok&&start!==null){if(a-start>.18)span.push([start,a]);start=null}
 }
 if(start!==null&&to-start>.18)span.push([start,to]);return span;
}
export function isDecorationAllowed(route,d,offset,stripWidth,paint=false){return allowed(identity(route),d,offset,stripWidth,paint)}
// Unique paved junction circles fill end-cap wedges where two differently aligned roads meet at grade.
// Only same-elevation endpoints are eligible; raised bridge/ramp crossings never become ground junctions.
export function streetJunctions(){
 const junctions=[];
 for(const r of all)for(const [p,d] of [[r.path.points[0],0],[r.path.points.at(-1),r.path.length]]){
  if(p.y>.25||junctions.some(j=>Math.hypot(j.x-p.x,j.z-p.z)<1.5))continue;
  const tangent=samplePath(r.path,d);
  for(const o of all){if(o.path===r.path)continue;const h=nearestPathPoint(p,o.path);if(h.distance>.12||Math.abs(h.y-p.y)>.12)continue;const t=samplePath(o.path,h.along);
   if(Math.abs(tangent.dx*t.dx+tangent.dz*t.dz)>.94)continue;
   // Existing 16.8m district aprons already fill primary hubs; local junctions only.
   if(r.primary&&o.primary)continue;
   junctions.push({x:p.x,z:p.z,y:Math.max(p.y,h.y)+.049,radius:Math.min(width(r,d),width(o,h.along))/2+.06});break;
  }
 }
 return junctions;
}
