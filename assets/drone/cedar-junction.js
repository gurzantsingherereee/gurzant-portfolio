// The first satellite town, on actual surveyed dry land connected to East Gardens.
// Grid streets share a single mild slope; approaches meet the inherited pavement.
import * as T from 'three';
import {originalPaverPBR,projectWorldUV} from './road-materials.js';
export const CEDAR_JUNCTION_ZONE=Object.freeze({id:'cedar-junction',name:'Cedar Junction',x:780,z:-1160,minX:610,maxX:930,minZ:-1260,maxZ:-900});
export const CEDAR_ROAD_WIDTH=7.2,CEDAR_SIDEWALK_WIDTH=1.8;
const xs=[630,730,830,910],oldZs=[-1240,-1160,-1080],zs=[...oldZs,-1000,-920],H=CEDAR_ROAD_WIDTH/2,S=CEDAR_SIDEWALK_WIDTH,Z=CEDAR_JUNCTION_ZONE;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),mix=(a,b,t)=>a+(b-a)*t,smooth=t=>{t=clamp(t,0,1);return t*t*(3-2*t)};
// Preserve every delivered initial street ID, order, endpoint and approach.
// Add two south rows and their genuine connecting intersections, never a
// disconnected visual road or a highway crossing at the national gateway.
const horizontal=z=>xs.slice(1).map((x,i)=>({id:'cedar-h-'+z+'-'+x,a:{x:xs[i],z},b:{x,z}}));
const vertical=(x,rows)=>rows.slice(1).map((z,i)=>({id:'cedar-v-'+x+'-'+z,a:{x,z:rows[i]},b:{x,z}}));
export const CEDAR_STREETS=Object.freeze([...oldZs.flatMap(horizontal),...xs.flatMap(x=>vertical(x,oldZs)),{id:'cedar-north-link',a:{x:424,z:-1190},b:{x:630,z:-1240},approach:true},{id:'cedar-south-link',a:{x:424,z:-1130},b:{x:630,z:-1080},approach:true},...zs.slice(3).flatMap(horizontal),...xs.flatMap(x=>vertical(x,zs.slice(2)))]);
export const CEDAR_SOUTH_LANDMARKS=Object.freeze([
 {id:'south-grove',name:'South Grove Gardens',x:680,z:-1040,minX:660,maxX:700,minZ:-1060,maxZ:-1020,northRoad:-1080,southRoad:-1000},
 {id:'south-market',name:'Cedar South Market Arcade',x:780,z:-960,minX:760,maxX:800,minZ:-980,maxZ:-940,northRoad:-1000,southRoad:-920}
]);
export const CEDAR_CIVIC_RESERVES=Object.freeze([{id:'park',minX:660,maxX:700,minZ:-1220,maxZ:-1180},{id:'clinic',minX:760,maxX:800,minZ:-1220,maxZ:-1180},{id:'market',minX:850,maxX:890,minZ:-1140,maxZ:-1100},{id:'station',minX:765,maxX:803,minZ:-1287,maxZ:-1244.6},{id:'bus-stop',minX:874,maxX:880,minZ:-1153,maxZ:-1150},...CEDAR_SOUTH_LANDMARKS]);
export const CEDAR_NEIGHBORHOODS=Object.freeze([
 {id:'cedar-original-centre',name:'Cedar Junction · Old Centre',minX:610,maxX:930,minZ:-1260,maxZ:-1080},
 {id:'cedar-south-grove',name:'Cedar Junction · South Grove',minX:610,maxX:730,minZ:-1080,maxZ:-900},
 {id:'cedar-main-street',name:'Cedar Junction · Main Street',minX:730,maxX:830,minZ:-1080,maxZ:-900},
 {id:'cedar-east-commerce',name:'Cedar Junction · East Commerce',minX:830,maxX:930,minZ:-1080,maxZ:-900}
]);
const columns=[650,670,690,710,750,770,790,810,850,870,890];
const neighborhood=(x,z)=>CEDAR_NEIGHBORHOODS.find(b=>x>=b.minX&&x<=b.maxX&&z>=b.minZ&&z<=b.maxZ)||null;
// Retain the exact 30 original parcels; the new district uses the same
// cardinal frontage setbacks, smaller residential rows, and a coherent
// commercial high street. Park and market reservations exclude model lots.
const oldPlots=[-1225,-1175,-1145,-1095].flatMap((z,j)=>columns.map((x,i)=>({id:`cedar-plot-${j}-${i}`,x,z,yaw:j%2?0:Math.PI,kind:(i+j)%4===0?'retail':(i+j)%5===0?'office':'residential',w:16,d:18,lotX:16,lotZ:18})));
const newRole=(x,row,col)=>x<=710?(x===710&&(row===1||row===2)?'retail':'residential'):x<=810?((row===1||row===2)?(col%3===0?'office':'retail'):(col%3===1?'retail':'residential')):((row===1||row===2)?(col%2?'retail':'office'):(col%2?'residential':'office'));
const southPlots=[-1065,-1015,-985,-935].flatMap((z,row)=>columns.map((x,i)=>({id:`cedar-south-plot-${row}-${i}`,x,z,yaw:row%2?0:Math.PI,kind:newRole(x,row,i),neighborhood:neighborhood(x,z)?.id,w:16,d:18,lotX:16,lotZ:18})));
// Mixed-use mid-block pedestrian mews, ONLY in the seven non-civic blocks.
// No new vehicle routes or competing civic reservations. The old perimeter
// streets remain the sole road graph, and each through-walk meets both sidewalks.
export const CEDAR_REAR_BLOCKS=Object.freeze(zs.slice(1).flatMap((z1,j)=>xs.slice(1).map((x1,i)=>{
 const x0=xs[i],z0=zs[j],mid=(z0+z1)/2;
 return {id:'cedar-mews-'+j+'-'+i,x0,x1,z0,z1,mid,walkZ:mid-6};
})).filter(b=>!CEDAR_CIVIC_RESERVES.some(r=>r.minX<b.x1&&r.maxX>b.x0&&r.minZ<b.z1&&r.maxZ>b.z0)));
const rearPlots=CEDAR_REAR_BLOCKS.flatMap(b=>columns.filter(x=>x>b.x0+13&&x<b.x1-13).map((x,i)=>({id:b.id+'-plot-'+i,x,z:b.mid+6,yaw:Math.PI,kind:i%3===1?'retail':'residential',neighborhood:neighborhood(x,b.mid)?.id,w:16,d:14,lotX:16,lotZ:14,rear:true})));
export const CEDAR_PLOT_CENTRES=Object.freeze([...oldPlots,...southPlots,...rearPlots].filter(p=>!CEDAR_CIVIC_RESERVES.some(b=>p.x+8>b.minX&&p.x-8<b.maxX&&p.z+p.d/2>b.minZ&&p.z-p.d/2<b.maxZ)));
const grade=z=>14.45-.027*(z+1160);
function triangleY(x,z,a,b,c){const ux=b.x-a.x,uz=b.z-a.z,vx=c.x-a.x,vz=c.z-a.z,det=ux*vz-uz*vx;if(Math.abs(det)<1e-8)return null;const px=x-a.x,pz=z-a.z,u=(px*vz-pz*vx)/det,v=(ux*pz-uz*px)/det;return u>=-1e-6&&v>=-1e-6&&u+v<=1.000001?a.y+u*(b.y-a.y)+v*(c.y-a.y):null;}
const gridKey=(x,z)=>Math.floor(x/20)+','+Math.floor(z/20);
function rect(x1,z1,x2,z2,raise=0){const a={x:x1,z:z1,y:grade(z1)+raise},b={x:x2,z:z1,y:grade(z1)+raise},c={x:x1,z:z2,y:grade(z2)+raise},d={x:x2,z:z2,y:grade(z2)+raise};return [[a,c,b],[b,c,d]];}
function geometry(rows){const p=[],uv=[];for(const [a,b,c] of rows){for(const q of (b.z-a.z)*(c.x-a.x)-(b.x-a.x)*(c.z-a.z)>=0?[a,b,c]:[a,c,b]){p.push(q.x,q.y,q.z);uv.push(q.x/4,q.z/4)}}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();g.computeBoundingSphere();return g;}
export function planCedarJunction(base){if(!base?.profile||!base?.sample)return null;const profile=base.profile,roadTris=[],walkTris=[],paint=[],edge=[],fascia=[],grid=new Map(),segmentGrid=new Map(),segments=[];
 const paths=CEDAR_STREETS.map(st=>{const {a,b,approach}=st,dy=base.sample(a.x,a.z)?.y;if(approach&&!Number.isFinite(dy))throw Error('Cedar approach missing existing East Gardens pavement');const points=[],n=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/2);for(let i=0;i<=n;i++){const t=i/n,x=mix(a.x,b.x,t),z=approach?mix(a.z,b.z,smooth(t)):mix(a.z,b.z,t),natural=profile.heightAt(x,z)+.86,y=approach?mix(mix(dy+.004,natural,smooth(t/.24)),grade(z),smooth((t-.50)/.50)):grade(z);points.push({x,z,y,d:i?points[i-1].d+Math.hypot(x-points[i-1].x,z-points[i-1].z):0});}if(approach){
   // Match the actual raised old outer curve and its kerb before clearing
   // the old verge. Use the existing surface envelope across the whole path.
   for(let i=0;i<points.length&&points[i].d<25;i++){const q=points[i],u=points[Math.max(0,i-1)],v=points[Math.min(n,i+1)],l=Math.hypot(v.x-u.x,v.z-u.z),dx=(v.x-u.x)/l,dz=(v.z-u.z)/l;for(let o=-H;o<=H+.001;o+=.4){const old=base.sample(q.x+dz*o,q.z-dx*o);if(old&&old.y+.065>q.y)q.y=old.y+.065;}}
   for(let i=1;i<n;i++)points[i].y=Math.max(points[i].y,points[i-1].y-(points[i].d-points[i-1].d)*.095);
   for(let i=n-1;i>=0;i--)points[i].y=Math.max(points[i].y,points[i+1].y-(points[i+1].d-points[i].d)*.095);
   for(let pass=0;pass<6;pass++){for(let i=1;i<n;i++){const q=points[i],p=points[i-1],m=(q.d-p.d)*.095;q.y=clamp(q.y,p.y-m,p.y+m)}for(let i=n-1;i>0;i--){const q=points[i],p=points[i+1],m=(p.d-q.d)*.095;q.y=clamp(q.y,p.y-m,p.y+m)}}}const sections=points.map((p,i)=>{const u=points[Math.max(0,i-1)],v=points[Math.min(n,i+1)],l=Math.hypot(v.x-u.x,v.z-u.z),dx=(v.x-u.x)/l,dz=(v.z-u.z)/l;const at=o=>({x:p.x+dz*o,z:p.z-dx*o,y:approach?p.y:grade(p.z-dx*o)});return {...p,dx,dz,left:at(H),right:at(-H)};});sections.id=st.id;sections.approach=!!approach;return sections;});
 const maxGrade=Math.max(...paths.flatMap(p=>p.slice(1).map((q,i)=>Math.abs(q.y-p[i].y)/(q.d-p[i].d))));if(maxGrade>.1051)return null;
 const add=(arr,tri,kind)=>{arr.push(tri);if(!kind)return;const minX=Math.min(...tri.map(p=>p.x)),maxX=Math.max(...tri.map(p=>p.x)),minZ=Math.min(...tri.map(p=>p.z)),maxZ=Math.max(...tri.map(p=>p.z));for(let x=Math.floor(minX/20);x<=Math.floor(maxX/20);x++)for(let z=Math.floor(minZ/20);z<=Math.floor(maxZ/20);z++){const k=x+','+z;if(!grid.has(k))grid.set(k,[]);grid.get(k).push({tri,kind});}};
 function off(p,o,raise=0,approach=false){const z=p.z-p.dx*o,x=p.x+p.dz*o;return{x,z,y:(approach?p.y:grade(z))+raise};}
 function strip(a,b,lo,hi,raise,arr,kind,approach){const ar=off(a,lo,raise,approach),al=off(a,hi,raise,approach),br=off(b,lo,raise,approach),bl=off(b,hi,raise,approach);add(arr,[al,bl,ar],kind);add(arr,[ar,bl,br],kind);}
 function sub(a,b,d){const t=(d-a.d)/(b.d-a.d),dx=mix(a.dx,b.dx,t),dz=mix(a.dz,b.dz,t),l=Math.hypot(dx,dz);return {x:mix(a.x,b.x,t),z:mix(a.z,b.z,t),y:mix(a.y,b.y,t),d,dx:dx/l,dz:dz/l};}
 for(const p of paths){const end=p.at(-1).d;for(let i=1;i<p.length;i++){const a=p[i-1],b=p[i],mid=(a.d+b.d)/2,row={a,b,id:p.id};segments.push(row);for(let x=Math.floor((Math.min(a.x,b.x)-60)/20);x<=Math.floor((Math.max(a.x,b.x)+60)/20);x++)for(let z=Math.floor((Math.min(a.z,b.z)-60)/20);z<=Math.floor((Math.max(a.z,b.z)+60)/20);z++){const k=x+','+z;if(!segmentGrid.has(k))segmentGrid.set(k,[]);segmentGrid.get(k).push(row);}if(profile.waterAt(a.x,a.z,H+S+.8))return null;
   // Exact junction cutback: no overlapping coplanar asphalt or raised
   // pavement across traffic. The shared square apron fills the cutback.
   const lo=Math.max(a.d,p.approach?0:H),hi=Math.min(b.d,end-H+(p.approach?.35:0));if(hi>lo){strip(sub(a,b,lo),sub(a,b,hi),-H,H,0,roadTris,'road',p.approach);}
   const wlo=Math.max(a.d,p.approach?18:H+S),whi=Math.min(b.d,end-H-S+(p.approach?.20:0));if(whi>wlo){const u=sub(a,b,wlo),v=sub(a,b,whi);for(const side of [-1,1]){strip(u,v,Math.min(H*side,(H+S)*side),Math.max(H*side,(H+S)*side),.10,walkTris,'sidewalk',p.approach);const q=off(u,H*side,.10,p.approach),r=off(v,H*side,.10,p.approach);fascia.push([q,r,{...q,y:q.y-.1}],[{...q,y:q.y-.1},r,{...r,y:r.y-.1}]);strip(u,v,side*3.25-.05,side*3.25+.05,.014,edge,null,p.approach);}if(Math.floor(mid/4)%2===0)strip(u,v,-.06,.06,.012,paint,null,p.approach);}
 }}
 // Junction surface and connecting corners. Shared plane prevents any vertical
 // seams at the four-way intersections; open crossings have no raised kerb.
 for(const x of xs)for(const z of zs){for(const t of rect(x-H,z-H,x+H,z+H))add(roadTris,t,'road');for(const sx of [-1,1])for(const sz of [-1,1]){const x1=x+sx*H,x2=x+sx*(H+S),z1=z+sz*H,z2=z+sz*(H+S);for(const t of rect(Math.min(x1,x2),Math.min(z1,z2),Math.max(x1,x2),Math.max(z1,z2),.10))add(walkTris,t,'sidewalk');}}
 // Paved pedestrian-only mid-block connector with gentle transitions to
 // both raised roadside sidewalks. Its actual mesh feeds the same sampler
 // and surface profile, not a decorative or invisible path.
 for(const b of CEDAR_REAR_BLOCKS){
  const x0=b.x0+H+S,x1=b.x1-H-S,z0=b.walkZ-1.6,z1=b.walkZ+1.6,n=Math.ceil((x1-x0)/1.25);
  const at=(x,z)=>({x,z,y:grade(z)-.49+.59*Math.max(0,1-Math.min(x-x0,x1-x)/5)});
  for(let i=0;i<n;i++){const a=mix(x0,x1,i/n),c=mix(x0,x1,(i+1)/n),u=at(a,z0),v=at(c,z0),w=at(a,z1),q=at(c,z1);for(const t of [[u,w,v],[v,w,q]])add(walkTris,t,'sidewalk');}
 }
 const localSample=(x,z,wantSide=true)=>{let best=null;for(const {tri,kind} of grid.get(gridKey(x,z))||[]){if(!wantSide&&kind!=='road')continue;const y=triangleY(x,z,...tri);if(y!==null&&(!best||y>best.y))best={y,kind,material:kind==='road'?'asphalt':'paving',route:'cedar-junction'}}return best;};
 function closest(x,z,margin=60){let best=null;for(const {a,b,id} of segmentGrid.get(gridKey(x,z))||[]){if(x<Math.min(a.x,b.x)-margin||x>Math.max(a.x,b.x)+margin||z<Math.min(a.z,b.z)-margin||z>Math.max(a.z,b.z)+margin)continue;const dx=b.x-a.x,dz=b.z-a.z,l2=dx*dx+dz*dz,t=clamp(((x-a.x)*dx+(z-a.z)*dz)/l2,0,1),px=a.x+dx*t,pz=a.z+dz*t,distance=Math.hypot(x-px,z-pz);if(distance<=margin&&(!best||distance<best.distance))best={x:px,z:pz,y:mix(a.y,b.y,t),dx:dx/Math.sqrt(l2),dz:dz/Math.sqrt(l2),distance,id};}return best;}
 const localRoadNear=(x,z,m=0)=>!!closest(x,z,H+S+m),developmentNear=(x,z,m=0)=>x>=Z.minX-m&&x<=Z.maxX+m&&z>=Z.minZ-m&&z<=Z.maxZ+m;
 function heightAt(x,z){const orig=profile.heightAt(x,z);if(x<464||x>950||z<-1290||z>-870||profile.waterAt(x,z))return orig;const bx=Math.min(x-Z.minX,Z.maxX-x),bz=Math.min(z-Z.minZ,Z.maxZ-z),blend=smooth((Math.min(bx,bz)+20)/20);if(blend>.999)return grade(z)-.55;let target=mix(orig,grade(z)-.55,blend);const q=closest(x,z,48);if(q){const roadCut=mix(orig,q.y-.55,1-smooth((q.distance-23)/18));target=mix(target,roadCut,1-smooth((q.distance-23)/18));}return x<485?mix(orig,target,smooth((x-464)/21)):target;}
 function sample(x,z){const a=base.sample(x,z),b=localSample(x,z);return !a?b:!b?a:b.y>=a.y?b:a;}
 const extension={...profile,capitalDevelopmentZones:[...(profile.capitalDevelopmentZones||[]),Z],heightAt,roadAt(x,z,opts){const q=localSample(x,z,false);return q||profile.roadAt?.(x,z,opts)||null;},surfaceAt(x,z,opts={}){const q=sample(x,z);if(q&&(!Number.isFinite(opts.priorY)||Math.abs(q.y-opts.priorY)<.75))return q;const old=profile.surfaceAt?.(x,z,opts);if(old&&old.kind!=='ground')return old;return !profile.waterAt(x,z,opts.radius||0)?{y:heightAt(x,z),kind:'ground',material:'grass'}:null;},continentSample(x,z){const q=profile.continentSample(x,z);return {...q,height:heightAt(x,z)};},capitalDevelopmentNear:(x,z,m=0)=>developmentNear(x,z,m)||localRoadNear(x,z,m+3)||!!profile.capitalDevelopmentNear?.(x,z,m),continentalRoadNear:(x,z,m=0)=>localRoadNear(x,z,m)||!!profile.continentalRoadNear?.(x,z,m),groundMaterialAt(x,z){return localSample(x,z)?.material||profile.groundMaterialAt?.(x,z)||'grass'},placeFlight(p,clearance=2.6){const q=profile.placeFlight(p,clearance),floor=Math.max(heightAt(p.x,p.z)+clearance,(localSample(p.x,p.z)?.y??-Infinity)+clearance);const y=Math.max(q.y,floor);return{...q,y,height:Math.max(q.height??q.y,floor)}}};
 function nearestRoad(p){const q=closest(p.x,p.z,12);if(!q)return base.nearestRoad?.(p)||null;const side=(p.x-q.x)*q.dz-(p.z-q.z)*q.dx>=0?1:-1,x=q.x+q.dz*H*.5*side,z=q.z-q.dx*H*.5*side;return {...q,x,z,yaw:Math.atan2(-q.dx,-q.dz)+(side===1?0:Math.PI),distance:Math.hypot(p.x-x,p.z-z),road:q.id,lane:{road:{kind:'collector'}}};}
 const plots=CEDAR_PLOT_CENTRES.map(p=>({...p,y:Math.max(heightAt(p.x,p.z-p.d/2),heightAt(p.x,p.z+p.d/2)),bounds:{id:p.id,minX:p.x-8,maxX:p.x+8,minZ:p.z-p.d/2,maxZ:p.z+p.d/2,minY:heightAt(p.x,p.z-p.d/2),maxY:heightAt(p.x,p.z-p.d/2)+20},scale:1}));
 return {profile:extension,paths,mapPaths:paths,aprons:xs.flatMap(x=>zs.map(z=>({x,z,y:grade(z),radius:H}))),plots,localSample,sample,nearestRoad,localRoadNear,roadNear:(x,z,m=0)=>localRoadNear(x,z,m)||!!base.roadNear?.(x,z,m),developmentNear,zoneAt:(x,z)=>developmentNear(x,z)?Z:null,neighborhoodAt:neighborhood,nearObstacles:()=>[],roadTris,walkTris,paint,edge,fascia,maxGrade,stats:{paths:paths.length,connections:2,intersections:xs.length*zs.length,plots:plots.length,originalPlots:plots.filter(p=>p.id.startsWith('cedar-plot-')).length,southPlots:plots.filter(p=>p.id.startsWith('cedar-south-plot-')).length,rearPlots:plots.filter(p=>p.rear).length,rearWalks:CEDAR_REAR_BLOCKS.length,roadLength:paths.reduce((s,p)=>s+p.at(-1).d,0),maxGrade,physicalTriangles:roadTris.length+walkTris.length}};
}
export function createCedarJunction(scene,{base,material=null}={}){const plan=planCedarJunction(base);if(!plan)return null;const root=new T.Group();root.name='AIR Cedar Junction connected regional town roads';scene.add(root);const source=material?.isMaterial?material:material?.material?.isMaterial?material.material:null,road=source||new T.MeshStandardMaterial({color:0x3d3b39,roughness:.9}),paver=originalPaverPBR(),paving=new T.MeshStandardMaterial({color:0xd0c9bd,map:paver.map,normalMap:paver.normal,roughnessMap:paver.arm,aoMap:paver.arm,roughness:.94,metalness:0}),white=new T.MeshStandardMaterial({color:0xe9e3d4,roughness:1}),gold=new T.MeshStandardMaterial({color:0xd4b65c,roughness:1}),kerb=new T.MeshStandardMaterial({color:0x8d887d,roughness:1,side:T.DoubleSide});function add(rows,m,name,flag){const q=new T.Mesh(geometry(rows),m);q.name=name;q.receiveShadow=true;if(flag)q.userData[flag]=true;root.add(q);return q;}const mesh=add(plan.roadTris,road,'Cedar Junction actual two-way asphalt and intersections','trafficRoadSurface'),walkMesh=add(plan.walkTris,paving,'Cedar Junction physical raised pedestrian pavement','trafficSidewalkSurface');projectWorldUV(walkMesh.geometry,1.6);add(plan.edge,white,'Cedar Junction road edge markings');add(plan.paint,gold,'Cedar Junction centre markings');add(plan.fascia,kerb,'Cedar Junction continuous curb fascia');return {...plan,root,mesh,walkMesh,stats:{...plan.stats,draws:root.children.length},dispose(){root.removeFromParent();root.traverse(o=>o.geometry?.dispose());for(const m of [paving,white,gold,kerb])m.dispose();if(!source)road.dispose();Object.values(paver).forEach(t=>t.dispose());}};}
