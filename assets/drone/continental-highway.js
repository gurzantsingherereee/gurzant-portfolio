// One surveyed, physical northern road connector. It joins the existing AIR
// lakeshore ring instead of creating another city or pretending the whole
// continental road network is driveable. All coordinates are world metres.
import * as T from 'three';
import { MOUNTAIN_ROADS, mountainRoadHit } from './planning/mountain-geography.js';
import { ORGANIC_CITY } from './planning/organic-plan.js';
import { grassMeshHeight } from './grass-detail.js';
import {createContinentalLoop} from './continental-loop.js';
import {createNorthernRoadFinish} from './northern-road-finish.js';
const W=6, MAX_GRADE=.105, ROAD_ID='continental-north-connector';
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
const smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
const mix=(a,b,t)=>a+(b-a)*t;
const oldRoad=MOUNTAIN_ROADS.find(r=>r.id==='mountain-north-lakeshore');
const oldRaise=.003+(ORGANIC_CITY.roads.length+MOUNTAIN_ROADS.indexOf(oldRoad))*.00012;
const join=oldRoad.path.points.reduce((a,b)=>Math.abs(b.x+100.25)<Math.abs(a.x+100.25)&&b.z<-520?b:a);
const JOINT=Object.freeze({x:join.x,z:join.z-2.64,y:join.y+oldRaise+.007,oldRoad:oldRoad.id,width:W});
const END_Z=-1210;
function xAt(z){return JOINT.x-24*smooth((-z-620)/210)+16*smooth((-z-880)/245)}
function triangleY(x,z,a,b,c){
 const ux=b.x-a.x,uz=b.z-a.z,vx=c.x-a.x,vz=c.z-a.z,det=ux*vz-uz*vx;
 if(Math.abs(det)<1e-7)return null;
 const dx=x-a.x,dz=z-a.z,u=(dx*vz-dz*vx)/det,v=(ux*dz-uz*dx)/det;
 return u>=-1e-6&&v>=-1e-6&&u+v<=1.000001?a.y+(b.y-a.y)*u+(c.y-a.y)*v:null;
}
export function planContinentalHighway(terrain){
 if(!terrain?.heightAt||!terrain?.waterAt)throw new TypeError('Terrain profile required');
 let end=END_Z;
 // A water crossing is not represented by a fictitious road. Stop at the
 // last surveyed, dry section, with enough room for a paved turnaround.
 for(let z=JOINT.z-5;z>=END_Z-16;z-=3){const x=xAt(z);if(terrain.waterAt(x,z,10)){end=z+20;break}}
 if(end>JOINT.z-65)throw Error('North road corridor not dry');
 const n=Math.ceil((JOINT.z-end)/2),points=[{...JOINT,d:0}];
 for(let i=1;i<=n;i++){
  const z=mix(JOINT.z,end,i/n),x=xAt(z),p=points.at(-1),d=Math.hypot(x-p.x,z-p.z),natural=terrain.heightAt(x,z)+.23;
  // Keep the new T-junction level for the first few metres; grade toward
  // real terrain with a bounded, smooth change of longitudinal slope.
  const lastSlope=i>1?(p.y-points.at(-2).y)/(p.d-points.at(-2).d):0;
  const desired=z-end<22?0:clamp((natural-p.y)/d,-MAX_GRADE,MAX_GRADE);
  const slope=clamp(i<3?0:desired,lastSlope-.028,lastSlope+.028);
  points.push({x,z,y:p.y+clamp(slope,-MAX_GRADE,MAX_GRADE)*d,d:p.d+d});
 }
 const sections=points.map((p,i)=>{
  const a=points[Math.max(0,i-1)],b=points[Math.min(n,i+1)],l=Math.hypot(b.x-a.x,b.z-a.z)||1;
  const dx=(b.x-a.x)/l,dz=(b.z-a.z)/l;
  return {...p,dx,dz,left:{x:p.x+dz*W/2,y:p.y,z:p.z-dx*W/2},right:{x:p.x-dz*W/2,y:p.y,z:p.z+dx*W/2}};
 });
 // Paved, level turnaround is part of the same physical mesh. Centre is
 // exactly the road end, and the circle overlaps the last level approach.
 const last=sections.at(-1),radius=8,ring=Array.from({length:32},(_,i)=>({x:last.x+Math.cos(i*Math.PI/16)*radius,z:last.z+Math.sin(i*Math.PI/16)*radius,y:last.y+.008}));
 const endpointTriangles=ring.map((p,i)=>[{x:last.x,y:last.y+.008,z:last.z},p,ring[(i+1)%ring.length]]);
 const minZ=last.z-radius-55,maxZ=JOINT.z+4,minX=Math.min(...sections.map(p=>p.x))-55,maxX=Math.max(...sections.map(p=>p.x))+55;
 function closest(x,z,margin=55){
  if(x<minX||x>maxX||z<minZ||z>maxZ)return null;
  const q=(JOINT.z-z)/(JOINT.z-end)*n,i0=clamp(Math.floor(q)-5,0,n-1),i1=clamp(Math.floor(q)+5,0,n-1);let best=null;
  for(let i=i0;i<=i1;i++){
   const a=sections[i],b=sections[i+1],dx=b.x-a.x,dz=b.z-a.z,d2=dx*dx+dz*dz,t=clamp(((x-a.x)*dx+(z-a.z)*dz)/d2,0,1);
   const px=a.x+t*dx,pz=a.z+t*dz,dist=Math.hypot(x-px,z-pz),d=mix(a.d,b.d,t);
   if(!best||dist<best.distance)best={i,t,x:px,z:pz,y:mix(a.y,b.y,t),d,distance:dist,width:W,dx:dx/Math.sqrt(d2),dz:dz/Math.sqrt(d2)};
  }
  if(!best||best.distance>margin)return null;
  return best;
 }
 function sample(x,z){
  const q=closest(x,z,radius+.3);if(!q)return null;
  const hits=[];
  for(let i=Math.max(0,q.i-2);i<=Math.min(n-1,q.i+2);i++){
   const a=sections[i],b=sections[i+1];for(const tri of [[a.left,b.left,a.right],[a.right,b.left,b.right]]){const y=triangleY(x,z,...tri);if(y!==null)hits.push(y)}
  }
  if(Math.hypot(x-last.x,z-last.z)<=radius+.001)for(const tri of endpointTriangles){const y=triangleY(x,z,...tri);if(y!==null)hits.push(y)}
  return hits.length?{y:Math.max(...hits),kind:'road',material:'asphalt',route:ROAD_ID}:null;
 }
 // Grade the real cut on both old and newly streamed terrain. Original city
 // and old roadway are untouched. Beyond the narrow junction shoulder, the
 // broad graded verge keeps 14m outer terrain triangles below the pavement.
 function heightAt(x,z){
  const base=terrain.heightAt(x,z),q=closest(x,z);if(!q||z>JOINT.z||terrain.waterAt(x,z))return base;
  const edge=q.distance-W/2,terminal=Math.hypot(x-last.x,z-last.z),endEdge=terminal-radius;
  const d=Math.min(edge,endEdge);
  const core=mix(3,24,smooth((q.d-10)/55)),outer=core+12;
  if(d>outer)return base;
  // On the joint itself do not change the original cut on the lakeshore.
  const joinFade=smooth((JOINT.z-z)/7),t=joinFade*(1-smooth((d-core)/(outer-core)));
  const y=terminal<radius+outer&&q.d>last.d-12?last.y:q.y;
  return mix(base,y-.38,t);
 }
 function roadNear(x,z,margin=0){const q=closest(x,z,Math.max(radius,W/2)+margin);return !!q&&(q.distance<=W/2+margin||Math.hypot(x-last.x,z-last.z)<=radius+margin)}
 function surfaceAt(x,z,opts={}){
  const result=sample(x,z);
  if(result&&(!Number.isFinite(opts.priorY)||Math.abs(opts.priorY-result.y)<.75))return result;
  const base=terrain.surfaceAt?.(x,z,opts);
  if(base&&base.kind!=='ground')return base;
  if(!terrain.waterAt(x,z,opts.radius||0)&&(!opts.vehicle||base))return {y:heightAt(x,z),kind:'ground'};
  return null;
 }
 const profile={...terrain,heightAt,
  // The renderer explicitly uses continentSample, not only heightAt.
  continentSample(x,z){const s=terrain.continentSample?.(x,z)||{height:terrain.heightAt(x,z),kind:null,distance:Infinity};return {...s,height:heightAt(x,z)}},
  surfaceAt,roadAt(x,z,opts={}){return sample(x,z)||terrain.roadAt?.(x,z,opts)||null},
  groundMaterialAt(x,z){return roadNear(x,z,0)?'asphalt':terrain.groundMaterialAt?.(x,z)??'grass'},
  continentalRoadNear:roadNear,
  placeFlight(s,minClearance=2.6){const y=Math.max(heightAt(s.x,s.z),sample(s.x,s.z)?.y??-Infinity,terrain.waterAt(s.x,s.z)?.level??-Infinity)+minClearance;return {...s,y:Math.max(s.y,y),height:Math.max(s.height??s.y,y)}}
 };
 // Exact route direction at lane centres; legacy closest-road still owns
 // every other street and traffic rule.
 function nearestRoad(p){
  const q=closest(p.x,p.z,12);if(!q)return null;
  const side=(p.x-q.x)*q.dz-(p.z-q.z)*q.dx>=0?1:-1,x=q.x+q.dz*W*.25*side,z=q.z-q.dx*W*.25*side;
  return {...q,x,z,yaw:Math.atan2(-q.dx,-q.dz)+(side===1?0:Math.PI),distance:Math.hypot(p.x-x,p.z-z),road:ROAD_ID,lane:{road:{kind:'arterial'}}};
 }
 return {profile,sample,nearestRoad,roadNear,sections,endpointTriangles,last,joint:JOINT,length:last.d,roadId:ROAD_ID};
}
function makeGeometry(tris){
 const pos=[],uv=[];
 for(const [a,b,c] of tris){
  const y=(b.z-a.z)*(c.x-a.x)-(b.x-a.x)*(c.z-a.z),tri=y>=0?[a,b,c]:[a,c,b];
  for(const p of tri){pos.push(p.x,p.y,p.z);uv.push(p.x/4,p.z/4)}
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();g.computeBoundingSphere();return g;
}
export function createContinentalHighway(scene,{terrain,groundMesh=null,material=null}={}){
 const plan=planContinentalHighway(terrain),root=new T.Group();root.name='AIR physical Northern Continental Connector';scene.add(root);
 const {sections,endpointTriangles,profile}=plan,paint=[],sidePaint=[],asphalt=[];
 for(let i=1;i<sections.length;i++){
  const a=sections[i-1],b=sections[i];asphalt.push([a.left,b.left,a.right],[a.right,b.left,b.right]);
  function strip(off,width,arr){
   const v=(p,o)=>({x:p.x+p.dz*o,y:p.y+.012,z:p.z-p.dx*o});
   const al=v(a,off-width/2),ar=v(a,off+width/2),bl=v(b,off-width/2),br=v(b,off+width/2);
   arr.push([al,bl,ar],[ar,bl,br]);
  }
  if(a.d>5&&b.d<plan.length-10){strip(-2.70,.10,sidePaint);strip(2.70,.10,sidePaint);if(Math.floor(a.d/3.9)%2===0)strip(0,.115,paint)}
 }
 asphalt.push(...endpointTriangles);
 const roadSource=material?.isMaterial?material:material?.material?.isMaterial?material.material:null;
 const ownMat=!roadSource,roadMat=roadSource||new T.MeshStandardMaterial({color:0x373a3b,roughness:.92}),white=new T.MeshStandardMaterial({color:0xe8e4d4,roughness:1}),yellow=new T.MeshStandardMaterial({color:0xd5b55a,roughness:1});
 function add(tris,mat,name){const m=new T.Mesh(makeGeometry(tris),mat);m.name=name;m.receiveShadow=true;root.add(m);return m}
 const mesh=add(asphalt,roadMat,'Driveable northern road and turnaround');mesh.userData.trafficRoadSurface=true;
 add(sidePaint,white,'Northern route edge markings');add(paint,yellow,'Northern route center markings');
 // Existing ground vertex order remains exact; only the cut/fill corridor is
 // changed. Restore on dispose, rather than destroying an authored asset.
 const changes=[],geometry=groundMesh?.geometry,pos=geometry?.attributes?.position;
 if(pos){for(let i=0;i<pos.count;i++){const x=pos.getX(i),z=pos.getZ(i);if(!plan.roadNear(x,z,39))continue;
  const before=pos.getY(i),after=profile.heightAt(x,z);
  if(Math.abs(after-before)>1e-5){changes.push([i,before]);pos.setY(i,after)}
 }
 if(changes.length){pos.needsUpdate=true;geometry.computeVertexNormals();geometry.computeBoundingSphere()}}
 const loop=createContinentalLoop(scene,plan,{material:roadMat});
 const finish=createNorthernRoadFinish(plan,loop);root.add(finish.root);
 const stats={finish:finish.stats,loop:loop?.stats??null,length:plan.length,vertices:mesh.geometry.attributes.position.count,triangles:asphalt.length,terrainChangedVertices:changes.length,maxGrade:Math.max(...sections.slice(1).map((p,i)=>Math.abs(p.y-sections[i].y)/(p.d-sections[i].d))),end:{x:plan.last.x,z:plan.last.z,y:plan.last.y},junction:plan.joint};
 // Old surveyed tree and fern positions are retained horizontally. Re-seat
 // roots and physical boxes to actual cut/fill mesh, never leave floating trees.
 function regradeForest(model){
  const grid=model?.organicTerrain?.stats?.grid,ground=model?.organicTerrain?.ground;
  if(!ground||!grid)return 0;
  const accept=p=>p.z<=JOINT.z&&plan.roadNear(p.x,p.z,39);
  const yAt=(x,z)=>grassMeshHeight(ground,grid,x,z);let changed=0;
  for(const p of [...model.forestTrees||[],...model.forestUnder||[]]){
   if(!accept(p))continue;const y=yAt(p.x,p.z);if(!Number.isFinite(y)||Math.abs(y-p.y)<1e-6)continue;
   const d=y-p.y;p.y=y;for(const b of model.colliders||[])if(b.id===p.id){b.minY+=d;b.maxY+=d;}changed++;
  }
  model.forestVegetation?.regrade?.(yAt,accept);if(loop?.signage&&model.colliders&&!model.colliders.some(b=>b.id===loop.signage.id))model.colliders.push(loop.signage);stats.regradedForestRoots=changed;return changed;
 }
 return {...plan,...(loop?{profile:loop.profile,sample:loop.sample,nearestRoad:loop.nearestRoad,roadNear:loop.roadNear}:{}),root,mesh,stats,regradeForest,finish,nearObstacles:finish.nearObstacles,loop,loopSections:loop?.sections||[],mapPaths:[plan.sections,...(loop?[loop.sections]:[])],dispose(){finish.dispose();loop?.dispose();if(pos&&changes.length){for(const [i,y] of changes)pos.setY(i,y);pos.needsUpdate=true;geometry.computeVertexNormals();geometry.computeBoundingSphere()}root.removeFromParent();for(const o of root.children)o.geometry.dispose();white.dispose();yellow.dispose();if(ownMat)roadMat.dispose()}};
}
