/*
 * Phase 1: actual Rapier3D WASM narrow-phase for existing virtual controllers.
 * No global rigid-body simulation, no invented terrain or mass response here.
 * The game supplies a local, grade-filtered obstacle list and remains
 * authoritative for surface/traffic/landing rules, steering and game damage.
 * @dimforge/rapier3d-compat 0.19.3 (official Apache-2.0 JS/WASM bindings).
 */
let ready=null;
const V=(x=0,y=0,z=0)=>({x,y,z}),ZERO=Object.freeze(V()),finite=v=>!!v&&[v.x,v.y,v.z].every(Number.isFinite);
const mix=(a,b,t)=>V(a.x+(b.x-a.x)*t,a.y+(b.y-a.y)*t,a.z+(b.z-a.z)*t);
const sub=(a,b)=>V(a.x-b.x,a.y-b.y,a.z-b.z),add=(a,b)=>V(a.x+b.x,a.y+b.y,a.z+b.z),scale=(a,s)=>V(a.x*s,a.y*s,a.z*s);
const dot=(a,b)=>a.x*b.x+a.y*b.y+a.z*b.z,unit=a=>{const l=Math.hypot(a.x,a.y,a.z);return l>1e-8?scale(a,1/l):V()};
const rotateY=(p,yaw)=>V(p.x*Math.cos(yaw)+p.z*Math.sin(yaw),p.y,-p.x*Math.sin(yaw)+p.z*Math.cos(yaw));
const quat=yaw=>({x:0,y:Math.sin(yaw/2),z:0,w:Math.cos(yaw/2)});
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
const angle=a=>Number.isFinite(a)?a:0;
const validBox=b=>!!b&&[b.minX,b.maxX,b.minY,b.maxY,b.minZ,b.maxZ].every(Number.isFinite)&&b.maxX>b.minX&&b.maxY>b.minY&&b.maxZ>b.minZ;
const PEN_EPS=.0005,TOUCH_EPS=.00015;
function intersectBounds(a,b){return a.minX<=b.maxX&&a.maxX>=b.minX&&a.minY<=b.maxY&&a.maxY>=b.minY&&a.minZ<=b.maxZ&&a.maxZ>=b.minZ}
function movingBounds(a,b,r,h,skin=0){return{minX:Math.min(a.x,b.x)-r-skin,maxX:Math.max(a.x,b.x)+r+skin,minY:Math.min(a.y,b.y)-h-skin,maxY:Math.max(a.y,b.y)+h+skin,minZ:Math.min(a.z,b.z)-r-skin,maxZ:Math.max(a.z,b.z)+r+skin}}
function centerAt(p,shape){if(!finite(p))throw new TypeError('Rapier collision position must be finite');return V(p.x,p.y+shape.offsetY,p.z)}
function pointsOf(raw){if(!Array.isArray(raw.corners))return null;const pts=raw.corners.map(p=>({x:Array.isArray(p)?p[0]:p?.x,z:Array.isArray(p)?p[1]:p?.z}));if(pts.length<3||!pts.every(p=>Number.isFinite(p.x)&&Number.isFinite(p.z)))return null;
 const c={x:pts.reduce((a,p)=>a+p.x,0)/pts.length,z:pts.reduce((a,p)=>a+p.z,0)/pts.length};pts.sort((a,b)=>Math.atan2(a.z-c.z,a.x-c.x)-Math.atan2(b.z-c.z,b.x-c.x));
 const area=Math.abs(pts.reduce((sum,a,i)=>{const b=pts[(i+1)%pts.length];return sum+(a.x-c.x)*(b.z-c.z)-(b.x-c.x)*(a.z-c.z)},0))*.5;
 return area>1e-5?{pts,c}:null;
}
function exactRectangle(points){
 if(points.pts.length!==4)return null;const edges=points.pts.map((p,i)=>{const q=points.pts[(i+1)%4],x=q.x-p.x,z=q.z-p.z;return{x,z,len:Math.hypot(x,z)}});
 if(edges.some(e=>e.len<.001))return null;
 for(let i=0;i<4;i++){const a=edges[i],b=edges[(i+1)%4];if(Math.abs(a.x*b.x+a.z*b.z)/(a.len*b.len)>.008)return null}
 if(Math.abs(edges[0].len-edges[2].len)>.008||Math.abs(edges[1].len-edges[3].len)>.008)return null;
 // Local z is the first edge, local x its perpendicular. Orientation, not the
 // bounding rectangle of the rotated building, is collision-authoritative.
 return{width:(edges[1].len+edges[3].len)/2,depth:(edges[0].len+edges[2].len)/2,yaw:Math.atan2(edges[0].x,edges[0].z)};
}
async function rapier(){
 if(!ready)ready=import('@dimforge/rapier3d-compat').then(async m=>{const R=m.default||m;await R.init();return R}).catch(e=>{ready=null;throw e});
 return ready;
}
export async function createRapierCollisionAdapter(){
 const R=await rapier(),shapes=new Map();let staticCache=new WeakMap(),closed=false;
 const stats={queries:0,candidates:0,broadRejected:0,shapeCasts:0,contacts:0,invalidObstacles:0};
 const checkActive=()=>{if(closed)throw new Error('Rapier collision adapter disposed')};
 function primitive(spec){
  if(!spec)throw new TypeError('Rapier collision shape missing');
  const kind=spec.kind||'box',offsetY=spec.offsetY??0;
  let a,b,c,key;
  if(kind==='sphere'){a=spec.radius;key='sphere:'+a}
  else if(kind==='capsule'){a=spec.radius;b=spec.height??((spec.halfHeight??NaN)+a)*2;key='capsule:'+a+':'+b}
  else if(kind==='box'){a=spec.width??spec.w;b=spec.height??spec.h;c=spec.depth??spec.length??spec.l;key='box:'+a+':'+b+':'+c}
  else throw new TypeError('Unsupported Rapier collision shape: '+kind);
  if(!Number.isFinite(offsetY)||!Number.isFinite(a)||a<=0||kind!=='sphere'&&(!Number.isFinite(b)||b<=0)||kind==='box'&&(!Number.isFinite(c)||c<=0)||kind==='capsule'&&b<2*a)throw new TypeError('Invalid Rapier '+kind+' dimensions');
  let desc=shapes.get(key);
  if(!desc){if(kind==='sphere')desc={shape:new R.Ball(a),radius:a,halfY:a};
   else if(kind==='capsule')desc={shape:new R.Capsule(b/2-a,a),radius:a,halfY:b/2};
   else desc={shape:new R.Cuboid(a/2,b/2,c/2),radius:Math.hypot(a,c)/2,halfY:b/2};
   if(shapes.size>=128)shapes.delete(shapes.keys().next().value);shapes.set(key,desc);
  }
  return{...desc,kind,offsetY};
 }
 function staticShape(b){
  const signature=[b.minX,b.maxX,b.minY,b.maxY,b.minZ,b.maxZ,b.groundYaw,b.groundWidth,b.groundLength,...(Array.isArray(b.corners)?b.corners.flatMap(p=>Array.isArray(p)?[p[0],p[1]]:[p?.x,p?.z]):[])].join('/');
  const cached=staticCache.get(b);if(cached?.signature===signature)return cached.desc;
  const corners=pointsOf(b),h=b.maxY-b.minY,cx=(b.minX+b.maxX)/2,cy=(b.minY+b.maxY)/2,cz=(b.minZ+b.maxZ)/2;
  let desc,p=V(cx,cy,cz),yaw=0,halfX=(b.maxX-b.minX)/2,halfZ=(b.maxZ-b.minZ)/2;
  if(corners){
   p=V(corners.c.x,cy,corners.c.z);const rect=exactRectangle(corners);
   if(rect){desc=primitive({kind:'box',width:rect.width,height:h,depth:rect.depth});yaw=rect.yaw;halfX=Math.abs(Math.cos(yaw))*rect.width/2+Math.abs(Math.sin(yaw))*rect.depth/2;halfZ=Math.abs(Math.sin(yaw))*rect.width/2+Math.abs(Math.cos(yaw))*rect.depth/2}
   else{
    // Surveyed corners are convex horizontal footprints; extrude to their
    // measured vertical extent rather than substituting a wider AABB.
    const vertices=new Float32Array(corners.pts.flatMap(v=>[v.x-p.x,-h/2,v.z-p.z,v.x-p.x,h/2,v.z-p.z]));
    halfX=Math.max(...corners.pts.map(v=>Math.abs(v.x-p.x)));halfZ=Math.max(...corners.pts.map(v=>Math.abs(v.z-p.z)));
    desc={shape:new R.ConvexPolyhedron(vertices),kind:'convex',halfY:h/2,radius:Math.hypot(halfX,halfZ),offsetY:0};
   }
  }else if(Number.isFinite(b.groundYaw)&&Number.isFinite(b.groundWidth)&&b.groundWidth>0&&Number.isFinite(b.groundLength)&&b.groundLength>0){
   const w=b.groundWidth,d=b.groundLength;yaw=b.groundYaw;
   desc=primitive({kind:'box',width:w,height:h,depth:d});halfX=Math.abs(Math.cos(yaw))*w/2+Math.abs(Math.sin(yaw))*d/2;halfZ=Math.abs(Math.sin(yaw))*w/2+Math.abs(Math.cos(yaw))*d/2;
  }else desc=primitive({kind:'box',width:2*halfX,height:h,depth:2*halfZ});
  const out={...desc,p,yaw,rotation:quat(yaw),delta:ZERO,raw:b,bounds:{minX:Math.min(b.minX,p.x-halfX),maxX:Math.max(b.maxX,p.x+halfX),minY:b.minY,maxY:b.maxY,minZ:Math.min(b.minZ,p.z-halfZ),maxZ:Math.max(b.maxZ,p.z+halfZ)}};
  staticCache.set(b,{signature,desc:out});return out;
 }
 function dynamicShape(b){
  const p=b.position||b.pose,d=primitive(b.shape),center=centerAt(p,d),yaw=angle(b.yaw??p.yaw),delta=finite(b.delta)?b.delta:ZERO,end=add(center,delta);
  return{...d,p:center,yaw,rotation:quat(yaw),delta,raw:b,bounds:movingBounds(center,end,d.radius,d.halfY)};
 }
 function localObstacles(boxes,obstacles,bounds,filter){
  const out=[];
  for(const b of [...(boxes||[]),...(obstacles||[])]){
   if(!b||filter&&!filter(b))continue;
   // Reject a distant measured AABB before constructing/caching a primitive.
   // For oriented metadata use its actual generated extents below because a
   // conservative authored bounds record may differ slightly at a vertex.
   if(validBox(b)&&!b.corners&&!Number.isFinite(b.groundYaw)&&!intersectBounds(bounds,b)){stats.broadRejected++;continue}
   let d;if(b.shape&&finite(b.position||b.pose))d=dynamicShape(b);
   else if(validBox(b))d=staticShape(b);
   else {stats.invalidObstacles++;continue}
   if(!intersectBounds(bounds,d.bounds)){stats.broadRejected++;continue}
   stats.candidates++;out.push(d);
  }
  return out;
 }
 function result(d,toi,normal,distance=null){
  return{toi:Math.max(0,Math.min(1,toi)),normal:unit(normal),obstacle:d.raw,id:d.raw.id??null,kind:d.raw.kind??d.kind,distance};
 }
 const contactAt=(actor,p,rotation,d,q,prediction)=>{stats.contacts++;return actor.shape.contactShape(p,rotation,d.shape,q,d.rotation,prediction)};
 function overlap({position,shape,boxes=[],obstacles=[],yaw=0,filter,penetration=PEN_EPS}={}){
  checkActive();stats.queries++;const actor=primitive(shape),p=centerAt(position,actor),rotation=quat(angle(yaw));
  const list=localObstacles(boxes,obstacles,movingBounds(p,p,actor.radius,actor.halfY,.003),filter);let best=null;
  for(const d of list){if(p.y-actor.halfY>=d.bounds.maxY-TOUCH_EPS||p.y+actor.halfY<=d.bounds.minY+TOUCH_EPS)continue;const c=contactAt(actor,p,rotation,d,d.p,0);if(c&&c.distance< -Math.max(0,penetration)&&(!best||c.distance<best.distance))best=result(d,0,c.normal2,c.distance)}
  return best;
 }
 function sweep({from,to,shape,boxes=[],obstacles=[],yaw=0,fromYaw=yaw,toYaw=yaw,filter,skin=.001}={}){
  checkActive();stats.queries++;const actor=primitive(shape),a=centerAt(from,actor),b=centerAt(to,actor),motion=sub(b,a);
  skin=Math.max(0,Math.min(.025,Number.isFinite(skin)?skin:0));const yaw0=angle(fromYaw),yawDelta=actor.kind==='box'?wrap(angle(toYaw)-yaw0):0;
  // Rapier's linear shape cast uses a fixed orientation, so rotating cars use
  // short angular substeps and endpoint contacts (not a fictitious angular CCD).
  const partitions=Math.max(1,Math.min(24,Math.ceil(Math.abs(yawDelta)/(.10))));
  const list=localObstacles(boxes,obstacles,movingBounds(a,b,actor.radius,actor.halfY,skin+.002),filter);let best=null;
  for(const d of list){
   // Exact measured slab support (or clear overhead deck) is not a vertical
   // wall. This also avoids unstable tangent contact normals when two flat
   // surfaces lie within floating-point epsilon of the same road grade.
   if(Math.min(a.y,b.y)-actor.halfY>=d.bounds.maxY-TOUCH_EPS||Math.max(a.y,b.y)+actor.halfY<=d.bounds.minY+TOUCH_EPS)continue;
   for(let i=0;i<partitions;i++){
   const lo=i/partitions,hi=(i+1)/partitions;if(best&&lo>best.toi)break;
   const p0=mix(a,b,lo),p1=mix(a,b,hi),q0=add(d.p,scale(d.delta,lo)),q1=add(d.p,scale(d.delta,hi)),v=sub(p1,p0),ov=sub(q1,q0),rel=sub(v,ov),r0=quat(yaw0+yawDelta*lo),r1=quat(yaw0+yawDelta*hi);
   const start=contactAt(actor,p0,r0,d,q0,skin+TOUCH_EPS),nearStart=start&&start.distance<=skin+TOUCH_EPS,closing=nearStart?dot(rel,start.normal2):0,tolerance=Math.max(1e-7,Math.hypot(rel.x,rel.y,rel.z)*.0001);
   // Rapier can miss a numerically exact touching cast with stopAtPenetration
   // false. Use the real contact normal to block inward motion while allowing
   // tangent movement, floor support and an actor backing out of penetration.
   if(nearStart&&closing< -tolerance){const h=result(d,lo,start.normal2,start.distance);if(!best||h.toi<best.toi)best=h;break}
   let hit=null;
   for(const rotation of Math.abs(yawDelta)>1e-7?[r0,quat(yaw0+yawDelta*(lo+hi)/2)]:[r0]){
    stats.shapeCasts++;
    const cast=actor.shape.castShape(p0,rotation,v,d.shape,q0,d.rotation,ov,skin,1,false);
    if(cast&&Number.isFinite(cast.time_of_impact)){
     const n=rotateY(cast.normal2,d.yaw),localToi=Math.max(0,cast.time_of_impact);
     // Ignore an initial contact moving along or away from it.
     if(localToi<=1e-5&&(nearStart?closing>=-tolerance:dot(rel,n)>=-tolerance))continue;
     const h=result(d,lo+localToi*(hi-lo),n);if(!hit||h.toi<hit.toi)hit=h;
    }
   }
   if(hit){if(!best||hit.toi<best.toi)best=hit;break}
   // Detect the changing orientation's endpoint (including in-place steering)
   // and recover a rare numerical near-touch cast miss without allowing an
   // endpoint to penetrate an obstacle or blocking motion out of overlap.
   const end=contactAt(actor,p1,r1,d,q1,0);
   if(end&&end.distance< -PEN_EPS&&(!start||end.distance<start.distance-PEN_EPS)){
    let left=lo,right=hi,normal=end.normal2,threshold=Math.min(-PEN_EPS,(start?.distance??0)-PEN_EPS);
    for(let j=0;j<8;j++){
     const t=(left+right)/2,pc=mix(a,b,t),qc=add(d.p,scale(d.delta,t)),c=contactAt(actor,pc,quat(yaw0+yawDelta*t),d,qc,0);
     if(c&&c.distance<threshold){right=t;normal=c.normal2}else left=t;
    }
    const h=result(d,right,normal,end.distance);if(!best||h.toi<best.toi)best=h;break;
   }
  }}
  return best;
 }
 return{
  engine:'rapier3d',version:R.version(),stats,sweep,overlap,
  // Shape wrappers are plain JS descriptors. Every Rapier call owns/frees
  // its temporary RawShape. There is no persistent World/Body buffer to leak.
  dispose(){if(closed)return;closed=true;shapes.clear();staticCache=new WeakMap()}
 };
}
