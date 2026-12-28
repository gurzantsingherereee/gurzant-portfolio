// AIR proposed city: pure directed traffic and geometric road corridors, Y-up metres.
// Vehicle models face local -Z. Forward left-hand lane normal is (dz,-dx).
const EPS=1e-6,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z),lerp=(a,b,t)=>a+(b-a)*t;
const pos=(a,b,t)=>({x:lerp(a.x,b.x,t),y:lerp(a.y,b.y,t),z:lerp(a.z,b.z,t)});
export const LANE_WIDTH=3.15,MEDIAN=.70;
const specs={compact:{w:1.95,l:3.5,h:1.55,speed:12},sedan:{w:2.05,l:4.65,h:1.65,speed:12},suv:{w:2.15,l:4.8,h:1.95,speed:11},bus:{w:2.40,l:7.50,h:2.85,speed:9},cycle:{w:.8,l:2,h:1.6,speed:4.7}};
export function vehicleSpec(type){return specs[type]||specs.sedan}
export function pathFrom(points){
 const pp=[];for(const p of points)if(pp.length===0||Math.hypot(p.x-pp.at(-1).x,p.y-pp.at(-1).y,p.z-pp.at(-1).z)>EPS)pp.push({...p,y:p.y??0});
 const c=[0];for(let i=1;i<pp.length;i++)c.push(c.at(-1)+Math.hypot(pp[i].x-pp[i-1].x,pp[i].y-pp[i-1].y,pp[i].z-pp[i-1].z));
 return{points:pp,cumulative:c,length:c.at(-1)};
}
function atIndex(p,s){let lo=1,hi=p.cumulative.length-1;while(lo<hi){let m=(lo+hi)>>>1;if(p.cumulative[m]<s)lo=m+1;else hi=m;}return lo}
function xyzAt(p,s){s=clamp(s,0,p.length);let i=atIndex(p,s),a=p.points[i-1],b=p.points[i],t=(s-p.cumulative[i-1])/Math.max(EPS,p.cumulative[i]-p.cumulative[i-1]);return pos(a,b,t);}
export function sampleLane(p,s){
 const v=xyzAt(p,s),a=xyzAt(p,s-.28),b=xyzAt(p,s+.28),l=dist(a,b)||1,dx=(b.x-a.x)/l,dz=(b.z-a.z)/l;return {...v,dx,dz,yaw:Math.atan2(-dx,-dz)};
}
function project(p,path){let best=null;
 for(let i=1;i<path.points.length;i++){const a=path.points[i-1],b=path.points[i],dx=b.x-a.x,dz=b.z-a.z,ll=dx*dx+dz*dz,t=ll?clamp(((p.x-a.x)*dx+(p.z-a.z)*dz)/ll,0,1):0,q=pos(a,b,t),distance=dist(q,p);
  if(!best||distance<best.distance)best={...q,distance,along:lerp(path.cumulative[i-1],path.cumulative[i],t)};}
 return best;
}
export function widthForRoad(r,d){if(!r.widthSamples?.length)return r.width??6;let i=atIndex(r.path,clamp(d,0,r.path.length));return lerp(r.widthSamples[i-1],r.widthSamples[i],clamp((d-r.path.cumulative[i-1])/Math.max(EPS,r.path.cumulative[i]-r.path.cumulative[i-1]),0,1))}
function segmentIntersect(a,b,c,d){const rx=b.x-a.x,rz=b.z-a.z,sx=d.x-c.x,sz=d.z-c.z,k=rx*sz-rz*sx;if(Math.abs(k)<EPS)return null;const qx=c.x-a.x,qz=c.z-a.z,u=(qx*sz-qz*sx)/k,v=(qx*rz-qz*rx)/k;if(u<-.00001||u>1.00001||v<-.00001||v>1.00001)return null;return{u:clamp(u,0,1),v:clamp(v,0,1)}}
const CELL=12,key=(x,z)=>x+','+z;
function eachCell(minx,minz,maxx,maxz,fn){for(let x=Math.floor(minx/CELL);x<=Math.floor(maxx/CELL);x++)for(let z=Math.floor(minz/CELL);z<=Math.floor(maxz/CELL);z++)fn(key(x,z))}
function spatialRoads(roads,widthAt){const cells=new Map(),segments=[];
 for(const r of roads){for(let i=1;i<r.path.points.length;i++){const a=r.path.points[i-1],b=r.path.points[i],s0=r.path.cumulative[i-1],s1=r.path.cumulative[i],w0=widthAt(r,s0),w1=widthAt(r,s1),half=Math.max(w0,w1)/2;const seg={r,a,b,s0,s1,w0,w1,id:segments.length};segments.push(seg);eachCell(Math.min(a.x,b.x)-half-.5,Math.min(a.z,b.z)-half-.5,Math.max(a.x,b.x)+half+.5,Math.max(a.z,b.z)+half+.5,k=>{if(!cells.has(k))cells.set(k,[]);cells.get(k).push(seg)})}}
 return {cells,segments,paved(p,margin=0,levelTolerance=.45,acceptHeight=()=>true){const list=cells.get(key(Math.floor(p.x/CELL),Math.floor(p.z/CELL)))||[];for(const s of list){const a=s.a,b=s.b,dx=b.x-a.x,dz=b.z-a.z,ll=dx*dx+dz*dz,t=ll?clamp(((p.x-a.x)*dx+(p.z-a.z)*dz)/ll,0,1):0,q=pos(a,b,t),w=lerp(s.w0,s.w1,t)/2;
   if(Math.abs(q.y-p.y)<=levelTolerance&&dist(p,q)<=w-margin+.025&&acceptHeight(q.y))return true;}return false}}
}
function buildNodes(roads,graph,spatial){const nodes=[],cuts=new Map(),byId=new Map(roads.map(r=>[r.id,r]));
 function nodeAt(p){let n=nodes.find(q=>dist(p,q)<.33&&Math.abs(p.y-q.y)<.22);if(!n){n={id:'j'+nodes.length,x:p.x,y:p.y,z:p.z,incoming:[],outgoing:[]};nodes.push(n);}return n;}
 function cut(r,d,node){const arr=cuts.get(r.id);let old=arr.find(c=>Math.abs(c.d-d)<.30);if(old){return old.node;}arr.push({d,node});return node}
 for(const r of roads){cuts.set(r.id,[]);cut(r,0,nodeAt(r.path.points[0]));cut(r,r.path.length,nodeAt(r.path.points.at(-1)))}
 function join(ra,da,pa,rb,db,pb){if(dist(pa,pb)>.5||Math.abs(pa.y-pb.y)>.20)return false;
  // Resolve exact or near endpoint cuts to the same node. The grade of each lane remains its source road grade.
  let ca=cuts.get(ra.id).find(c=>Math.abs(c.d-da)<.30),cb=cuts.get(rb.id).find(c=>Math.abs(c.d-db)<.30);
  let n=ca?.node||cb?.node||nodeAt({x:(pa.x+pb.x)/2,y:(pa.y+pb.y)/2,z:(pa.z+pb.z)/2});
  if(ca&&cb&&ca.node!==cb.node){const other=cb.node;for(const arr of cuts.values())for(const c of arr)if(c.node===other)c.node=n}
  cut(ra,da,n);cut(rb,db,n);return true;
 }
 let joins=0,separated=0;
 if(Array.isArray(graph.audit?.crossings)){
  for(const c of graph.audit.crossings){if(c.kind==='grade-separated'){separated++;continue}if(c.kind!=='join'&&c.kind!=='at-grade')continue;
   const a=byId.get(c.a),b=byId.get(c.b);if(!a||!b)continue;const pa=project(c,a.path),pb=project(c,b.path);if(pa&&pb&&pa.distance<.5&&pb.distance<.5&&join(a,pa.along,pa,b,pb.along,pb))joins++;}
 }else{
  // Geometry-only fallback: compare actual segments sharing a spatial bucket; unequal grades never connect.
  const tested=new Set();for(const bucket of spatial.cells.values())for(let i=0;i<bucket.length;i++)for(let j=i+1;j<bucket.length;j++){
   const a=bucket[i],b=bucket[j];if(a.r===b.r)continue;const k=Math.min(a.id,b.id)+':'+Math.max(a.id,b.id);if(tested.has(k))continue;tested.add(k);const h=segmentIntersect(a.a,a.b,b.a,b.b);if(!h)continue;const pa=pos(a.a,a.b,h.u),pb=pos(b.a,b.b,h.v);
   if(join(a.r,lerp(a.s0,a.s1,h.u),pa,b.r,lerp(b.s0,b.s1,h.v),pb))joins++;else separated++;
  }
  // T joins where exact geometry has a short snapped endpoint and no transverse intersection.
  for(const r of roads)for(const d of [0,r.path.length]){const p=xyzAt(r.path,d);for(const other of roads){if(other===r)continue;const q=project(p,other.path);if(q?.distance<.25)join(r,d,p,other,q.along,q)}}
 }
 const used=new Set();for(const arr of cuts.values())for(const c of arr)used.add(c.node.id);
 return{nodes:nodes.filter(n=>used.has(n.id)),cuts,joins,separated}
}
function roadSpeed(r){return r.speed??(r.kind==='expressway'?(r.ring?13:10):r.kind==='arterial'?9:r.kind==='collector'?6.5:4.6)}
function lanePoint(r,d,sgn,index,n,widthAt){const p=sampleLane(r.path,d),w=widthAt(r,d),available=w/2-(n>1?MEDIAN/2:.1),lw=Math.min(LANE_WIDTH,available/n),off=sgn*((n>1?MEDIAN/2:0)+(index+.5)*lw);return{x:p.x+p.dz*off,y:p.y,z:p.z-p.dx*off,laneWidth:lw,offset:off}}
function laneArc(r,d0,d1,sgn,index,n,widthAt,trim0,trim1){
 const lo=d0+trim0,hi=d1-trim1,points=[],meta=[],length=hi-lo,steps=Math.max(1,Math.ceil(length/.68));let minWidth=Infinity;
 for(let i=0;i<=steps;i++){let d=lerp(lo,hi,i/steps),p=lanePoint(r,d,sgn,index,n,widthAt);points.push({x:p.x,y:p.y,z:p.z});meta.push({along:d,...p});minWidth=Math.min(minWidth,p.laneWidth)}
 if(sgn<0){points.reverse();meta.reverse()}return{path:pathFrom(points),meta,minWidth,lo,hi};
}
function fit(a,b,handle){const da=a,db=b,dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz),m=Math.max(.18,Math.min(12,l*handle)),p0=a,p1={x:a.x+a.dx*m,y:lerp(a.y,b.y,.22),z:a.z+a.dz*m},p2={x:b.x-b.dx*m,y:lerp(a.y,b.y,.78),z:b.z-b.dz*m},p3=b,res=[],steps=Math.max(4,Math.ceil((l+m)/.45));
 for(let i=0;i<=steps;i++){let t=i/steps,u=1-t;const k=[u*u*u,3*u*u*t,3*u*t*t,t*t*t];let x=0,y=0,z=0;[p0,p1,p2,p3].forEach((p,j)=>{x+=p.x*k[j];y+=p.y*k[j];z+=p.z*k[j]});res.push({x,y,z});}return pathFrom(res);
}
function arcFit(p,paved,type,cornerCheck=false){
 const shape=vehicleSpec(type),margin=shape.w/2+.04;
 // Road envelope including properly overlapping paved junction arms. Validate full footprint on turns; lane edges use the lane profile.
 for(let s=0;s<=p.length+.01;s+=.42){const a=sampleLane(p,Math.min(s,p.length));if(!paved(a,cornerCheck?0:margin))return false;
  if(cornerCheck){for(let z of [-shape.l*.48,0,shape.l*.48])for(let x of [-shape.w*.49,shape.w*.49]){const b={x:a.x+a.dx*z+a.dz*x,y:a.y,z:a.z+a.dz*z-a.dx*x};if(!paved(b,-.04,.8))return false;}}
 }return true;
}
function typeSet(width){return Object.keys(specs).filter(k=>specs[k].w+.16<=width)}
function angleBetween(a,b){return Math.atan2(a.dz*b.dx-a.dx*b.dz,a.dx*b.dx+a.dz*b.dz)}
function turnTypes(a,b,p,paved){const types=a.types.filter(k=>b.types.includes(k));return types.filter(k=>arcFit(p,paved,k,true))}
// A horizontal turn uses a cubic, but its height must follow the incident road
// profiles. Interpolating only trimmed endpoint Y cuts through a hill crest.
// Restrict projections to the two connected source routes (never another deck).
function gradedTurnPath(raw,a,b,node){
 const points=raw.points.map((p,i)=>{if(i===0||i===raw.points.length-1)return p;
  const A=project(p,a.road.path),B=a.roadId===b.roadId?A:project(p,b.road.path);
  if(!A||!B)return p;
  if(A===B)return {...p,y:A.y};
  // Use distance-weighted same-grade overlap blending. Where profiles differ,
  // favor the actual closer carriageway, never jump to a nonincident grade.
  const weight=clamp(.5+(B.distance-A.distance)/Math.max(1.2,Math.min(a.width,b.width)),0,1);
  return {...p,y:lerp(B.y,A.y,weight)};
 });
 return pathFrom(points);
}
function buildTurn(a,b,node,paved){const p=sampleLane(a.path,a.path.length),q=sampleLane(b.path,0),angle=angleBetween(p,q),same=a.roadId===b.roadId,high=a.highway&&b.highway,merge=a.highway!==b.highway||a.lanesPerDirection!==b.lanesPerDirection;
 if(a.segment===b.segment||Math.abs(angle)>Math.PI*.90)return null;
 // Ring lane changes are allowed at graded ramp junctions, but never jump more than one lane. At intersections left turns use the outer lane; right turns use the inner lane.
 if(a.lanesPerDirection>1&&b.lanesPerDirection>1&&a.index!==b.index){if(!high||Math.abs(angle)>.45)return null;}
 if(a.lanesPerDirection>1&&b.lanesPerDirection===1&&a.index!==a.lanesPerDirection-1&&!same&&(node.outgoing.length>3||Math.abs(angle)>.48))return null;
 if(b.lanesPerDirection>1&&a.lanesPerDirection===1&&b.index!==b.lanesPerDirection-1&&!same&&(node.incoming.length>3||Math.abs(angle)>.48))return null;
 let best=null;
 for(const f of [.38,.60,.22,.82]){const path=gradedTurnPath(fit(p,q,f),a,b,node);if(path.length<.12)continue;const types=turnTypes(a,b,path,paved);if(!types.length)continue;const candidate={id:'turn:'+a.id+'>'+b.id,kind:'turn',path,fromLane:a.id,toLane:b.id,junction:node.id,speed:Math.abs(angle)>.55?3.5:Math.min(6,a.speed,b.speed),types,angle,merge,highway:high};if(!best||types.length>best.types.length)best=candidate;if(types.length===a.types.filter(t=>b.types.includes(t)).length)break}
 return best;
}
function strongComponents(lanes,turns,type=null){const by=new Map(lanes.map(l=>[l.id,[]])),back=new Map(lanes.map(l=>[l.id,[]]));for(const t of turns){if(type&&!t.types.includes(type))continue;by.get(t.fromLane)?.push(t.toLane);back.get(t.toLane)?.push(t.fromLane)}
 const seen=new Set(),order=[];function dfs(x){if(seen.has(x))return;seen.add(x);for(const y of by.get(x)||[])dfs(y);order.push(x)}for(const l of lanes)dfs(l.id);seen.clear();const sizes=[],components=[];function rev(x,c){if(seen.has(x))return;seen.add(x);c.push(x);for(const y of back.get(x)||[])rev(y,c)}for(const x of order.reverse())if(!seen.has(x)){const c=[];rev(x,c);components.push(c)}return components.sort((a,b)=>b.length-a.length);
}
// Bump schema whenever lane/turn/vehicle/grade-validation algorithms change.
export const LANE_CACHE_SCHEMA=4;
function hashText(s){let a=2166136261,b=0x9e3779b9;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a^c,16777619);b=Math.imul(b^(c+i),2246822519);}return(a>>>0).toString(16).padStart(8,'0')+(b>>>0).toString(16).padStart(8,'0')}
export function organicLaneFingerprint(graph,{widthAt=widthForRoad,isPaved=null,busBays=[],cacheValidation=null}={}){
 // Exact ordered source records, explicit terrain configuration and empirical width/
 // wet validation probes. A caller without explicit predicate context cannot use a cache.
 const source=hashText(JSON.stringify([LANE_CACHE_SCHEMA,graph,busBays,cacheValidation]));
 const samples=[];for(const r of graph.roads){const path=r.path;if(!path?.points?.length)continue;for(let i=0;i<path.points.length;i++){
  const p=path.points[i],d=path.cumulative[i],w=widthAt(r,d);samples.push(w);
  if(isPaved){const a=path.points[Math.max(0,i-1)],b=path.points[Math.min(path.points.length-1,i+1)],dx=b.x-a.x,dz=b.z-a.z,L=Math.hypot(dx,dz)||1;
   for(const off of [0,w*.42,-w*.42]){const q={x:p.x+dz/L*off,y:p.y,z:p.z-dx/L*off};samples.push(isPaved(q,{margin:0,levelTolerance:.45})!==false?1:0);}
  }
 }}return source+hashText(JSON.stringify(samples))+(isPaved?'w':'d');
}
export function serializeOrganicLaneNetwork(net,fingerprint){
 const values=[];function packPath(path){const start=values.length;for(let i=0;i<path.points.length;i++){const q=path.points[i];values.push(q.x,q.y,q.z,path.cumulative[i]);}return[start,path.points.length,path.length];}
 function packMeta(meta,path){const start=values.length,shared=meta.length===path.points.length&&meta.every((m,i)=>m.x===path.points[i].x&&m.y===path.points[i].y&&m.z===path.points[i].z);for(const m of meta){if(shared)values.push(m.along,m.laneWidth,m.offset);else values.push(m.along,m.x,m.y,m.z,m.laneWidth,m.offset);}return[start,meta.length,shared?3:6]}
 const segments=net.segments.map(({a,b,...s})=>({...s,a:a.id,b:b.id})),lanes=net.lanes.map(({road,path,meta,...l})=>({...l,path:packPath(path),meta:packMeta(meta,path)})),turns=net.turns.map(({path,...t})=>({...t,path:packPath(path)})),bays=net.bays.map(({path,...b})=>({...b,path:packPath(path)}));
 const bytes=new Uint8Array(values.length*8),scratch=new Uint8Array(8),view=new DataView(scratch.buffer);for(let i=0;i<values.length;i++){view.setFloat64(0,values[i],true);for(let b=0;b<8;b++)bytes[b*values.length+i]=scratch[b];}
 // Avoid spread on multi-megabyte arrays in browser; generator also runs in Node.
 let binary='';for(let i=0;i<bytes.length;i+=8192)binary+=String.fromCharCode(...bytes.subarray(i,i+8192));const payload=btoa(binary);
 const records={schema:LANE_CACHE_SCHEMA,fingerprint,nodes:net.nodes,segments,lanes,turns,bays,audit:net.audit,payload};return{...records,checksum:hashText(JSON.stringify(records))};
}
function hydrateOrganicLaneNetwork(cache,roads,paved){
 const {checksum,...records}=cache;if(!cache.payload||hashText(JSON.stringify(records))!==checksum)throw Error('lane cache checksum');
 const binary=atob(cache.payload),bytes=new Uint8Array(binary.length);for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);
 const size=bytes.length/8;if(!Number.isInteger(size))throw Error('invalid lane cache bytes');const unshuffled=new Uint8Array(bytes.length);for(let b=0;b<8;b++)for(let i=0;i<size;i++)unshuffled[i*8+b]=bytes[b*size+i];const view=new DataView(unshuffled.buffer),read=i=>view.getFloat64(i*8,true);
 function unpackPath([start,n,length]){if(n<2||!Number.isFinite(length)||start<0||(start+n*4)*8>bytes.length)throw Error('invalid lane cache path');const points=[],cumulative=[];for(let i=0;i<n;i++){const j=start+i*4;points.push({x:read(j),y:read(j+1),z:read(j+2)});cumulative.push(read(j+3));}return{points,cumulative,length};}
 function unpackMeta([start,n,stride],path){if(n<2||start<0||![3,6].includes(stride)||(start+n*stride)*8>bytes.length||stride===3&&n!==path.points.length)throw Error('invalid lane cache meta');const out=[];for(let i=0;i<n;i++){const j=start+i*stride;out.push(stride===3?{along:read(j),...path.points[i],laneWidth:read(j+1),offset:read(j+2)}:{along:read(j),x:read(j+1),y:read(j+2),z:read(j+3),laneWidth:read(j+4),offset:read(j+5)});}return out;}
 const byRoad=new Map(roads.map(r=>[r.id,r])),nodes=cache.nodes.map(n=>({...n,incoming:[...n.incoming],outgoing:[...n.outgoing]})),byNode=new Map(nodes.map(n=>[n.id,n]));
 const segments=cache.segments.map(s=>({...s,a:byNode.get(s.a),b:byNode.get(s.b)})),lanes=cache.lanes.map(l=>{const path=unpackPath(l.path);return{...l,road:byRoad.get(l.roadId),path,meta:unpackMeta(l.meta,path),types:[...l.types],next:[...l.next],spawnTypes:[...l.spawnTypes]}}),turns=cache.turns.map(t=>({...t,path:unpackPath(t.path),types:[...t.types]})),bays=cache.bays.map(b=>({...b,path:unpackPath(b.path)}));
 if(nodes.length!==cache.audit.nodes||segments.length!==cache.audit.segments||lanes.length!==cache.audit.laneCount||turns.length!==cache.audit.turnCount||bays.length!==cache.audit.busBays||segments.some(s=>!s.a||!s.b)||lanes.some(l=>!l.road||!byNode.has(l.from)||!byNode.has(l.to)))throw Error('invalid lane cache topology');
 const laneMap=new Map(lanes.map(l=>[l.id,l])),turnMap=new Map(turns.map(t=>[t.id,t])),allArcs=new Map([...laneMap,...turnMap]);if(turns.some(t=>!laneMap.has(t.fromLane)||!laneMap.has(t.toLane)||!byNode.has(t.junction)))throw Error('invalid cached connectors');
 return attachClosestLane({roads,nodes,segments,lanes,turns,routes:lanes,laneMap,turnMap,allArcs,bays,paved,audit:JSON.parse(JSON.stringify(cache.audit)),cacheHit:true});
}
function attachClosestLane(network){
 const arcs=[...network.lanes,...network.turns].map(l=>{let minX=Infinity,maxX=-Infinity,minZ=Infinity,maxZ=-Infinity;for(const p of l.path.points){minX=Math.min(minX,p.x);maxX=Math.max(maxX,p.x);minZ=Math.min(minZ,p.z);maxZ=Math.max(maxZ,p.z);}return{l,minX,maxX,minZ,maxZ}});network.closestLane=(p,{levelAware=true,maxDistance=Infinity,priorY=p.y}={})=>{let best=null;for(const {l,minX,maxX,minZ,maxZ} of arcs){const lower=Math.hypot(Math.max(minX-p.x,0,p.x-maxX),Math.max(minZ-p.z,0,p.z-maxZ));if(lower>Math.min(maxDistance,best?.distance??Infinity))continue;const q=project(p,l.path);if(q.distance>maxDistance||levelAware&&Number.isFinite(priorY)&&Math.abs(q.y-priorY)>.65)continue;if(!best||q.distance<best.distance)best={...q,lane:l,yaw:sampleLane(l.path,q.along).yaw}}return best};return network;
}
export function buildOrganicLaneNetwork(graph,{widthAt=widthForRoad,isPaved=null,busBays=[],cache=null,cacheValidation=null}={}){
 if(!graph?.roads?.length)throw Error('Organic roads missing');
 const roads=graph.roads.map(r=>({...r,path:r.path?.cumulative?r.path:pathFrom(r.path?.points||r.points)})).filter(r=>r.path.length>.2);
 const spatial=spatialRoads(roads,widthAt),paved=(p,margin=0,levelTolerance=.45)=>spatial.paved(p,margin,levelTolerance,roadY=>{
  // Corner footprint queries on a graded turn use the physical matching road
  // surface Y for water clearance, not the lower/higher rigid centre pose Y.
  // Actual centre pose remains strictly checked; another deck is excluded by
  // the <=.8m geometric grade match before this callback is invoked.
  const at=margin<0&&levelTolerance>.45?{...p,y:roadY}:p;
  return !isPaved||isPaved(at,{margin,levelTolerance})!==false;
 });
 if(cache&&cacheValidation!==null&&cache.schema===LANE_CACHE_SCHEMA){try{if(cache.fingerprint===organicLaneFingerprint(graph,{widthAt,isPaved,busBays,cacheValidation}))return hydrateOrganicLaneNetwork(cache,roads,paved);}catch{/* Untrusted/stale/truncated cache never bypasses normal validation. */}}
 const {nodes,cuts,joins,separated}=buildNodes(roads,graph,spatial),segments=[],lanes=[],rejected=[];
 for(const r of roads){const cs=cuts.get(r.id).sort((a,b)=>a.d-b.d);for(let k=1;k<cs.length;k++){
  const a=cs[k-1],b=cs[k],len=b.d-a.d;if(len<.5||a.node.id===b.node.id)continue;
  const src={id:r.id+'@'+k,roadId:r.id,a:a.node,b:b.node,start:a.d,end:b.d,length:len};segments.push(src);
  const minW=Math.min(widthAt(r,a.d),widthAt(r,b.d),...Array.from({length:Math.max(2,Math.ceil(len/2))},(_,i)=>widthAt(r,lerp(a.d,b.d,i/Math.max(1,Math.ceil(len/2)-1)))));
  const n=r.kind==='expressway'&&minW>=13.65?2:1,w0=widthAt(r,a.d),w1=widthAt(r,b.d);
  const trim0=Math.min(len*.27,Math.min(8.2,Math.max(2.5,w0*.67))),trim1=Math.min(len*.27,Math.min(8.2,Math.max(2.5,w1*.67)));
  for(const sgn of [1,-1])for(let i=0;i<n;i++){const result=laneArc(r,a.d,b.d,sgn,i,n,widthAt,trim0,trim1);if(result.path.length<.12)continue;
   const types=typeSet(result.minWidth).filter(type=>arcFit(result.path,paved,type));if(!types.length){rejected.push({segment:src.id,index:i,direction:sgn,reason:'not entirely paved'});continue}
   const l={id:src.id+':'+sgn+':'+i,kind:'lane',segment:src.id,roadId:r.id,road:r,from:sgn===1?a.node.id:b.node.id,to:sgn===1?b.node.id:a.node.id,index:i,direction:sgn,lanesPerDirection:n,width:result.minWidth,path:result.path,speed:roadSpeed(r),types,meta:result.meta,highway:r.kind==='expressway',count:Math.max(1,Math.min(2,Math.floor(result.path.length/28))),next:[]};
   lanes.push(l);(sgn===1?a.node:b.node).outgoing.push(l.id);(sgn===1?b.node:a.node).incoming.push(l.id);
  }
 }}
 const laneMap=new Map(lanes.map(l=>[l.id,l])),turns=[];
 for(const n of nodes){for(const a of n.incoming)for(const b of n.outgoing){const t=buildTurn(laneMap.get(a),laneMap.get(b),n,paved);if(t){turns.push(t);laneMap.get(a).next.push(t.id)}}}
 const components=strongComponents(lanes,turns),main=new Set(components[0]||[]);for(const l of lanes)l.spawnable=main.has(l.id);
 const typesBySCC=Object.fromEntries(Object.keys(specs).map(k=>[k,new Set(strongComponents(lanes.filter(l=>l.types.includes(k)),turns.filter(t=>t.types.includes(k)),k)[0]||[])]));
 for(const l of lanes)l.spawnTypes=l.types.filter(k=>typesBySCC[k].has(l.id)&&l.spawnable);
 const turnMap=new Map(turns.map(t=>[t.id,t])),allArcs=new Map([...laneMap,...turnMap]);
 const bays=prepareBusBays(busBays,lanes,paved,widthAt);
 const network={roads,nodes,segments,lanes,turns,routes:lanes,laneMap,turnMap,allArcs,bays,paved,audit:{sourceRoads:roads.length,joined:joins,gradeSeparated:separated,nodes:nodes.length,segments:segments.length,laneCount:lanes.length,turnCount:turns.length,components:components.map(c=>c.length),spawnable:main.size,rejected,deadLanes:lanes.filter(l=>!l.next.length).map(l=>l.id),busBays:bays.length,typeCoverage:Object.fromEntries(Object.entries(typesBySCC).map(([k,v])=>[k,v.size]))}};
 network.cacheHit=false;return attachClosestLane(network);
}
function polygonPaved(p,polygon,margin=0,levelTolerance=.45){
 if(!Array.isArray(polygon)||polygon.length<3)return false;let inside=false,near=Infinity;
 const ys=polygon.map(v=>v.y).filter(Number.isFinite);if(ys.length&&Math.min(...ys)-levelTolerance>p.y||ys.length&&Math.max(...ys)+levelTolerance<p.y)return false;
 for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){const a=polygon[i],b=polygon[j];if((a.z>p.z)!==(b.z>p.z)&&p.x<(b.x-a.x)*(p.z-a.z)/(b.z-a.z)+a.x)inside=!inside;
 const dx=b.x-a.x,dz=b.z-a.z,ll=dx*dx+dz*dz,t=ll?clamp(((p.x-a.x)*dx+(p.z-a.z)*dz)/ll,0,1):0;near=Math.min(near,Math.hypot(p.x-a.x-t*dx,p.z-a.z-t*dz));}
 return inside?near>=margin-.03:near<=Math.max(0,-margin+.03);
}
export function prepareBusBays(raw,lanes,paved,widthAt){
 const bays=[];for(const b of raw||[]){if(!b?.roadId||!Number.isFinite(b.along)||!Number.isFinite(b.side)||b.paved!==true)continue;
  const l=lanes.find(l=>l.roadId===b.roadId&&l.direction===b.side&&l.index===l.lanesPerDirection-1&&l.types.includes('bus')&&b.along>Math.min(l.meta[0].along,l.meta.at(-1).along)+5&&b.along<Math.max(l.meta[0].along,l.meta.at(-1).along)-5);
  if(!l||(!b.path?.points&&!Array.isArray(b.points)))continue;
  // Lay-by is optional and must be supplied as actual raised/paved geometry, not a stop marker in the through lane.
  const path=pathFrom(b.path?.points||b.points),at=project(path.points[0],l.path),bt=project(path.points.at(-1),l.path);
  if(!at||!bt||at.distance>.45||bt.distance>.45||bt.along<=at.along||path.length<10)continue;
  // The host's lay-by footprint can extend beyond ordinary road; it must explicitly authorize pavement points.
  const polygons=b.pavedPolygons||[b.pavedPolygon].filter(Boolean),check=b.isPaved||((p,m,t)=>paved(p,m,t)||polygons.some(poly=>polygonPaved(p,poly,m,t)));if(!arcFit(path,check,'bus',true))continue;
  const stopDistance=b.stop?project(b.stop,path).along:path.length*.5,stop=sampleLane(path,stopDistance),near=project(stop,l.path);if(near.distance<vehicleSpec('bus').w+.4)continue;
  bays.push({id:b.id||'bay-'+bays.length,lane:l.id,path,start:at.along,end:bt.along,stop:stopDistance,dwell:clamp(b.dwell??7,4,15)});
 }return bays;
}
export function vehicleOverlap(a,b,fa=vehicleSpec('sedan'),fb=vehicleSpec('sedan')){
 if(!a?.visible||!b?.visible)return false;if(a.y+fa.h<=b.y-.12||b.y+fb.h<=a.y-.12)return false;
 const frame=(p)=>[{x:Math.cos(p.yaw),z:-Math.sin(p.yaw)},{x:Math.sin(p.yaw),z:Math.cos(p.yaw)}],aa=frame(a),bb=frame(b),dx=b.x-a.x,dz=b.z-a.z,dot=(u,v)=>u.x*v.x+u.z*v.z;
 for(const axis of [...aa,...bb]){const r=(Math.abs(dot(axis,aa[0]))*fa.w+Math.abs(dot(axis,aa[1]))*fa.l+Math.abs(dot(axis,bb[0]))*fb.w+Math.abs(dot(axis,bb[1]))*fb.l)/2+.13;if(Math.abs(axis.x*dx+axis.z*dz)>=r)return false}return true;
}
function rng(seed){let s=seed>>>0;return()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}}
function pick(a,r){return a[Math.floor(r()*a.length)]}
function chooseTurn(v,network,random,excluded=new Set()){const l=network.laneMap.get(v.arc),avail=(l?.next||[]).map(id=>network.turnMap.get(id)).filter(t=>!excluded.has(t.id)&&t.types.includes(v.type)&&network.laneMap.get(t.toLane).spawnTypes.includes(v.type));
 if(!avail.length)return null;
 // A bus follows a directed legal itinerary toward an actual lay-by when available.
 if(v.type==='bus'&&network.bays.length){const targets=new Set(network.bays.map(b=>b.lane)),seen=new Set([l.id]),q=[];for(const t of avail){q.push([t.toLane,t]);seen.add(t.toLane)}for(let i=0;i<q.length;i++){const [lane,first]=q[i];if(targets.has(lane)&&lane!==v.lastBayLane)return first;for(const id of network.laneMap.get(lane).next){const t=network.turnMap.get(id);if(t.types.includes('bus')&&network.laneMap.get(t.toLane).spawnTypes.includes('bus')&&!seen.has(t.toLane)){seen.add(t.toLane);q.push([t.toLane,first])}}}}
 const weights=avail.map(t=>(Math.abs(t.angle)<.30?2.6:1)*(network.laneMap.get(t.toLane).roadId===v.previousRoad?.id?.slice(0,99)?0.2:1));let x=random()*weights.reduce((a,b)=>a+b,0);for(let i=0;i<avail.length;i++){x-=weights[i];if(x<=0)return avail[i]}return avail.at(-1);
}
// Opt-in controller for fully equipped actual at-grade junctions. Each displayed
// green corresponds to one real incoming road direction; yellow/all-red admit
// no new crossing. All incomplete/unmapped signal heads remain dark.
export function createJunctionSignals(network,reservations){
 const controls=new Map(),heads=new Map(),listeners=new Set(),manualRegions=[];const notify=()=>{for(const fn of listeners)fn()};
 const keyFor=l=>l.roadId+':'+l.direction;
 function configure(placements=[]){
  controls.clear();heads.clear();manualRegions.length=0;const candidates=new Map();
  for(const p of placements){if(p.kind!=='signal'||!p.junction||!p.road)continue;
   const incoming=network.lanes.filter(l=>{if(l.roadId!==p.road||l.direction!==p.side||(l.direction===1?l.road.b:l.road.a)!==p.junction)return false;
    // Dense graphs split an original road at intermediate true junctions.
    // A pole for the authored endpoint must govern only the last actual lane segment.
    const endpoint=l.direction===1?l.road.path.points.at(-1):l.road.path.points[0],node=network.nodes.find(n=>n.id===l.to);
    return !!node&&dist(node,endpoint)<.55&&Math.abs(node.y-endpoint.y)<.24;});
   if(!incoming.length)continue;
   const l=incoming[0],j=network.nodes.find(n=>n.id===l.to);
   if(!j||j.incoming.length<3||Math.abs(j.y-p.y)>.65)continue;
   if(!candidates.has(j.id))candidates.set(j.id,{j,heads:[]});
   candidates.get(j.id).heads.push({id:p.id,key:keyFor(l)});
  }
  for(const [id,c] of candidates){
   const approaches=[...new Set(c.j.incoming.map(i=>network.laneMap.get(i)).filter(l=>l.spawnable&&l.next.length).map(keyFor))].sort();
   const equipped=new Set(c.heads.map(h=>h.key));
   if(approaches.length<3||!approaches.every(a=>equipped.has(a)))continue;
   const offset=Number(id.replace(/^j/,''))||0,control={id,approaches,index:offset%approaches.length,phase:'green',elapsed:offset%4};
   controls.set(id,control);for(const h of c.heads)if(approaches.includes(h.key))heads.set(h.id,{control,key:h.key});
  }
  for(const c of controls.values()){
   const region={minX:Infinity,maxX:-Infinity,minZ:Infinity,maxZ:-Infinity,minY:Infinity,maxY:-Infinity};
   for(const turn of network.turns)if(turn.junction===c.id)for(const q of turn.path.points){region.minX=Math.min(region.minX,q.x-1.55);region.maxX=Math.max(region.maxX,q.x+1.55);region.minZ=Math.min(region.minZ,q.z-1.55);region.maxZ=Math.max(region.maxZ,q.z+1.55);region.minY=Math.min(region.minY,q.y-.7);region.maxY=Math.max(region.maxY,q.y+.7)}
   manualRegions.push(region);
  }
  notify();return{junctions:controls.size,heads:heads.size,unpowered:placements.filter(p=>p.kind==='signal').length-heads.size};
 }
 function update(dt){let changed=false;for(const c of controls.values()){
  const was=c.phase;c.elapsed+=dt;if(c.phase==='green'&&c.elapsed>=6){c.phase='yellow';c.elapsed=0;}
  else if(c.phase==='yellow'&&c.elapsed>=1.5){c.phase='red';c.elapsed=0;}
  else if(c.phase==='red'&&c.elapsed>=1.25&&!reservations.has(c.id)){c.index=(c.index+1)%c.approaches.length;c.phase='green';c.elapsed=0;}
  if(c.phase!==was)changed=true;
 }if(changed)notify()}
 function manualAllows(p,prev){
  const y=prev.y-.1;let inRegion=false;
  for(const b of manualRegions)if(p.x>=b.minX&&p.x<=b.maxX&&p.z>=b.minZ&&p.z<=b.maxZ&&y>=b.minY&&y<=b.maxY){inRegion=true;break}
  if(!inRegion)return true;
  const opts={levelAware:true,priorY:y,maxDistance:1.5},arc=network.closestLane(p,opts)?.lane;
  if(arc?.kind!=='turn')return true;const c=controls.get(arc.junction);if(!c)return true;
  const l=network.laneMap.get(arc.fromLane);if(c.phase==='green'&&c.approaches[c.index]===keyFor(l))return true;
  return network.closestLane(prev,opts)?.lane?.id===arc.id;
 }
 return{configure,update,manualAllows,subscribe(fn){listeners.add(fn);return()=>listeners.delete(fn)},allow(turn,lane){const c=controls.get(turn.junction);return!c||(c.phase==='green'&&c.approaches[c.index]===keyFor(lane));},
 signalState(p){const h=heads.get(typeof p==='string'?p:p?.id);if(!h)return null;return h.control.approaches[h.control.index]===h.key?h.control.phase:'red';},
 reset(){for(const c of controls.values()){c.index=0;c.phase='green';c.elapsed=0;}notify()},
 snapshot(){return[...controls.values()].map(c=>({...c,approaches:[...c.approaches],reserved:reservations.has(c.id)}));}
 };
}
// Fixed-size simulation pool. Continuous lane/turn motion, no on-screen route wrapping or random wrong-way spawns.
// The host owns model meshes; a slot always retains its id/type, so GPU mesh allocation stays bounded on Exit/re-entry.
export function createOrganicTraffic(network,{maxVehicles=36,lite=false,seed=531,spawnMin=38,spawnMax=145,despawnRadius=205,types=['sedan','compact','suv','bus','compact','sedan'],maxSpawnPerTick=3}={}){
 const count=Math.min(maxVehicles,lite?18:60),random=rng(seed),slots=Array.from({length:count},(_,i)=>({id:i,type:types[i%types.length],active:false,pose:{x:0,y:0,z:0,yaw:0,visible:false,velocity:0,distance:0},odometer:0,arc:null,dist:0,speed:0,age:0,wait:0,bay:null})),reservations=new Map(),signals=createJunctionSignals(network,reservations);let lastSpawn=0;
 function blocked(v,p,pedestrian,obstacles){const shape=vehicleSpec(v.type);if(pedestrian&&vehicleOverlap(p,{...pedestrian,yaw:pedestrian.yaw??0,visible:true},shape,{w:.9,l:.9,h:1.8}))return true;
   for(const s of slots)if(s!==v&&s.active&&vehicleOverlap(p,s.pose,shape,vehicleSpec(s.type)))return true;
   if(obstacles?.length)for(const o of obstacles)if(vehicleOverlap(p,{...o,visible:o.visible!==false,yaw:o.yaw??0},shape,o.footprint||vehicleSpec(o.type)))return true;return false;}
 function poseAt(v,arc,s,speed){const p=sampleLane(arc.path,s);return{...p,visible:true,velocity:speed,distance:v.odometer,alpha:clamp(v.age/.8,0,1),lane:arc.kind==='lane'?arc.id:arc.kind==='bay'?arc.lane:arc.toLane,arc:arc.id,type:v.type}}
 function release(v){for(const [j,owner] of reservations)if(owner===v.id)reservations.delete(j)}
 function reset(v){release(v);v.active=false;v.pose={...v.pose,visible:false,velocity:0,alpha:0};v.arc=null;v.dist=0;v.speed=0;v.wait=0;v.bay=null;v.pending=null;v.junctionDelay=0;v.lastBayLane=null;v.age=0;v.leftJunction=null;v.previousRoad=null;v.damage=null}
 function spawn(v,observer,pedestrian,obstacles){
  const selected=network.lanes.filter(l=>l.spawnTypes.includes(v.type)&&l.path.length>vehicleSpec(v.type).l*1.55);
  if(!selected.length)return false;
  for(let tries=0;tries<70;tries++){
   const l=pick(selected,random),half=vehicleSpec(v.type).l*.6,s=lerp(half,l.path.length-half,random()),p=sampleLane(l.path,s),range=dist(observer,p);if(range<spawnMin||range>spawnMax)continue;
   const pose={...p,visible:true,velocity:0,distance:v.odometer,alpha:0,lane:l.id,arc:l.id,type:v.type};
   if(blocked(v,pose,pedestrian,obstacles))continue;
   v.active=true;v.arc=l.id;v.dist=s;v.pose=pose;v.age=0;v.speed=0;v.wait=0;v.bay=null;return true;
  }return false;
 }
 function arcFor(v){return v.bay?.phase==='inside'?{...v.bay.bay,kind:'bay',speed:3,id:v.bay.bay.id}:network.allArcs.get(v.arc)}
 function step(v,dt,pedestrian,obstacles){let arc=arcFor(v);if(!arc){reset(v);return}v.age+=dt;
  if(v.wait>0){v.wait=Math.max(0,v.wait-dt);v.pose=poseAt(v,arc,v.dist,0);return;}
  let stopAt=arc.path.length;
  if(arc.kind==='lane'){
   if(v.type==='bus'&&!v.bay){const bay=network.bays.find(b=>b.lane===arc.id&&v.dist<b.start-.01&&v.lastBayLane!==arc.id);if(bay)v.bay={bay,phase:'approach'}}
   if(v.bay?.phase==='approach')stopAt=v.bay.bay.start;
  }else if(arc.kind==='bay'&&!v.bay.stopped)stopAt=v.bay.bay.stop;
  const shape=vehicleSpec(v.type),max=Math.min(shape.speed,arc.speed??3.5)*(1-.35*(v.damage?.total||0)),nextSpeed=Math.min(max,v.speed+2.6*dt),ds=nextSpeed*dt;
  const dest=Math.min(stopAt,v.dist+ds),travel=dest-v.dist,pose=poseAt(v,arc,dest,nextSpeed);
  if(blocked(v,pose,pedestrian,obstacles)){v.speed=0;v.pose={...v.pose,velocity:0};return;}
  v.dist=dest;v.odometer+=travel;v.speed=nextSpeed;v.pose={...pose,distance:v.odometer};
  // Release reservation once tail is on continuation lane (not when head merely crosses the stop line).
  if(v.leftJunction&&arc.kind==='lane'&&v.dist>shape.l*.62){reservations.delete(v.leftJunction);v.leftJunction=null}
  if(dest<stopAt-.005)return;
  if(arc.kind==='lane'&&v.bay?.phase==='approach'){
   const b=v.bay.bay,p=sampleLane(b.path,0);if(blocked(v,{...p,visible:true},pedestrian,obstacles)){v.speed=0;return;}v.bay.phase='inside';v.dist=0;v.speed=Math.min(v.speed,3);return;
  }
  if(arc.kind==='bay'){if(!v.bay.stopped){v.bay.stopped=true;v.wait=v.bay.bay.dwell;v.speed=0;return;}
   const b=v.bay.bay,continuation=network.laneMap.get(b.lane),pose=poseAt(v,continuation,b.end,0);if(blocked(v,pose,pedestrian,obstacles)){v.speed=0;return;}v.arc=b.lane;v.dist=b.end;v.lastBayLane=b.lane;v.bay=null;v.speed=0;v.pose=pose;return;}
  if(arc.kind==='lane'){
   let t=v.pending&&network.turnMap.get(v.pending);if(!t){t=chooseTurn(v,network,random);v.pending=t?.id}
   if(!t){v.speed=0;return}
   if(!signals.allow(t,arc)){v.speed=0;return;}
   const owner=reservations.get(t.junction);if(owner!==undefined&&owner!==v.id){v.speed=0;return;}
   const clearTurn=(turn)=>{const next=network.laneMap.get(turn.toLane);for(let d=0;d<=turn.path.length+.001;d+=Math.max(.5,shape.w*.72))if(blocked(v,poseAt(v,turn,Math.min(d,turn.path.length),0),pedestrian,obstacles))return false;for(let d=0;d<=Math.min(next.path.length,shape.l*1.15);d+=Math.max(.5,shape.w*.72))if(blocked(v,poseAt(v,next,d,0),pedestrian,obstacles))return false;return true};
   if(!clearTurn(t)){v.speed=0;v.junctionDelay=(v.junctionDelay||0)+dt;if(v.junctionDelay<2.4)return;const alt=chooseTurn(v,network,random,new Set([t.id]));if(!alt||!signals.allow(alt,arc)||!clearTurn(alt)){v.junctionDelay=0;return;}t=alt;}
   const p=poseAt(v,t,0,0);v.junctionDelay=0;
   if(v.leftJunction&&v.leftJunction!==t.junction){reservations.delete(v.leftJunction);v.leftJunction=null}
   reservations.set(t.junction,v.id);v.previousRoad={id:arc.roadId};v.arc=t.id;v.dist=0;v.speed=Math.min(3,v.speed);v.pending=null;v.pose=p;return;
  }
  if(arc.kind==='turn'){const next=network.laneMap.get(arc.toLane),p=poseAt(v,next,0,0);if(blocked(v,p,pedestrian,obstacles)){v.speed=0;return;}
   v.arc=next.id;v.dist=0;v.leftJunction=arc.junction;v.speed=Math.min(arc.speed,v.speed);v.pose=p;}
 }
 function update(observer,dt,time=0,pedestrian=null,obstacles=[]){
  dt=clamp(dt||0,0,.25);for(const v of slots)if(v.active&&dist(observer,v.pose)>despawnRadius)reset(v);
  lastSpawn+=dt;let budget=maxSpawnPerTick;if(lastSpawn>.15||time===0){lastSpawn=0;for(const v of slots){if(!v.active&&budget>0&&spawn(v,observer,pedestrian,obstacles))budget--;if(!budget)break;}}
  // Substeps prevent tunnelling while a user pans, changes graphics mode or frame rate slows.
  let n=Math.max(1,Math.ceil(dt/.045));for(let i=0;i<n;i++){signals.update(dt/n);for(const v of slots)if(v.active)step(v,dt/n,pedestrian,obstacles);}
  return slots;
 }
 return{network,vehicles:slots,poses:slots,update,configureSignals:signals.configure,signalState:signals.signalState,subscribeSignals:signals.subscribe,manualSignalAllows:signals.manualAllows,signalSnapshot:signals.snapshot,reset(){for(const v of slots)reset(v);signals.reset()},reservationCount:()=>reservations.size,maxVehicles:count};
}
