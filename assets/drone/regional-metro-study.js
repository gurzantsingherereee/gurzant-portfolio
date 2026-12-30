// Engineering study ONLY, deliberately not attached to the live scene or map.
// AIR's original dual-track closed metro has no turnouts/interlocking; a
// regional route cannot be operated safely by appending a visual rail strip.
// This solver quantifies the real conflict and reusable graded corridor survey.
import * as T from 'three';
import {METRO_LOOP,METRO_TRACKS,METRO_SURFACE,TRACK_OFFSET,metroSample} from './metro-network.js';
export const REGIONAL_RAIL_LIMITS=Object.freeze({maxGrade:.04,deckWidth:7.4,deckDepth:.78,carHeight:2.51,verticalMargin:.5,roadEnvelope:4.25,minRadius:30,supportSpan:28,step:1.5});
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
function segmentHit(a,b,c,d){
 const rx=b.x-a.x,rz=b.z-a.z,sx=d.x-c.x,sz=d.z-c.z,den=rx*sz-rz*sx;
 if(Math.abs(den)<1e-8)return null;
 const cx=c.x-a.x,cz=c.z-a.z,t=(cx*sz-cz*sx)/den,u=(cx*rz-cz*rx)/den;
 return t>=0&&t<=1&&u>=0&&u<=1?{t,u,x:a.x+rx*t,z:a.z+rz*t}:null;
}
function makeBranch(radius=35){
 // Exact existing north straight. Closest source sample is not guessed.
 const anchor=metroSample(METRO_LOOP,525.49);
 const center={x:anchor.x,z:anchor.z-radius},n=Math.ceil(Math.PI/2*radius/.25);
 const arc=Array.from({length:n+1},(_,i)=>{
  const angle=i/n*Math.PI/2,d=radius*angle;
  return{x:center.x+radius*Math.sin(angle),z:center.z+radius*Math.cos(angle),dx:Math.cos(angle),dz:-Math.sin(angle),d,y:METRO_SURFACE};
 });
 const lane=offset=>arc.map(p=>({...p,x:p.x+p.dz*offset,z:p.z-p.dx*offset}));
 return{anchor,arc,lanes:[lane(TRACK_OFFSET),lane(-TRACK_OFFSET)]};
}
function runAtAnchor(anchor){
 // Same eastbound tangent and same height as the source track: measure only
 // truly straight sections around the anchor, not a larger bounding box.
 const pts=METRO_LOOP.points,nearest=pts.reduce((a,p,i)=>distance(p,anchor)<distance(pts[a],anchor)?i:a,0);
 let lo=nearest,hi=nearest;
 while(lo>0&&Math.abs(pts[lo-1].z-anchor.z)<.012)lo--;
 while(hi<pts.length-1&&Math.abs(pts[hi+1].z-anchor.z)<.012)hi++;
 return{start:pts[lo],end:pts[hi],length:METRO_LOOP.cumulative[hi]-METRO_LOOP.cumulative[lo]};
}
export function surveyMetroTurnout({radius=35,maxGrade=REGIONAL_RAIL_LIMITS.maxGrade}={}){
 const branch=makeBranch(radius),run=runAtAnchor(branch.anchor),outer=METRO_TRACKS.find(t=>t.direction===1).path.points,inner=METRO_TRACKS.find(t=>t.direction===-1).path.points;
 const old=[outer,inner],conflicts=[];
 for(let k=0;k<branch.lanes.length;k++)for(let j=0;j<old.length;j++){
  if(k===j)continue; // The two new lanes share their own exact existing start.
  const lane=branch.lanes[k],path=old[j];
  for(let i=1;i<lane.length;i++)for(let m=1;m<path.length;m++){
   const a=lane[i-1],b=lane[i],c=path[m-1],d=path[m];
   const q=segmentHit(a,b,c,d);if(!q)continue;
   const along=a.d+(b.d-a.d)*q.t;
   if(along>.05)conflicts.push({branchLane:k,existingLane:j,segment:m-1,along,x:q.x,z:q.z});
  }
 }
 const needsVertical=REGIONAL_RAIL_LIMITS.carHeight+REGIONAL_RAIL_LIMITS.deckDepth+REGIONAL_RAIL_LIMITS.verticalMargin,minRampLength=needsVertical/maxGrade;
 for(const q of conflicts){q.maximumRise=Math.min(q.along,run.length)*maxGrade;q.clearanceDeficit=needsVertical-q.maximumRise;}
 const blocker=conflicts.length>0&&conflicts.some(q=>q.clearanceDeficit>0);
 return {branch,run,conflicts,needsVertical,minRampLength,
  existingLoopLength:METRO_LOOP.length,existingTrackLengths:METRO_TRACKS.map(t=>t.path.length),
  // Even if a larger radius misses this exact crossing, existing trains have
  // no switch/reservation API. This flag must stay false until interlocking.
  connectedForService:false,blocker:blocker?'Branch crosses the opposite live track before grade separation is possible':'Turnouts, deck reconstruction and interlocking still required'};
}
// Design-only centerline, using preserved original track heading at its
// proposed branch anchor, then a smooth regional alignment. It continues
// to reserved land south of North Quarter and East Gardens; exact street
// access and station boarding are intentionally not implied.
function corridorPoints(branch,step){
 const last=branch.arc.at(-1);
 const control=[
  last,{x:last.x,z:last.z-22},{x:20,z:-309},{x:5,z:-350},{x:8,z:-397},
  {x:10,z:-447},{x:2,z:-488},{x:-38,z:-528},{x:-76,z:-564},{x:-90,z:-615},
  {x:-72,z:-675},{x:-64,z:-755},{x:-52,z:-846},{x:-38,z:-922},{x:-10,z:-980},
  {x:44,z:-1021},{x:112,z:-1048},{x:202,z:-1050},{x:302,z:-1050},{x:415,z:-1050}
 ];
 const curve=new T.CatmullRomCurve3(control.map(p=>new T.Vector3(p.x,0,p.z)),false,'centripetal');
 curve.arcLengthDivisions=1600;const length=curve.getLength(),n=Math.ceil(length/step);
 const arc=branch.arc,points=[arc[0]];
 for(let i=step;i<arc.at(-1).d;i+=step){const j=Math.round(i/arc.at(-1).d*(arc.length-1));points.push(arc[j]);}
 points.push(last);
 for(let i=1;i<=n;i++){
  const t=i/n,p=curve.getPointAt(t),tangent=curve.getTangentAt(t),prev=points.at(-1);
  points.push({x:p.x,z:p.z,dx:tangent.x,dz:tangent.z,d:prev.d+distance(p,prev),y:METRO_SURFACE});
 }
 return points;
}
function indexBoxes(boxes,cell=20){
 const cells=new Map();
 for(const b of boxes||[]){
  if(![b.minX,b.maxX,b.minZ,b.maxZ,b.minY,b.maxY].every(Number.isFinite))continue;
  for(let x=Math.floor(b.minX/cell);x<=Math.floor(b.maxX/cell);x++)for(let z=Math.floor(b.minZ/cell);z<=Math.floor(b.maxZ/cell);z++){const k=x+','+z,rows=cells.get(k)||[];rows.push(b);cells.set(k,rows);}
 }
 return(x,z,r=0)=>{const result=new Set();
  for(let i=Math.floor((x-r)/cell);i<=Math.floor((x+r)/cell);i++)for(let j=Math.floor((z-r)/cell);j<=Math.floor((z+r)/cell);j++)
   for(const b of cells.get(i+','+j)||[])result.add(b);
  return [...result];};
}
function nearestSection(points,d){
 let i=points.findIndex(p=>p.d>=d);if(i<0)i=points.length-1;if(!i)return points[0];
 const a=points[i-1],b=points[i],f=clamp((d-a.d)/Math.max(.001,b.d-a.d),0,1);
 const dx=a.dx+(b.dx-a.dx)*f,dz=a.dz+(b.dz-a.dz)*f,l=Math.hypot(dx,dz);
 return{x:a.x+(b.x-a.x)*f,z:a.z+(b.z-a.z)*f,dx:dx/l,dz:dz/l,d,y:a.y+(b.y-a.y)*f};
}
/**
 * Survey real terrain/road/solid evidence. roadSample should return all actual
 * upward road/sidewalk triangle layers at x,z (not an illustrative map road).
 * Solves the minimum elevation envelope under a 4% design gradient, rather
 * than just following terrain and producing invisible walls/steep jumps.
 */
export function studyRegionalRail({terrain,roadSample,solidBounds=[],radius=35,limits=REGIONAL_RAIL_LIMITS}={}){
 if(!terrain?.heightAt||!terrain?.waterAt||typeof roadSample!=='function')throw TypeError('Physical terrain and road triangle sampler required');
 const turnout=surveyMetroTurnout({radius,maxGrade:limits.maxGrade}),points=corridorPoints(turnout.branch,limits.step),query=indexBoxes(solidBounds);
 let sampled=0,roadIntersections=0,waterIntersections=0,solidIntersections=0;
 for(const p of points){
  let required=-Infinity,roadTop=-Infinity,solidTop=-Infinity,waterTop=-Infinity,terrainTop=-Infinity;
  for(const off of [-3.7,-2.8,-1.7,0,1.7,2.8,3.7]){
   const x=p.x+p.dz*off,z=p.z-p.dx*off;sampled++;
   const h=terrain.heightAt(x,z),w=terrain.waterAt(x,z),rs=roadSample(x,z)||[];
   if(!Number.isFinite(h))throw Error('Nonfinite corridor ground');
   terrainTop=Math.max(terrainTop,h);if(w?.level!=null)waterTop=Math.max(waterTop,w.level);
   for(const road of rs)if(Number.isFinite(road.y))roadTop=Math.max(roadTop,road.y);
  }
  // Conservative complete deck slab footprint over a section, not seven
  // isolated rays that could miss a thin lamp or wall between them.
  const hx=Math.abs(p.dz)*limits.deckWidth/2+Math.abs(p.dx)*limits.step,
    hz=Math.abs(p.dx)*limits.deckWidth/2+Math.abs(p.dz)*limits.step;
  for(const b of query(p.x,p.z,Math.max(hx,hz)+1))if(b.minX<=p.x+hx&&b.maxX>=p.x-hx&&b.minZ<=p.z+hz&&b.maxZ>=p.z-hz)solidTop=Math.max(solidTop,b.maxY);

  required=Math.max(terrainTop+limits.deckDepth+.35,roadTop+limits.deckDepth+limits.roadEnvelope,waterTop+limits.deckDepth+4.25,solidTop+limits.deckDepth+.35);
  p.required=required;p.y=required;p.terrainTop=terrainTop;p.roadTop=roadTop;p.waterTop=waterTop;p.solidTop=solidTop;
  if(Number.isFinite(roadTop))roadIntersections++;if(Number.isFinite(waterTop))waterIntersections++;if(Number.isFinite(solidTop))solidIntersections++;
 }
 // Backward and forward lower-bound propagation is exact for a Lipschitz
 // envelope on a 1-D nondecreasing arclength grid.
 for(let i=points.length-2;i>=0;i--){const p=points[i],q=points[i+1];p.y=Math.max(p.y,q.y-(q.d-p.d)*limits.maxGrade);}
 for(let i=1;i<points.length;i++){const p=points[i-1],q=points[i];q.y=Math.max(q.y,p.y-(q.d-p.d)*limits.maxGrade);}
 let maxGrade=0,minRadius=Infinity,minRoadClear=Infinity,minSolidClear=Infinity,minTerrainClear=Infinity;
 for(let i=0;i<points.length;i++){
  const b=points[i];minTerrainClear=Math.min(minTerrainClear,b.y-limits.deckDepth-b.terrainTop);if(Number.isFinite(b.roadTop))minRoadClear=Math.min(minRoadClear,b.y-limits.deckDepth-b.roadTop);if(Number.isFinite(b.solidTop))minSolidClear=Math.min(minSolidClear,b.y-limits.deckDepth-b.solidTop);
  if(i){const a=points[i-1];maxGrade=Math.max(maxGrade,Math.abs(b.y-a.y)/(b.d-a.d));if(i<points.length-1){const c=points[i+1],cross=Math.abs((b.x-a.x)*(c.z-a.z)-(b.z-a.z)*(c.x-a.x));if(cross>1e-7)minRadius=Math.min(minRadius,distance(a,b)*distance(b,c)*distance(a,c)/(2*cross));}}
 }
 const total=points.at(-1).d,feet=[],gaps=[];
 function safeFoot(x,z){
  const h=terrain.heightAt(x,z);
  // Reserve the entire 1.8m foundation plus .3m solid setback.
  if(query(x,z,1.2).some(b=>b.minX<=x+1.2&&b.maxX>=x-1.2&&b.minZ<=z+1.2&&b.maxZ>=z-1.2))return null;
  for(const dx of [-.9,-.6,-.3,0,.3,.6,.9])for(const dz of [-.9,-.6,-.3,0,.3,.6,.9]){
   const xx=x+dx,zz=z+dz;
   if(terrain.waterAt(xx,zz,.35)||(roadSample(xx,zz)||[]).length)return null;
  }
  return{x,z,y:h-.25};
 }
 // Keep minimum clearances, search short offsets and reserve portal options
 // when a road crossing blocks a conventional central column.
 let last=null;
 for(let d=0;d<=total;d+=19){
  let found=null;
  for(const delta of [0,2,-2,4,-4,6,-6]){
   const p=nearestSection(points,clamp(d+delta,0,total));if(last&&p.d-last.d<10)continue;
   let f=safeFoot(p.x,p.z);
   if(f)found={d:p.d,x:p.x,z:p.z,deckY:p.y,kind:'column',feet:[f]};
   else for(const lateral of [4.8,6.2,8.2]){
    const a=safeFoot(p.x+p.dz*lateral,p.z-p.dx*lateral),b=safeFoot(p.x-p.dz*lateral,p.z+p.dx*lateral);
    if(a&&b){found={d:p.d,x:p.x,z:p.z,deckY:p.y,kind:'portal',feet:[a,b]};break;}
   }
   if(found)break;
  }
  if(found){if(last&&found.d-last.d>limits.supportSpan)gaps.push({from:last.d,to:found.d,length:found.d-last.d});feet.push(found);last=found;}
 }
 if(!feet.length||feet[0].d>limits.supportSpan)gaps.unshift({from:0,to:feet[0]?.d??total,length:feet[0]?.d??total});
 if(last&&total-last.d>limits.supportSpan)gaps.push({from:last.d,to:total,length:total-last.d});
 const stationSites=[{name:'North Quarter',x:112,z:-1048},{name:'East Gardens',x:302,z:-1050}].map(s=>{
  const p=points.reduce((a,b)=>distance(a,s)<distance(b,s)?a:b);return{...s,along:p.d,y:p.y,access:'requires surveyed pedestrian approach and boarding integration'};
 });
 return {serviceReady:false,turnout,points,stationSites,supports:feet,unsupportedSpans:gaps,metrics:{length:total,sampled,roadIntersections,waterIntersections,solidIntersections,maxGrade,minRadius,minRoadClear,minTerrainClear,minSolidClear,requiredStartY:points[0].y,startHeightDeficit:Math.max(0,points[0].y-METRO_SURFACE),supportCandidates:feet.length,unsupportedSpans:gaps.length}};
}
