// North Quarter phase 1: a genuinely connected physical neighborhood, not a
// new scene or a claim that the whole continental map has been built.
import * as T from 'three';
export const CAPITAL_EXPANSION_ZONE=Object.freeze({id:'north-quarter',name:'North Quarter',x:78,z:-1214,minX:32,maxX:256,minZ:-1250,maxZ:-1070});
const W=6.8,HALF=W/2,SIDE=1.65,STEP=2,CELL=28,MAX_GRADE=.105;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),mix=(a,b,t)=>a+(b-a)*t,smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
const gridKey=(x,z)=>Math.floor(x/CELL)+','+Math.floor(z/CELL);
const between=(x,a,b)=>x>=Math.min(a,b)-1e-6&&x<=Math.max(a,b)+1e-6;
function pathBuilder(start) {
 const points=[{...start,d:0}];
 function add(x,z){const prev=points.at(-1),d=Math.hypot(x-prev.x,z-prev.z);if(d>1e-6)points.push({x,z,d:prev.d+d})}
 function line(x,z){const a=points.at(-1),n=Math.max(1,Math.ceil(Math.hypot(x-a.x,z-a.z)/STEP));for(let i=1;i<=n;i++)add(mix(a.x,x,i/n),mix(a.z,z,i/n))}
 function arc(x,z,r,first,last){const n=Math.ceil(Math.abs(last-first)*r/STEP);for(let i=1;i<=n;i++){const a=mix(first,last,i/n);add(x+Math.cos(a)*r,z+Math.sin(a)*r)}}
 return {points,line,arc};
}
function triangleY(x,z,a,b,c){const ux=b.x-a.x,uz=b.z-a.z,vx=c.x-a.x,vz=c.z-a.z,det=ux*vz-uz*vx;if(Math.abs(det)<1e-8)return null;const px=x-a.x,pz=z-a.z,u=(px*vz-pz*vx)/det,v=(ux*pz-uz*px)/det;return u>=-1e-6&&v>=-1e-6&&u+v<=1.000001?a.y+(b.y-a.y)*u+(c.y-a.y)*v:null}
function makeHeightPath(points,base,start,end,nearOld){
 const n=points.length,total=points.at(-1).d;
 const natural=points.map(p=>base.heightAt(p.x,p.z)+.35);
 for(let i=0;i<n;i++){
  const p=points[i],h=(natural[Math.max(0,i-1)]+2*natural[i]+natural[Math.min(n-1,i+1)])/4;
  p.y=mix(mix(start,h,smooth(p.d/29)),end,1-smooth((total-p.d)/29));
 }
 points[0].y=start;points[n-1].y=end;
 for(let pass=0;pass<6;pass++){
  for(let i=1;i<n-1;i++){const a=points[i-1],b=points[i],delta=(b.d-a.d)*MAX_GRADE;b.y=clamp(b.y,a.y-delta,a.y+delta)}
  for(let i=n-2;i>0;i--){const a=points[i+1],b=points[i],delta=(a.d-b.d)*MAX_GRADE;b.y=clamp(b.y,a.y-delta,a.y+delta)}
 }
 const sections=points.map((p,i)=>{
  const a=points[Math.max(0,i-1)],b=points[Math.min(n-1,i+1)],l=Math.hypot(b.x-a.x,b.z-a.z),dx=(b.x-a.x)/l,dz=(b.z-a.z)/l;
  const at=o=>{const x=p.x+dz*o,z=p.z-dx*o,old=(i===0||i===n-1)?nearOld(x,z):null;return{x,z,y:old?.y!=null?old.y+.004:p.y}};
  return{...p,dx,dz,left:at(HALF),right:at(-HALF)};
 });
 return sections;
}
function atOffset(p,o,raise=0){const x=p.x+p.dz*o,z=p.z-p.dx*o;let y=p.y;if(Math.abs(o)<=HALF)y=mix(p.right.y,p.left.y,(o+HALF)/W);return{x,z,y:y+raise}}
function tris(a,b,lo,hi,raise=0){const ar=atOffset(a,lo,raise),al=atOffset(a,hi,raise),br=atOffset(b,lo,raise),bl=atOffset(b,hi,raise);return [[al,bl,ar],[ar,bl,br]]}
function nearestIndexed(grid,x,z,margin=42){let best=null;for(const row of grid.get(gridKey(x,z))||[]){const {a,b,dx,dz,norm}=row,t=clamp(((x-a.x)*dx+(z-a.z)*dz)/norm,0,1),px=a.x+dx*t,pz=a.z+dz*t,distance=Math.hypot(x-px,z-pz);if(distance<=margin&&(!best||distance<best.distance))best={row,t,x:px,z:pz,y:mix(a.y,b.y,t),d:mix(a.d,b.d,t),distance,dx:dx/Math.sqrt(norm),dz:dz/Math.sqrt(norm)}}return best}
function addGrid(grid,row,pad=42){const {a,b}=row;for(let i=Math.floor((Math.min(a.x,b.x)-pad)/CELL);i<=Math.floor((Math.max(a.x,b.x)+pad)/CELL);i++)for(let j=Math.floor((Math.min(a.z,b.z)-pad)/CELL);j<=Math.floor((Math.max(a.z,b.z)+pad)/CELL);j++){const k=i+','+j,v=grid.get(k)||[];v.push(row);grid.set(k,v)}}
function sampleTriangles(x,z,triangles){let y=-Infinity;for(const tri of triangles){const h=triangleY(x,z,...tri);if(h!==null)y=Math.max(y,h)}return Number.isFinite(y)?y:null}
function closestAlong(points,x,z){let best=null;for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i],dx=b.x-a.x,dz=b.z-a.z,d2=dx*dx+dz*dz,t=clamp(((x-a.x)*dx+(z-a.z)*dz)/d2,0,1),px=a.x+dx*t,pz=a.z+dz*t,dist=Math.hypot(x-px,z-pz);if(!best||dist<best.distance)best={distance:dist,y:mix(a.y,b.y,t)}}return best}

export function planCapitalExpansion(highway,options={}){
 if(!highway?.loop||!highway.profile)return null;
 const base=highway.profile,old=(x,z)=>highway.sample(x,z);
 const entry=options.entry||{x:32,z:-1214},exit=options.exit||{x:32,z:-1106},y1=old(entry.x,entry.z)?.y,y2=old(exit.x,exit.z)?.y;
 const ZONE=options.zone||CAPITAL_EXPANSION_ZONE;
 if(!Number.isFinite(y1)||!Number.isFinite(y2))return null;
 const outer=pathBuilder(entry),r=options.radius??18,east=options.east??232,top=entry.z,bottom=exit.z;
 outer.line(east-r,top);outer.arc(east-r,top+r,r,-Math.PI/2,0);outer.line(east,bottom-r);outer.arc(east-r,bottom-r,r,0,Math.PI/2);outer.line(exit.x,bottom);
 const perimeter=makeHeightPath(outer.points,base,y1+.004,y2+.004,old);
 const perimeterAt=(x,z)=>{for(let i=1;i<perimeter.length;i++){const a=perimeter[i-1],b=perimeter[i];if(!between(x,Math.min(a.x,b.x)-HALF,Math.max(a.x,b.x)+HALF)||!between(z,Math.min(a.z,b.z)-HALF,Math.max(a.z,b.z)+HALF))continue;const y=sampleTriangles(x,z,tris(a,b,-HALF,HALF));if(y!==null)return {y}}return null};
 const crossX=options.crossX??132,crossPath=pathBuilder({x:crossX,z:top});crossPath.line(crossX,bottom);
 const inner=makeHeightPath(crossPath.points,base,perimeterAt(crossX,top).y+.004,perimeterAt(crossX,bottom).y+.004,perimeterAt);
 const paths=[perimeter,inner],grid=new Map(),rows=[];
 const junctions=[entry,exit,{x:crossX,z:top},{x:crossX,z:bottom}];
 const paint=[],sidePaint=[],sidewalk=[],drainage=[],fascia=[],roadTris=[];
 for(let ri=0;ri<paths.length;ri++){
  const path=paths[ri];for(let i=1;i<path.length;i++){
   const a=path[i-1],b=path[i],dx=b.x-a.x,dz=b.z-a.z,norm=dx*dx+dz*dz,asphalt=tris(a,b,-HALF,HALF);
   const mid={x:(a.x+b.x)/2,z:(a.z+b.z)/2},nearJunction=junctions.some(q=>Math.hypot(q.x-mid.x,q.z-mid.z)<8.2)||(options.futureJunctions||[]).some(q=>Math.hypot(q.x-mid.x,q.z-mid.z)<8.2);
   const side=nearJunction?[]:[...tris(a,b,-HALF-SIDE,-HALF,.10),...tris(a,b,HALF,HALF+SIDE,.10)];
   // Close concrete pavement/road edges down into the graded verge;
   // these vertical faces have no traffic sampler flag and cannot be
   // mistaken for walkable horizontal triangles.
   const wall=(off,raise,drop)=>{const u=atOffset(a,off,raise),v=atOffset(b,off,raise),l={...u,y:u.y-drop},r={...v,y:v.y-drop};fascia.push([u,v,l],[l,v,r])};
   if(nearJunction){wall(-HALF,0,.85);wall(HALF,0,.85)}
   else{wall(-HALF,-.012+.10,.11);wall(HALF,-.012+.10,.11);wall(-HALF-SIDE,.10,.95);wall(HALF+SIDE,.10,.95)}
   const row={a,b,dx,dz,norm,ri,asphalt,side};rows.push(row);addGrid(grid,row);roadTris.push(...asphalt);sidewalk.push(...side);
   if(!nearJunction){
    sidePaint.push(...tris(a,b,-HALF+.25,-HALF+.36,.012),...tris(a,b,HALF-.36,HALF-.25,.012));
    if(Math.floor(a.d/3.9)%2===0)paint.push(...tris(a,b,-.055,.055,.014));
    // Physical raised walkway and dark narrow gutter inset in asphalt.
    drainage.push(...tris(a,b,-HALF+.045,-HALF+.12,.015),...tris(a,b,HALF-.12,HALF-.045,.015));
   }
  }
 }
 // A driveable apron at each T-junction widens the corner, while elevations
 // follow the already paved through route, never a flat elevated disk.
 const aprons=[];
 for(let j=0;j<junctions.length;j++){
  const p=junctions[j],reference=j<2?old:perimeterAt,through=j<2?'z':'x',centerY=reference(p.x,p.z)?.y;
  if(!Number.isFinite(centerY))return null;
  const yy=(x,z)=>reference(through==='z'?p.x:x,through==='z'?z:p.z)?.y??centerY;
  const center={...p,y:centerY+.006},radius=6.4,vertices=Array.from({length:32},(_,i)=>{const theta=i*Math.PI/16,x=p.x+Math.cos(theta)*radius,z=p.z+Math.sin(theta)*radius;return{x,z,y:yy(x,z)+.006}});
  // For old through roads only east side is new; centre→edge fan still
  // overlaps existing paving without changing its underlying source mesh.
  const fan=vertices.map((q,i)=>[center,q,vertices[(i+1)%vertices.length]]);
  aprons.push({x:p.x,z:p.z,radius,center,fan});roadTris.push(...fan);
  for(let k=0;k<vertices.length;k++){const u=vertices[k],v=vertices[(k+1)%vertices.length],l={...u,y:u.y-.86},r={...v,y:v.y-.86};fascia.push([u,v,l],[l,v,r])}
 }
 function localSample(x,z,wantSide=true){
  let ry=-Infinity,sy=-Infinity;
  for(const row of grid.get(gridKey(x,z))||[]){
   if(!between(x,Math.min(row.a.x,row.b.x)-HALF-SIDE-.1,Math.max(row.a.x,row.b.x)+HALF+SIDE+.1)||!between(z,Math.min(row.a.z,row.b.z)-HALF-SIDE-.1,Math.max(row.a.z,row.b.z)+HALF+SIDE+.1))continue;
   const y=sampleTriangles(x,z,row.asphalt);if(y!==null)ry=Math.max(ry,y);
   if(wantSide){const q=sampleTriangles(x,z,row.side);if(q!==null)sy=Math.max(sy,q)}
  }
  for(const a of aprons)if(Math.hypot(x-a.x,z-a.z)<=a.radius+.01){const h=sampleTriangles(x,z,a.fan);if(h!==null)ry=Math.max(ry,h)}
  if(Number.isFinite(ry))return{y:ry,kind:'road',material:'asphalt',route:ZONE.id};
  if(wantSide&&Number.isFinite(sy))return{y:sy,kind:'sidewalk',material:'paving',route:ZONE.id};
  return null;
 }
 function roadNear(x,z,margin=0){return highway.roadNear(x,z,margin)||!!nearestIndexed(grid,x,z,HALF+margin)||aprons.some(a=>Math.hypot(x-a.x,z-a.z)<=a.radius+margin)}
 function localRoadNear(x,z,margin=0){return !!nearestIndexed(grid,x,z,HALF+margin)||aprons.some(a=>Math.hypot(x-a.x,z-a.z)<=a.radius+margin)}
 function roadGrade(x,z){
  const h=base.heightAt(x,z);if(options.preserveWest!=null&&x<=options.preserveWest)return h;const q=nearestIndexed(grid,x,z);if(!q||q.distance>41||base.waterAt(x,z))return h;
  let v=q.y-.40,edge=q.distance-HALF;
  for(const a of aprons){const d=Math.hypot(x-a.x,z-a.z)-a.radius;if(d<edge){edge=d;v=a.center.y-.48}}
  const cut=mix(h,v,1-smooth((edge-23)/13));
  // Existing loop and physical surface remain unchanged; lowering underlying
  // verge is safe, raising it into original pavement is not.
  return highway.roadNear(x,z,12)?Math.min(h,cut):cut;
 }
 const developmentNear=(x,z,m=0)=>x>=ZONE.minX-m&&x<=ZONE.maxX+m&&z>=ZONE.minZ-m&&z<=ZONE.maxZ+m;
 const lots=[];
 const occupied=(a,b)=>a.minX<b.maxX+1&&a.maxX>b.minX-1&&a.minZ<b.maxZ+1&&a.maxZ>b.minZ-1;
 function lot(x,z,yaw,kind,i){
  const lotX=16,lotZ=18,rot=Math.abs(Math.sin(yaw))>.5,hx=(rot?lotZ:lotX)/2,hz=(rot?lotX:lotZ)/2,id=ZONE.id+'-'+i;
  const bounds={id,minX:x-hx,maxX:x+hx,minZ:z-hz,maxZ:z+hz};
  if(lots.some(p=>occupied(bounds,p.bounds))||(options.priorPlots||[]).some(p=>occupied(bounds,p.bounds)))return;
  let y=-Infinity;
  for(let px=bounds.minX;px<=bounds.maxX+.01;px+=2)for(let pz=bounds.minZ;pz<=bounds.maxZ+.01;pz+=2){
   if(base.waterAt(px,pz,1.2)||roadNear(px,pz,2.8)||!developmentNear(px,pz))return;
   y=Math.max(y,roadGrade(px,pz));
  }
  // Lower settling tolerance is provided by a modest separate plinth on the
  // real building; lot walls/whole parcel are never collision proxies.
  y=Math.max(y,roadGrade(x,z));
  lots.push({id,x,z,y,yaw,kind,scale:1,lotX,lotZ,bounds:{...bounds,minY:y,maxY:y+18}});
 }
 let i=0;
 if(options.lots){for(const site of options.lots)lot(...site,++i)}else{
  for(const x of [54,76,98,154,176,198]){
   lot(x,top+17,Math.PI,'retail',++i);lot(x,bottom-17,0,'retail',++i);
   lot(x,top-17,0,x<120?'residential':'office',++i);lot(x,bottom+17,Math.PI,'residential',++i);
  }
  for(const z of [-1180,-1157,-1134]){
   lot(115,z,Math.PI/2,'residential',++i);lot(149,z,-Math.PI/2,'office',++i);
   lot(214,z,Math.PI/2,'residential',++i);lot(249,z,-Math.PI/2,'retail',++i);
  }
 }
 // Planting lots are reserved but do not raise global 14m terrain cells:
 // a pad would otherwise uplift a neighboring lane by interpolation. Place
 // the actual model on its surveyed plinth; the terrain cut stays authoritative.
 function heightAt(x,z){return roadGrade(x,z)}
 function sample(x,z){
  const a=old(x,z),b=localSample(x,z);
  if(a&&b)return options.highestSurface?(b.y>a.y?b:a):b.kind==='road'&&b.y>a.y?b:a;
  return a||b;
 }
 function surfaceAt(x,z,opts={}){
  const p=sample(x,z);if(p&&(!Number.isFinite(opts.priorY)||Math.abs(opts.priorY-p.y)<.75))return p;
  const existing=base.surfaceAt?.(x,z,opts);if(existing&&existing.kind!=='ground')return existing;
  return !base.waterAt(x,z,opts.radius||0)&&(!opts.vehicle||existing)?{y:heightAt(x,z),kind:'ground'}:null;
 }
 const profile={...base,heightAt,surfaceAt,roadAt:(x,z,opts)=>{const p=sample(x,z);return p?.kind==='road'?p:base.roadAt?.(x,z,opts)||null},
  continentSample(x,z){const q=base.continentSample?.(x,z)||{height:base.heightAt(x,z),kind:null,distance:Infinity};return{...q,height:heightAt(x,z)}},
  continentalRoadNear:roadNear,capitalDevelopmentNear:(x,z,m=0)=>developmentNear(x,z,m)||!!base.capitalDevelopmentNear?.(x,z,m),
  groundMaterialAt(x,z){const p=sample(x,z);return p?.material??base.groundMaterialAt?.(x,z)??'grass'},
  placeFlight(s,minClearance=2.6){const y=Math.max(heightAt(s.x,s.z),sample(s.x,s.z)?.y??-Infinity,base.waterAt(s.x,s.z)?.level??-Infinity)+minClearance;return{...s,y:Math.max(s.y,y),height:Math.max(s.height??s.y,y)}}
 };
 function nearestRoad(p){
  const a=highway.nearestRoad(p),q=nearestIndexed(grid,p.x,p.z,12);
  if(!q)return a;
  if(!localSample(p.x,p.z,false)&&a)return a;
  const side=(p.x-q.x)*q.dz-(p.z-q.z)*q.dx>=0?1:-1,x=q.x+q.dz*W*.25*side,z=q.z-q.dx*W*.25*side;
  const b={...q,x,z,yaw:Math.atan2(-q.dx,-q.dz)+(side===1?0:Math.PI),distance:Math.hypot(p.x-x,p.z-z),road:ZONE.id+'-'+(q.row.ri?'cross':'loop'),lane:{road:{kind:'collector'}}};
  const yawDiff=road=>Math.abs(Math.atan2(Math.sin(road.yaw-(p.yaw??road.yaw)),Math.cos(road.yaw-(p.yaw??road.yaw))));
  return a&&old(p.x,p.z)&&yawDiff(a)+.20<yawDiff(b)?a:b;
 }
 const maxGrade=Math.max(...paths.flatMap(p=>p.slice(1).map((b,i)=>Math.abs(b.y-p[i].y)/(b.d-p[i].d))));
 if(maxGrade>MAX_GRADE+.00001)return null;
 if(paths.some(path=>path.some(p=>base.waterAt(p.x,p.z,HALF+SIDE+1.2)))||aprons.some(p=>base.waterAt(p.x,p.z,p.radius+1)))return null;
 return {profile,paths,sections:paths,mapPaths:paths,roadNear,localRoadNear,developmentNear,zoneAt:(x,z)=>developmentNear(x,z)?ZONE:null,sample,localSample,nearestRoad,plots:lots,aprons,entry:{...entry,y:y1},exit:{...exit,y:y2},roadTris,sidewalk,sidePaint,paint,drainage,fascia,maxGrade,stats:{connections:4,oldConnections:2,plots:lots.length,roadLength:paths.reduce((d,p)=>d+p.at(-1).d,0),maxGrade,physicalTriangles:roadTris.length+sidewalk.length}};
}
function geometry(tris){const pos=[],uv=[];for(const [a,b,c] of tris){const order=(b.z-a.z)*(c.x-a.x)-(b.x-a.x)*(c.z-a.z)>=0?[a,b,c]:[a,c,b];for(const p of order){pos.push(p.x,p.y,p.z);uv.push(p.x/4,p.z/4)}}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();g.computeBoundingSphere();return g}
export function createCapitalExpansion(scene,{highway,material=null,options={}}={}){
 const plan=planCapitalExpansion(highway,options);if(!plan)return null;
 const root=new T.Group();root.name='AIR '+(options.zone?.name||'North Quarter')+' connected physical streets';scene.add(root);
 const roadSource=material?.isMaterial?material:material?.material?.isMaterial?material.material:null;
 const road=roadSource||new T.MeshStandardMaterial({color:0x3b3c3b,roughness:.95});
 const paving=new T.MeshStandardMaterial({color:0xa6a29a,roughness:.94}),kerb=new T.MeshStandardMaterial({color:0x8c887d,roughness:1,side:T.DoubleSide}),gutter=new T.MeshStandardMaterial({color:0x434746,roughness:1}),white=new T.MeshStandardMaterial({color:0xe7e0ce,roughness:1}),yellow=new T.MeshStandardMaterial({color:0xe0bf6c,roughness:1});
 function add(tris,m,name,physical=false,kind='road'){const mesh=new T.Mesh(geometry(tris),m);mesh.name=name;mesh.receiveShadow=true;if(physical)mesh.userData[kind==='road'?'trafficRoadSurface':'trafficSidewalkSurface']=true;root.add(mesh);return mesh}
 const mesh=add(plan.roadTris,road,(options.zone?.name||'North Quarter')+' two-way streets and junctions',true);
 const walkMesh=add(plan.sidewalk,paving,(options.zone?.name||'North Quarter')+' raised pedestrian pavements',true,'sidewalk');
 add(plan.sidePaint,white,(options.zone?.name||'North Quarter')+' street edge markings');add(plan.paint,yellow,(options.zone?.name||'North Quarter')+' street centre markings');add(plan.drainage,gutter,(options.zone?.name||'North Quarter')+' inset street drainage channels');add(plan.fascia,kerb,(options.zone?.name||'North Quarter')+' continuous curb and verge fascias');
 return{...plan,root,mesh,walkMesh,stats:{...plan.stats,draws:root.children.length},dispose(){root.removeFromParent();root.traverse(o=>{if(o.isMesh)o.geometry.dispose()});for(const m of [paving,kerb,gutter,white,yellow])m.dispose();if(!roadSource)road.dispose()}};
}
