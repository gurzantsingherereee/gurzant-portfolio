// Original physical lay-bys. Centerline distances and left-hand side convention are
// shared with traffic routing; no through lane modification and no invented stops.
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
const overlap=(a,b,m=0)=>a.minX<b.maxX+m&&a.maxX>b.minX-m&&a.minZ<b.maxZ+m&&a.maxZ>b.minZ-m;
const boundsOf=pts=>({minX:Math.min(...pts.map(p=>p.x)),maxX:Math.max(...pts.map(p=>p.x)),minZ:Math.min(...pts.map(p=>p.z)),maxZ:Math.max(...pts.map(p=>p.z))});
export function baySample(path,d){d=clamp(d,0,path.length);let i=1;while(i<path.cumulative.length-1&&path.cumulative[i]<d)i++;const a=path.points[i-1],b=path.points[i],l=path.cumulative[i]-path.cumulative[i-1]||1,t=(d-path.cumulative[i-1])/l,dx=b.x-a.x,dz=b.z-a.z,k=Math.hypot(dx,dz)||1;return{x:a.x+dx*t,z:a.z+dz*t,y:(a.y??.058)+((b.y??.058)-(a.y??.058))*t,dx:dx/k,dz:dz/k}}
const off=(p,n)=>({x:p.x+p.dz*n,y:p.y,z:p.z-p.dx*n});
const pathOf=points=>{let length=0;const cumulative=[0];for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i];length+=Math.hypot(b.x-a.x,b.z-a.z,b.y-a.y);cumulative.push(length)}return{points,cumulative,length}};
function pointSegDistance(p,a,b){const x=b.x-a.x,z=b.z-a.z,l=x*x+z*z||1,t=clamp(((p.x-a.x)*x+(p.z-a.z)*z)/l,0,1);return Math.hypot(p.x-a.x-x*t,p.z-a.z-z*t)}
function corridorSamples(r,widthAt){const a=[];for(let d=0;d<r.path.length;d+=.65)a.push({...baySample(r.path,d),half:widthAt(r,d)/2});a.push({...baySample(r.path,r.path.length),half:widthAt(r,r.path.length)/2});return a}
const defaultWalk=r=>r.sidewalk??({arterial:1.85,collector:1.5,local:1.12}[r.kind]||0);
export function graphRoadWidth(r,d){if(!r.widthSamples?.length)return r.width;const p=r.path;let i=1;while(i<p.cumulative.length-1&&p.cumulative[i]<d)i++;const t=clamp((d-p.cumulative[i-1])/((p.cumulative[i]-p.cumulative[i-1])||1),0,1),a=r.widthSamples[i-1]??r.width,b=r.widthSamples[i]??a;return a+(b-a)*t}
export function planOrganicBusBays(graph,{
 lots=[],fixed=[],rails=[],protectedArea=()=>false,widthAt=graphRoadWidth,sidewalkAt=defaultWalk,
 laneOffset=(r,d)=>1.575,sidewalkY=(r,d,p)=>p.y+.10,maxBays=5,bayWidth=3.35,taperLength=12.5,stopLength=13,
 minJunctionClearance=11,railClearance=4.45,shelter=true
}={}){
 const {roads,nodes={},bounds={minX:-232,maxX:232,minZ:-232,maxZ:232}}=graph;
 const len=taperLength*2+stopLength,halfLen=len/2;
 const occupied=[...fixed,...lots.map(l=>l.bounds||l)].filter(Boolean);
 const corridors=[...roads,...(graph.pedestrianLinks||[])].filter(r=>r.path?.length>0).map(r=>({id:r.id,kind:r.kind,samples:corridorSamples(r,(r,d)=>r.kind==='walk'?r.width:widthAt(r,d))}));
 const railPaths=rails.map(r=>Array.isArray(r)?r:(r.path?.points||r.points||[])).filter(p=>p.length>1);
 const rejected={},candidates=[];const fail=r=>{rejected[r]=(rejected[r]||0)+1;return null};
 function build(r,d,side){
  const start=d-halfLen,end=d+halfLen,baseSW=sidewalkAt(r,d),sw=Math.max(baseSW,3.6); if(start<minJunctionClearance||end>r.path.length-minJunctionClearance||baseSW<1.2)return fail('junction-or-sidewalk');
  // Curvature test before widening: a long parked vehicle needs near-straight platform.
  const a=baySample(r.path,start),b=baySample(r.path,end),mid=baySample(r.path,d);
  if(a.dx*b.dx+a.dz*b.dz<.91||Math.abs(a.y-b.y)>.65)return fail('curvature-or-grade');
  const pavementFactor=s=>Math.min(smooth(s/(taperLength*.60)),smooth((len-s)/(taperLength*.60)));
  // Wider swept-corner pocket at either platform end; normal curb returns at actual stop.
  const pavedWidth=s=>{const endDist=Math.min(s,len-s),pocket=smooth((endDist-6)/4)*(1-smooth((endDist-16.5)/2.5));return bayWidth*pavementFactor(s)+1.3*pocket};
  const sections=[];for(let s=0;s<=len+.001;s+=.5){const along=Math.min(end,start+s),p=baySample(r.path,along),f=pavementFactor(s),half=widthAt(r,along)/2;
   const near=off(p,side*half),outer=off(p,side*(half+pavedWidth(s))),walkOuter=off(p,side*(half+pavedWidth(s)+baseSW+(sw-baseSW)*f));const sy=sidewalkY(r,along,p);
   sections.push({along,near,outer,walkOuter,sidewalkInner:{...outer,y:sy},sidewalkOuter:{...walkOuter,y:sy}});
  }
  if(sections.at(-1).along<end-.001){const p=baySample(r.path,end),half=widthAt(r,end)/2,near=off(p,side*half),wo=off(p,side*(half+baseSW)),sy=sidewalkY(r,end,p);sections.push({along:end,near,outer:near,walkOuter:wo,sidewalkInner:{...near,y:sy},sidewalkOuter:{...wo,y:sy}})}
  const envelope=sections.flatMap(q=>[q.near,q.outer,q.walkOuter]);const box=boundsOf(envelope);
  if(box.minX<bounds.minX||box.maxX>bounds.maxX||box.minZ<bounds.minZ||box.maxZ>bounds.maxZ)return fail('bounds');
  // Check full paved+pedestrian area against every other route, rail, fixed object,
  // final plot box and protected zone. Edges sampled at 0.5m; whole conservative box
  // blocks parcels. Ignore own road because bay intentionally touches its edge.
  const boundarySamples=[];for(const q of sections)for(let t=0;t<=1.001;t+=.20)boundarySamples.push({x:q.near.x+(q.walkOuter.x-q.near.x)*t,z:q.near.z+(q.walkOuter.z-q.near.z)*t});
  if(boundarySamples.some(protectedArea))return fail('protected');
  if(occupied.some(o=>overlap(box,o,.35)))return fail('plot-or-fixed');
  if(Object.entries(nodes).some(([id,n])=>id!==r.a&&id!==r.b&&boundarySamples.some(p=>Math.hypot(p.x-n.x,p.z-n.z)<minJunctionClearance*.75)))return fail('other-junction');
  for(const c of corridors){if(c.id===r.id)continue;for(const q of c.samples){if(q.x<box.minX-q.half-1||q.x>box.maxX+q.half+1||q.z<box.minZ-q.half-1||q.z>box.maxZ+q.half+1)continue;if(boundarySamples.some(p=>Math.hypot(q.x-p.x,q.z-p.z)<q.half+.45))return fail('road-or-walk');}}
  for(const rp of railPaths){for(let i=1;i<rp.length;i++)if(boundarySamples.some(p=>pointSegDistance(p,rp[i-1],rp[i])<railClearance))return fail('rail')}
  // Bus path starts/ends at exact traffic-lane centre. Tapers are from lane centre
  // to the parallel layby lane centre, then back. Direction is reversed for side -1.
  const points=[];for(let s=0;s<=len+.001;s+=.5){const along=start+Math.min(s,len),p=baySample(r.path,along),f=Math.min(smooth(s/taperLength),smooth((len-s)/taperLength)),half=widthAt(r,along)/2;
   points.push(off(p,side*(laneOffset(r,along)*(1-f)+(half+bayWidth/2)*f)))}
  if(side===-1)points.reverse();
  const stop=off(mid,side*(widthAt(r,d)/2+bayWidth/2));
  const sy=sidewalkY(r,d,mid),shelterPos=off(mid,side*(widthAt(r,d)/2+bayWidth+sw-1.85/2-.12));
  const shelterRecord=shelter?{id:'bus-shelter-'+r.id+'-'+side,name:'BusShelter',x:shelterPos.x,y:sy,z:shelterPos.z,yaw:Math.atan2(-side*mid.dz,side*mid.dx),road:r.id,along:d,side,kind:'shelter',roadSurface:false}:null;
  const id='layby-'+r.id+'-'+side+'-'+Math.round(d);
  const zone=(graph.anchors||[]).slice().sort((a,b)=>Math.hypot(a.x-mid.x,a.z-mid.z)-Math.hypot(b.x-mid.x,b.z-mid.z))[0]?.id||null;
  const path=pathOf(points),stopIndex=Math.floor(points.length/2);
  // Full connected drivable envelope, including lane footprint before/after transition.
  const left=[],right=[];for(let s=start-5;s<=end+5+.001;s+=.5){const q=baySample(r.path,s),f=pavementFactor(s-start),h=widthAt(r,s)/2;
   left.push(off(q,h+(side===1?pavedWidth(s-start):0)));right.push(off(q,-h-(side===-1?pavedWidth(s-start):0)));}
  const pavedPolygon=[...left,...right.reverse()];
  const laybyPolygon=[...sections.map(q=>q.near),...sections.slice().reverse().map(q=>q.outer)];
  
  return{id,roadId:r.id,zone,along:d,side,length:len,width:bayWidth,paved:true,sidewalkWidth:sw,existingSidewalkWidth:baseSW,startAlong:start,endAlong:end,entryAlong:side===1?start:end,exitAlong:side===1?end:start,stopAlong:d,stopDistance:path.cumulative[stopIndex],stop,path,pavedPolygon,laybyPolygon,bounds:box,shelter:shelterRecord,sections};
 }
 const arterials=roads.filter(r=>r.kind==='arterial'&&!r.grade&&!r.authored&&r.path.length>=len+2*minJunctionClearance);
 for(const r of arterials)for(const side of [1,-1]){
  for(const f of [.5,.42,.58,.34,.66]){
   const b=build(r,r.path.length*f,side);if(b){candidates.push(b);break}
  }
 }
 // Prefer different zones; avoid having two lay-bys sharing opposite lanes at same approach.
 const selected=[],zones=new Set(),ids=new Set();for(const b of candidates.sort((a,b)=>a.roadId.localeCompare(b.roadId)||b.side-a.side)){
  if(selected.length>=maxBays)break;if(zones.has(b.zone)||ids.has(b.roadId)||selected.some(o=>overlap(o.bounds,b.bounds,1)))continue;
  selected.push(b);zones.add(b.zone);ids.add(b.roadId);
 }
 return{busBays:selected,reservations:selected.map(b=>({...b.bounds,id:b.id})),rejected,candidates:candidates.length,source:'Original graph-linked physical lay-bys, not fake through-lane stops'};
}
