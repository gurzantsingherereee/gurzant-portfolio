// Render-only capital HLOD. The physical roads, metro, lamps, terrain and
// colliders stay in their authored objects; only distant visual submission
// changes. Regional roads and vegetation are never part of these proxies.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {organicRoadRibbon,organicSample,organicRoadWidth} from './planning/organic-roads.js';
import {MOUNTAIN_PLAY_BOUNDS} from './planning/mountain-geography.js';
import {LAMP_BOUNDS} from './organic-placement.js';
import {METRO_LOOP,METRO_SUPPORTS,METRO_STATIONS,METRO_SURFACE} from './metro-network.js';
import {roadRibbon} from './road-ribbon.js';

export const CAPITAL_FAR_ENTER=360,CAPITAL_FAR_EXIT=285;
export function outsideCapitalDistance(s){
 return Math.hypot(Math.max(MOUNTAIN_PLAY_BOUNDS.minX-s.x,0,s.x-MOUNTAIN_PLAY_BOUNDS.maxX),Math.max(MOUNTAIN_PLAY_BOUNDS.minZ-s.z,0,s.z-MOUNTAIN_PLAY_BOUNDS.maxZ));
}
export function farCapitalWanted(s,previous=false){
 if(!Number.isFinite(s?.x)||!Number.isFinite(s?.z))return false;
 return outsideCapitalDistance(s)>(previous?CAPITAL_FAR_EXIT:CAPITAL_FAR_ENTER);
}
function simplified(points,tolerance=.42){
 if(points.length<3)return points.slice();
 const keep=new Uint8Array(points.length);keep[0]=keep[keep.length-1]=1;
 const stack=[[0,points.length-1]];
 while(stack.length){
  const [i,j]=stack.pop(),a=points[i],b=points[j],dx=b.x-a.x,dy=(b.y??0)-(a.y??0),dz=b.z-a.z,length=dx*dx+dy*dy+dz*dz;let best=tolerance,k=-1;
  for(let n=i+1;n<j;n++){
   const p=points[n],u=length?Math.max(0,Math.min(1,((p.x-a.x)*dx+((p.y??0)-(a.y??0))*dy+(p.z-a.z)*dz)/length)):0;
   const error=Math.max(Math.hypot(p.x-a.x-u*dx,(p.y??0)-(a.y??0)-u*dy,p.z-a.z-u*dz),Math.abs((p.width??0)-(a.width??0)-u*((b.width??0)-(a.width??0)))*.9);
   if(error>best){best=error;k=n;}
  }
  if(k>=0){keep[k]=1;stack.push([i,k],[k,j]);}
 }
 return points.filter((_,i)=>keep[i]);
}
function pathFor(points){
 const cumulative=[0];for(let i=1;i<points.length;i++)cumulative.push(cumulative.at(-1)+Math.hypot(points[i].x-points[i-1].x,points[i].z-points[i-1].z,(points[i].y??0)-(points[i-1].y??0)));
 return {points,cumulative,length:cumulative.at(-1)};
}
function simplifiedRoad(r,from,to){
 const points=[organicSample(r,from)];for(let i=1;i<r.path.points.length-1;i++){const d=r.path.cumulative[i];if(d>from+.001&&d<to-.001)points.push({...r.path.points[i],width:organicRoadWidth(r,d)});}
 points.push(organicSample(r,to));
 const reduced=simplified(points,.24),path=pathFor(reduced);
 return {...r,path,widthSamples:reduced.map(p=>p.width)};
}
function mergedMesh(root,name,geometries,material){
 const valid=geometries.filter(Boolean);if(!valid.length)return null;
 // Normalize indexed/nonindexed source road and box meshes without modifying
 // any of the physical source geometry.
 const non=valid.map(g=>g.index?g.toNonIndexed():g);
 const geo=mergeGeometries(non,false);
 for(const g of valid)g.dispose();for(const g of non)if(!valid.includes(g))g.dispose();
 if(!geo)return null;
 const mesh=new T.Mesh(geo,material);mesh.name=name;mesh.castShadow=false;mesh.receiveShadow=false;root.add(mesh);return mesh;
}
function box(x,y,z,w,h,d,yaw=0){const g=new T.BoxGeometry(w,h,d);g.rotateY(yaw);g.translate(x,y,z);return g;}
function roadProxy(root,roadGraph,transport,mat,pierMat){
 const routes=new Map(roadGraph.roads.map((r,i)=>[r.id,{r,i}])),parts=[],piers=[];
 for(const span of [...transport.stats.roadSegments,...(transport.stats.scenicSegments||[])]){
  const q=routes.get(span.id);if(!q)continue;const r=simplifiedRoad(q.r,span.from,span.to);
  if(r.path.length<.01)continue;
  const raise=/^existing-downtown-main-/.test(r.id)?.005:.003+q.i*.00012;
  parts.push(organicRoadRibbon(r,0,r.path.length,{raise,depth:span.deck?(r.id.includes('river-bridge')?.30:.58):0}));
 }
 for(const p of transport.stats.supportPoints||[])piers.push(box(p.x,p.ground+p.height*.5,p.z,1.45,p.height,1.45));
 return [mergedMesh(root,'Distant surveyed road surfaces',parts,mat),mergedMesh(root,'Distant surveyed road supports',piers,pierMat)].filter(Boolean);
}
function metroProxy(root,concrete,ballast,roof){
 const loop=pathFor(simplified(METRO_LOOP.points,.28)),h=METRO_SURFACE;
 const deck=[roadRibbon(loop,7.4,0,h-.16,.62)],beds=[roadRibbon(loop,6.78,0,h-.13,0)],stations=[];
 for(const support of METRO_SUPPORTS){
  for(const f of support.feet){const base=f.y??0,top=h-.70,w=support.kind==='water-column'?1.35:support.kind==='portal'?1.24:1.08;deck.push(box(f.x,(base+top)/2,f.z,w,top-base,w));}
  // Existing support feet for portal/cantilever determine exact beam span.
  const a=support.feet[0],b=support.feet.at(-1),dx=b.x-a.x,dz=b.z-a.z,w=Math.hypot(dx,dz)+1.3;
  if(w>2)deck.push(box((a.x+b.x)/2,h-.82,(a.z+b.z)/2,w,.35,1.3,Math.atan2(-dz,dx)));
 }
 for(const s of METRO_STATIONS){
  const yaw=Math.atan2(s.dx,s.dz),side=s.side||1;
  deck.push(box(s.x+s.dz*side*4.65,h+.10,s.z-s.dx*side*4.65,2.7,.22,14,yaw));
  stations.push(box(s.x+s.dz*side*4.65,h+2.64,s.z-s.dx*side*4.65,2.8,.22,14,yaw));
 }
 return [mergedMesh(root,'Distant continuous metro slab and real supports',deck,concrete),mergedMesh(root,'Distant metro track bed',beds,ballast),mergedMesh(root,'Distant metro station roofs',stations,roof)].filter(Boolean);
}
function lampProxy(root,placements,metal,glass){
 if(!placements.length)return [];
 // One batch per component; original surveyed locations and head heights.
 const pole=new T.CylinderGeometry(.061,.148,LAMP_BOUNDS.headY-.08,5),head=new T.BoxGeometry(LAMP_BOUNDS.w,.16,LAMP_BOUNDS.d);
 const poles=new T.InstancedMesh(pole,metal,placements.length),heads=new T.InstancedMesh(head,glass,placements.length);
 poles.name='Distant surveyed lamp poles';heads.name='Distant surveyed lamp heads';
 const m=new T.Matrix4(),v=new T.Vector3(),q=new T.Quaternion(),axis=new T.Vector3(0,1,0),s=new T.Vector3(1,1,1);
 for(let i=0;i<placements.length;i++){const p=placements[i],y=p.y||0;q.setFromAxisAngle(axis,p.yaw||0);poles.setMatrixAt(i,m.compose(v.set(p.x,y+(LAMP_BOUNDS.headY-.08)/2,p.z),q,s));heads.setMatrixAt(i,m.compose(v.set(p.x,y+LAMP_BOUNDS.headY,p.z),q,s));}
 for(const o of [poles,heads]){o.instanceMatrix.needsUpdate=true;o.computeBoundingSphere();root.add(o);}
 return [poles,heads];
}
export function createFarCapitalRender(scene,{roadGraph,transport,metroRoot,lamps,treeCrowns=null}={}){
 const root=new T.Group();root.name='AIR far capital measured visual proxies';root.visible=false;scene.add(root);
 const stats={active:false,triangles:0,draws:0,switches:0,roadMeshes:0,metroMeshes:0,lampMeshes:0};
 let closed=false,built=false,originalVisibility=null,originalCrown=null,farCrown=null,materials=[];
 function meshMat(color){const m=new T.MeshStandardMaterial({color,roughness:.9,metalness:0});materials.push(m);return m;}
 function build(){
  if(built)return;built=true;
  const asphalt=meshMat('#575b5c'),concrete=meshMat('#a9aa9f'),ballast=meshMat('#545e60'),roof=meshMat('#688b91'),metal=meshMat('#40545a'),glass=meshMat('#ffe5b4');
  const roadMeshes=roadProxy(root,roadGraph,transport,asphalt,concrete),metroMeshes=metroProxy(root,concrete,ballast,roof),lampMeshes=lampProxy(root,lamps?.placements||[],metal,glass);
  stats.roadMeshes=roadMeshes.length;stats.metroMeshes=metroMeshes.length;stats.lampMeshes=lampMeshes.length;
  root.traverse(o=>{if(o.isMesh){stats.draws++;stats.triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3*(o.isInstancedMesh?o.count:1);}});
  // Distant crown preserves all original three irregular crown lobes and
  // instance transforms; only their subdivision drops from 80 to 20 faces.
  if(treeCrowns){
   originalCrown=treeCrowns.geometry;
   const rows=[[-.46,.06,.1,1.1,.82,.93],[.36,.13,-.4,1.12,.91,.92],[.15,.32,.48,1,.82,1]],gs=rows.map(([x,y,z,sx,sy,sz])=>{const g=new T.IcosahedronGeometry(1,0);g.scale(sx,sy,sz);g.translate(x,y,z);return g;});
   farCrown=mergeGeometries(gs);for(const g of gs)g.dispose();
  }
 }
 function setActive(active){
  if(closed||!!active===stats.active)return;
  if(active){
   build();const objects=[transport.group,metroRoot,lamps?.root].filter(Boolean);
   originalVisibility=objects.map(o=>[o,o.visible]);for(const o of objects)o.visible=false;
   if(treeCrowns&&farCrown){treeCrowns.geometry=farCrown;treeCrowns.computeBoundingSphere();}
   root.visible=true;
  }else{
   root.visible=false;for(const [o,v] of originalVisibility||[])o.visible=v;originalVisibility=null;
   if(treeCrowns&&originalCrown){treeCrowns.geometry=originalCrown;treeCrowns.computeBoundingSphere();}
  }
  stats.active=!!active;stats.switches++;
 }
 return {root,stats,setActive,dispose(){if(closed)return;setActive(false);closed=true;root.removeFromParent();root.traverse(o=>{if(o.isMesh){o.geometry.dispose();if(o.isInstancedMesh)o.dispose();}});farCrown?.dispose();for(const m of materials)m.dispose();materials=[];}};
}
