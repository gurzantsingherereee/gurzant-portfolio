// AIR original surveyed forest vegetation. World-metre botanical prototypes,
// shared instanced batches, alpha-tested leaf/needle geometry, and bounded
// near/mid/far LOD. No changes to road, terrain, collision or city greenery.
import * as T from 'three';
import {createForestAtlas,foliageUV,FOLIAGE_TILE,FOREST_TEXTURE_BYTES,FOREST_TEXTURE_MIP_BYTES,FOREST_BARK_BYTES,createForestBark,rng} from './forest-foliage.js';
const PI=Math.PI,UP=new T.Vector3(0,1,0),V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const BARK=new T.Color('#a07d5a');
export const FOREST_PLANT_DIMENSIONS=Object.freeze({
 pine:{height:13,radius:3.3},fir:{height:15,radius:3.45},broadleaf:{height:11,radius:4.1},fern:{height:.85,radius:.73},shrub:{height:1.35,radius:.93}
});
export const FOREST_BUDGETS=Object.freeze({
 low:{nearRadius:22,near:18,midRadius:64,mid:50,farRadius:340,far:380,underRadius:24,under:46,shadow:false},
 medium:{nearRadius:34,near:32,midRadius:96,mid:100,farRadius:470,far:560,underRadius:43,under:88,shadow:true},
 high:{nearRadius:47,near:46,midRadius:142,mid:156,farRadius:650,far:850,underRadius:60,under:132,shadow:true}
});
const treeKinds=['pine','fir','broadleaf'],underKinds=['fern','shrub'];
const allKinds=[...treeKinds,...underKinds],aliases={conifer:'pine',spruce:'fir',deodar:'fir',cedar:'pine',oak:'broadleaf',deciduous:'broadleaf',tree:'broadleaf',bush:'shrub'};
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
function hash(str){let x=2166136261;for(const c of String(str)){x^=c.charCodeAt(0);x=Math.imul(x,16777619);}return x>>>0;}
function build(){
 const positions=[],normals=[],colors=[],uvs=[];
 return{tri(a,b,c,uvA=[0,0],uvB=[0,0],uvC=[0,0],tints=null,ns=null){
  const normal=b.clone().sub(a).cross(c.clone().sub(a)).normalize();if(normal.lengthSq()<.5)return;
  const ps=[a,b,c],uv=[uvA,uvB,uvC];for(let i=0;i<3;i++){const p=ps[i],n=ns?.[i]||normal,t=tints?.[i]||[1,1,1];positions.push(p.x,p.y,p.z);normals.push(n.x,n.y,n.z);colors.push(...t);uvs.push(...uv[i]);}
 },finish(name){
  const g=new T.BufferGeometry();g.name=name;
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setAttribute('uv',new T.Float32BufferAttribute(uvs,2));g.computeBoundingBox();g.computeBoundingSphere();return g;
 }};
}
function tube(out,a,b,r0,r1,sides=6,seed=0){
 const d=b.clone().sub(a);if(d.lengthSq()<1e-7)return;const length=d.length(),v0=(a.y+a.x*.4+a.z*.4)*.65,v1=v0+length*.65;d.normalize();
 const u=(Math.abs(d.y)>.91?V(1,0,0):UP.clone()).cross(d).normalize(),v=d.clone().cross(u).normalize();
 const cols=[],norm=[],aa=[],bb=[];
 for(let i=0;i<sides;i++){
  const angle=2*PI*i/sides,n=u.clone().multiplyScalar(Math.cos(angle)).addScaledVector(v,Math.sin(angle));norm.push(n);aa.push(a.clone().addScaledVector(n,r0));bb.push(b.clone().addScaledVector(n,r1));
  const f=.79+.26*(.5+.5*Math.sin(i*9.13+seed*3.2)),base=BARK.clone().multiplyScalar(f);cols.push([base.r,base.g,base.b]);
 }
 for(let i=0;i<sides;i++){
  const j=(i+1)%sides;out.tri(aa[i],aa[j],bb[j],[i/sides,v0],[(i+1)/sides,v0],[(i+1)/sides,v1],[cols[i],cols[j],cols[j]],[norm[i],norm[j],norm[j]]);
  out.tri(aa[i],bb[j],bb[i],[i/sides,v0],[(i+1)/sides,v1],[i/sides,v1],[cols[i],cols[j],cols[i]],[norm[i],norm[j],norm[i]]);
 }
}
function branchCard(out,a,b,side,width,tile,{segments=2,curve=.08,taper=.35,shade=1}={}){
 side=side.clone().normalize();const length=a.distanceTo(b);
 const tints=[shade,shade,shade],pts=[];
 for(let i=0;i<=segments;i++){
  const t=i/segments,center=a.clone().lerp(b,t).addScaledVector(UP,curve*Math.sin(PI*t)*length),wid=width*(.68+.32*Math.sin(PI*t))*(1-taper*t)*.5;
  pts.push([center.clone().addScaledVector(side,-wid),center.clone().addScaledVector(side,wid)]);
 }
 for(let i=0;i<segments;i++){
  const l=i/segments,r=(i+1)/segments,lo0=foliageUV(tile,l,0),lo1=foliageUV(tile,l,1),hi0=foliageUV(tile,r,0),hi1=foliageUV(tile,r,1);
  out.tri(pts[i][0],pts[i+1][0],pts[i+1][1],lo0,hi0,hi1,[tints,tints,tints]);
  out.tri(pts[i][0],pts[i+1][1],pts[i][1],lo0,hi1,lo1,[tints,tints,tints]);
 }
}
function makeConifer(kind,lod,rich=false){
 const {height:H,radius:R}=FOREST_PLANT_DIMENSIONS[kind],fir=kind==='fir',near=lod==='near',r=rng(fir?9912:3247),wood=build(),foliage=build();
 const trunk=(t)=>V(.15*Math.sin(3.7*t)*t,H*t,.12*Math.sin(5.2*t)*t);
 const radius=t=>.26*(1-t)**.8+.018,segments=near?9:5;
 for(let i=0;i<segments;i++){const t=i/segments,tt=(i+1)/segments;tube(wood,trunk(t),trunk(tt),radius(t),radius(tt),near?7:5,i);}
 // Pine carries a higher clear trunk and open tiered crown; fir starts lower
 // and hangs its denser sprays. No cone/ellipsoid mesh substitutes for leaves.
 const tiers=near?(fir?12:11):(fir?9:8),arms=near?5:4,start=fir?.14:.16;
 for(let j=0;j<tiers;j++){
  const q=j/(tiers-1),t=start+q*(.955-start),middle=trunk(t),spread=R*(.15+.85*(1-q)**.71)*(fir?1:Math.min(1,.67+q*2.5));
  for(let k=0;k<arms;k++){
   const yaw=k*2*PI/arms+j*2.37+(r()-.5)*.45,rad=V(Math.cos(yaw),0,Math.sin(yaw)),tangent=V(-Math.sin(yaw),0,Math.cos(yaw)),len=spread*(.69+r()*.36);
   const bend=middle.clone().addScaledVector(rad,len*.45).addScaledVector(UP,-len*(fir?.12:.045)),tip=middle.clone().addScaledVector(rad,len).addScaledVector(UP,len*(fir?-.045:.065)+(r()-.5)*.16);
   const thick=(fir?.074:.068)*(1-q*.80)*(near?1.0:.9);
   if(near){tube(wood,middle,bend,thick,thick*.48,4,j+k);tube(wood,bend,tip,thick*.48,.012,4,k+j);}
   // Mid-range twig silhouettes are in the needle map; no extra woody rib.
   else if(j%3===0)tube(wood,middle,tip,thick*.5,.008,3,j+k);
   const a=middle.clone().lerp(bend,.34).addScaledVector(UP,.03),b=tip.clone().addScaledVector(rad,len*.13).addScaledVector(UP,.03+len*.05);
   const width=((fir?.93:.91)*len+.25-(q*.04))*(rich?1.12:1),shade=.88+r()*.25;
   const s1=tangent.clone().multiplyScalar(rich?.92:.67).addScaledVector(UP,(rich?.30:.75)+(r()-.5)*.38);
   const s2=tangent.clone().multiplyScalar(near?.42:.50).addScaledVector(UP,near?.91:.86);
   branchCard(foliage,a,b,s1,width,FOLIAGE_TILE.needle,{segments:near?2:1,curve:fir?.015:.055,shade});
   branchCard(foliage,a.clone().addScaledVector(rad,len*.12),b,s2,width*.80,FOLIAGE_TILE.needle,{segments:near?2:1,curve:.04,shade:shade*.91});
   if(near){
    const end=bend.clone().addScaledVector(rad,len*.41).addScaledVector(tangent,len*.24*(k%2?1:-1)).addScaledVector(UP,len*.34);
    branchCard(foliage,bend,end,tangent.clone().multiplyScalar(.65).addScaledVector(UP,.68),width*.80,FOLIAGE_TILE.needle,{segments:1,curve:.055,shade:shade*1.03});
    const droop=bend.clone().addScaledVector(rad,len*.30).addScaledVector(tangent,len*(k%2?.27:-.27)).addScaledVector(UP,-len*.31);
    branchCard(foliage,bend.clone().addScaledVector(UP,.08),droop,tangent.clone().multiplyScalar(.32).addScaledVector(UP,.93),width*.69,FOLIAGE_TILE.needle,{segments:1,curve:.025,shade:shade*.96});
   }else {
    const c=bend.clone().addScaledVector(rad,len*.30).addScaledVector(UP,len*.31);branchCard(foliage,bend,c,tangent.clone().multiplyScalar(.40).addScaledVector(UP,.90),width*.78,FOLIAGE_TILE.needle,{segments:1,shade:shade*.94});
   }
  }
 }
 // Naturally taper the leading shoot rather than finish with a flat crown.
 for(let j=0;j<5;j++){const angle=j*2*PI/5,rad=V(Math.cos(angle),.65,Math.sin(angle)),a=trunk(.91),b=a.clone().addScaledVector(rad,.75);branchCard(foliage,a,b,V(-Math.sin(angle),.35,Math.cos(angle)),.49,FOLIAGE_TILE.needle,{segments:1,shade:1.02});}
 return{wood:wood.finish(kind+' '+lod+' tapered woody branches'),leaf:foliage.finish(kind+' '+lod+' needle sprays')};
}
function makeBroadleaf(lod,rich=false){
 const {height:H,radius:R}=FOREST_PLANT_DIMENSIONS.broadleaf,near=lod==='near',r=rng(6581),wood=build(),foliage=build();
 const trunk=t=>V(.32*Math.sin(3*t)*t,H*t,.14*Math.sin(4.1*t)*t),stages=near?7:4;
 for(let i=0;i<stages;i++){const t=i/stages*.73,tt=(i+1)/stages*.73;tube(wood,trunk(t),trunk(tt),.38*(1-t)**1.9+.035,.38*(1-tt)**1.9+.035,near?8:6,i);}
 const arms=near?9:6;
 for(let j=0;j<arms;j++){
  const a=2*PI*j/arms+(j%2)*.31,rad=V(Math.cos(a),0,Math.sin(a)),s=V(-Math.sin(a),0,Math.cos(a)),start=trunk(.44+r()*.21),ext=R*(.51+r()*.36)*(j<2?.85:1),tip=start.clone().addScaledVector(rad,ext).addScaledVector(UP,1.7+r()*1.05);
  tube(wood,start,tip,.10+r()*.045,.025,near?6:4,j);
  const shoots=near?4:3;
  for(let k=0;k<shoots;k++){
   const c=tip.clone().addScaledVector(s,(k-(shoots-1)*.5)*.70).addScaledVector(rad,(r()-.5)*1.0).addScaledVector(UP,.23+r()*.80);
   if(near)tube(wood,tip,c,.035,.009,4,k);
   const angles=near?5:3;
   for(let f=0;f<angles;f++){
    const ang=(a+f*2*PI/angles+(r()-.5)*.7),d=V(Math.cos(ang),.13+r()*.45,Math.sin(ang)),end=c.clone().addScaledVector(d,1.0+r()*.59);
    branchCard(foliage,c,end,V(-Math.sin(ang),.38+(f%2)*.62,Math.cos(ang)),(1.38+r()*.65)*(rich?1.13:1),FOLIAGE_TILE.leaf,{segments:near?2:1,curve:.07,shade:.87+r()*.25});
   }
  }
 }
 // Loose upper-crown shoots leave gaps and dappled light through the canopy.
 for(let j=0;j<(near?14:8);j++){
  const a=r()*2*PI,l=r()*R*.6,c=V(Math.cos(a)*l,H*(.76+r()*.12),Math.sin(a)*l),end=c.clone().addScaledVector(V(Math.cos(a+.6),.18+r()*.4,Math.sin(a+.6)),1.35);
  branchCard(foliage,c,end,V(-Math.sin(a),.45,Math.cos(a)),1.5+r()*.49,FOLIAGE_TILE.leaf,{segments:near?2:1,shade:.88+r()*.14});
 }
 return{wood:wood.finish('broadleaf '+lod+' spreading stem'),leaf:foliage.finish('broadleaf '+lod+' separate broadleaf sprays')};
}
function plane(out,a,b,c,d,tile,shade=1){
 const t=[shade,shade,shade],q=[foliageUV(tile,0,0),foliageUV(tile,1,0),foliageUV(tile,1,1),foliageUV(tile,0,1)];
 out.tri(a,b,c,q[0],q[1],q[2],[t,t,t]);out.tri(a,c,d,q[0],q[2],q[3],[t,t,t]);
}
function makeFar(kind,aerial=false,rich=false){
 const {height:H,radius:R}=FOREST_PLANT_DIMENSIONS[kind],sprite=FOLIAGE_TILE[kind],top=kind==='broadleaf'?FOLIAGE_TILE.topLeaf:FOLIAGE_TILE.topNeedle,out=build();
 if(!aerial){
  // A cylindrical, camera-facing single cutout removes the intersecting
  // planes and side-on black outlines visible along roads and across lakes.
  plane(out,V(-R,0,0),V(R,0,0),V(R,H,0),V(-R,H,0),sprite,1);
 }else{
  // Drone-overhead mode uses vertically crossed silhouettes plus spaced
  // inclined leafy crowns; low side-on views never see these grid edges.
  for(let i=0;i<3;i++){const yaw=i*PI/3,x=Math.cos(yaw)*R,z=Math.sin(yaw)*R;plane(out,V(-x,0,-z),V(x,0,z),V(x,H,z),V(-x,H,-z),sprite,.97);}
  const layers=kind==='broadleaf'?[[.62,.82],[.71,.91],[.80,.82],[.88,.56]]:rich?[[.34,.92],[.51,.81],[.67,.60],[.82,.36]]:[[.29,.84],[.48,.74],[.67,.53],[.82,.33]];
  for(let j=0;j<layers.length;j++){const [height,radius]=layers[j],rh=R*radius,y=H*height,dy=H*.046,ang=j*PI*.38;const u=V(Math.cos(ang)*rh,dy,Math.sin(ang)*rh),v=V(-Math.sin(ang)*rh,0,Math.cos(ang)*rh),c=V(0,y,0);plane(out,c.clone().sub(u).sub(v),c.clone().add(u).sub(v),c.clone().add(u).add(v),c.clone().sub(u).add(v),top,.93+j*.016);}
 }
 return{leaf:out.finish(kind+(aerial?' aerial crown':' far facing silhouette'))};
}
function makeUnder(kind){
 const out=build(),r=rng(kind==='fern'?531:891),isFern=kind==='fern',n=isFern?11:13;
 for(let i=0;i<n;i++){
  const a=i*2*PI/n+(r()-.5)*.35,rad=V(Math.cos(a),0,Math.sin(a)),side=V(-Math.sin(a),.03+r()*.30,Math.cos(a));
  const base=V((r()-.5)*.12,.04,(r()-.5)*.12),tip=base.clone().addScaledVector(rad,isFern?.63+r()*.18:.56+r()*.26).addScaledVector(UP,isFern?.23+r()*.38:.57+r()*.52);
  branchCard(out,base,tip,side,isFern?.28+r()*.12:.63+r()*.30,isFern?FOLIAGE_TILE.fern:FOLIAGE_TILE.leaf,{segments:3,curve:isFern?.45:.26,taper:isFern?.15:.26,shade:.73+r()*.34});
 }
 return{leaf:out.finish(kind+' low growing foliage')};
}
function fitPrototype(kind,geos){
 const {radius,height}=FOREST_PLANT_DIMENSIONS[kind];let radial=0,top=0;
 for(const g of Object.values(geos)){const p=g.attributes.position;for(let i=0;i<p.count;i++){radial=Math.max(radial,Math.hypot(p.getX(i),p.getZ(i)));top=Math.max(top,p.getY(i));}}
 const sx=radial>0?radius/radial:1,sy=top>0?height/top:1;
 // The map worker surveys these exact world-metre envelopes; all wood/leaf
 // vertices remain inside them (small negative stem burial is intentional).
 for(const g of Object.values(geos)){g.scale(sx,sy,sx);g.computeBoundingBox();g.computeBoundingSphere();}
 return geos;
}
export function createForestPrototypes({richCanopy=false}={}){
 const prototypes=new Map();
 for(const kind of treeKinds){prototypes.set(kind,{near:kind==='broadleaf'?makeBroadleaf('near',richCanopy):makeConifer(kind,'near',richCanopy),mid:kind==='broadleaf'?makeBroadleaf('mid',richCanopy):makeConifer(kind,'mid',richCanopy),far:makeFar(kind,false,richCanopy),farAerial:makeFar(kind,true,richCanopy)});}
 for(const kind of underKinds)prototypes.set(kind,{under:makeUnder(kind)});
 for(const [kind,lods] of prototypes)for(const geos of Object.values(lods))fitPrototype(kind,geos);
 return prototypes;
}
export function normalizeForestPlacements(input){
 const ids=new Set();return input.map((p,i)=>{
  const kind=aliases[p.kind]||p.kind||'pine',d=FOREST_PLANT_DIMENSIONS[kind],id=p.id??'forest-'+i;
  if(!d||![p.x,p.y,p.z].every(Number.isFinite)||ids.has(id))throw Error('Bad surveyed forest placement '+id);
  ids.add(id);const scale=Array.isArray(p.scale)?p.scale:[p.scale??1,p.scale??1,p.scale??1];
  if(scale.length!==3||!scale.every(s=>Number.isFinite(s)&&s>0))throw Error('Bad forest scale '+id);
  const random=rng(hash(id)),yaw=Number.isFinite(p.yaw)?p.yaw:random()*PI*2;
  const tree=treeKinds.includes(kind),h=d.height*scale[1],r=d.radius*Math.max(scale[0],scale[2]),center=V(p.x,p.y+h*.5,p.z),sphere=new T.Sphere(center,Math.hypot(r,h*.5)*1.10);
  return{id,kind,x:p.x,y:p.y,z:p.z,scale:[...scale],yaw,tree,center,sphere};
 });
}
// For the actual large surveyed forest only, reject entire conservative
// X/Z cells before the original exact sphere/distance selection. Cell bounds
// use authored centres and largest sphere, not nominal cell edges; Y-only
// road regrades cannot invalidate them. Small regional groves keep old path.
export const FOREST_SPATIAL_MIN=256;
export function createForestSelectionIndex(placements,cellSize=32){
 if(!Number.isFinite(cellSize)||cellSize<=0)throw new TypeError('Invalid forest selection cell size');
 const bins=new Map();let extent=1;
 for(let i=0;i<placements.length;i++){
  const p=placements[i],key=(p.tree?'T':'U')+Math.floor(p.x/cellSize)+':'+Math.floor(p.z/cellSize);
  let b=bins.get(key);if(!b){b={tree:p.tree,minX:p.x,maxX:p.x,minZ:p.z,maxZ:p.z,radius:0,indices:[]};bins.set(key,b)}
  b.minX=Math.min(b.minX,p.x);b.maxX=Math.max(b.maxX,p.x);b.minZ=Math.min(b.minZ,p.z);b.maxZ=Math.max(b.maxZ,p.z);b.radius=Math.max(b.radius,p.sphere.radius);b.indices.push(i);
  extent=Math.max(extent,Math.abs(p.x),Math.abs(p.z),p.sphere.radius);
 }
 const cells=[...bins.values()];
 return {placements,cells:cells.length,candidates(eye,budget,alt){
  // Non-finite inputs retain exact existing exhaustive semantics. Floating
  // boundary slack only adds candidates; exact Math.hypot below is authoritative.
  if(!Number.isFinite(eye.x)||!Number.isFinite(eye.z))return null;
  const slack=1e-6+Number.EPSILON*8*Math.max(extent,Math.abs(eye.x),Math.abs(eye.z)),out=[];
  for(const b of cells){
   if(!b.tree&&alt>=35)continue;
   const r=(b.tree?budget.farRadius:budget.underRadius)+b.radius+slack;
   if(eye.x<b.minX-r||eye.x>b.maxX+r||eye.z<b.minZ-r||eye.z>b.maxZ+r)continue;
   for(const i of b.indices)out.push(i);
  }
  return out;
 }};
}
const eye=V(),forward=V(),vp=new T.Matrix4(),frustum=new T.Frustum();
export function selectForest(placements,camera,tier='high',{player=null,height=null}={},index=null){
 const budget=FOREST_BUDGETS[tier]||FOREST_BUDGETS.low,using=!!camera?.isCamera;
 if(using){camera.updateWorldMatrix(true,false);camera.getWorldPosition(eye);frustum.setFromProjectionMatrix(vp.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));}
 else eye.set(player?.x??camera?.x??placements[0]?.x??0,player?.y??camera?.y??placements[0]?.y??0,player?.z??camera?.z??placements[0]?.z??0);
 const origin=player||eye,alt=Number.isFinite(height)?Math.max(0,height):0,nearFactor=1-clamp((alt-12)/45,0,1),nearCap=Math.round(budget.near*nearFactor),midCap=Math.round(budget.mid*nearFactor),near=[],mid=[],far=[],under=[],treeCandidates=[],underCandidates=[];
 const candidates=index?.placements===placements?index.candidates(eye,budget,alt):null,count=candidates?.length??placements.length;
 for(let k=0;k<count;k++){const i=candidates?candidates[k]:k,p=placements[i],d=Math.hypot(p.x-eye.x,p.z-eye.z),pd=Math.hypot(p.x-origin.x,p.z-origin.z);
  if(d>(p.tree?budget.farRadius:budget.underRadius)+p.sphere.radius)continue;
  // Keep nearby shadow casters just outside the camera edges, but never
  // force offscreen distant tree batches or invisible understory.
  const mandatory=p.tree&&nearCap>0&&pd<12;
  if(using&&!mandatory&&!frustum.intersectsSphere(p.sphere))continue;
  (p.tree?treeCandidates:underCandidates).push({i,d,pd});
 }
 treeCandidates.sort((a,b)=>a.d-b.d||a.i-b.i);
 for(const c of treeCandidates){
  if(near.length<nearCap&&c.d<=budget.nearRadius*(.65+.35*nearFactor))near.push(c.i);
  else if(mid.length<midCap&&c.d<=budget.midRadius*(.75+.25*nearFactor))mid.push(c.i);
  else if(far.length<budget.far)far.push(c.i);
 }
 if(alt<35){underCandidates.sort((a,b)=>a.d-b.d||a.i-b.i);for(const c of underCandidates){if(under.length>=budget.under)break;under.push(c.i);}}
 return {near,mid,far,under};
}
export function createForestVegetation(scene,input,{tier='high',spatialSelection=true}={}){
 if(!FOREST_BUDGETS[tier])tier='low';const placements=normalizeForestPlacements(input),spatial=spatialSelection&&placements.length>=FOREST_SPATIAL_MIN?createForestSelectionIndex(placements):null,root=new T.Group();root.name='original-surveyed-forest-vegetation';scene.add(root);
 const atlas=createForestAtlas(),barkAtlas=createForestBark(),material=new T.MeshStandardMaterial({map:atlas,alphaTest:.32,side:T.DoubleSide,roughness:.94,metalness:0,vertexColors:true,transparent:false}),bark=new T.MeshStandardMaterial({map:barkAtlas,vertexColors:true,roughness:1,metalness:0});
 // Thin foliage shares live hemisphere light as restrained transmitted fill.
 // This approximates daylight through foliage without a second texture or
 // unconditional night-time glow. Stock Three.js direct shadows remain.
 material.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
 #if NUM_HEMI_LIGHTS > 0
 reflectedLight.indirectDiffuse += diffuseColor.rgb * hemisphereLights[0].skyColor * .22;
 #endif
 `);};material.customProgramCacheKey=()=> 'air-forest-leaf-transmission-v1';
 material.name='AIR botanical alpha canopy';bark.name='AIR original tapered forest bark';
 const prototypes=createForestPrototypes(),batches=[],matrices=[],leafTints=[],woodTints=[],q=new T.Quaternion(),s=V(),p=V();
 for(const o of placements){const random=rng(hash(o.id)^0xa12c),m=new T.Matrix4().compose(p.set(o.x,o.y,o.z),q.setFromAxisAngle(UP,o.yaw),s.set(...o.scale));matrices.push(m);
  const seasonal=o.kind==='broadleaf'&&random()<.30,shade=.84+.20*random(),yellow=seasonal?.83+random()*.23:.95+.09*random();
  leafTints.push(new T.Color().setRGB(shade*(seasonal?1.08:1),shade*yellow,shade*(seasonal?.63:.96+.10*random())));
  const dark=.80+.20*random();woodTints.push(new T.Color().setRGB(dark,dark*.98,dark*.93));
 }
 const maxBudget=FOREST_BUDGETS.high;
 for(const kind of allKinds){const indices=placements.map((p,i)=>p.kind===kind?i:-1).filter(i=>i>=0);if(!indices.length)continue;
  for(const [lod,geos] of Object.entries(prototypes.get(kind)))if(lod!=='farAerial')for(const [type,geometry] of Object.entries(geos)){
   const capacity=Math.min(indices.length,maxBudget[lod]),mesh=new T.InstancedMesh(geometry,type==='wood'?bark:material,capacity);mesh.name='forest-'+kind+'-'+lod+'-'+type;mesh.count=0;mesh.visible=false;mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
   mesh.userData.forestLOD=lod;mesh.userData.kind=kind;mesh.userData.instanceIds=[];root.add(mesh);batches.push({mesh,kind,lod,type,indices,capacity,triangles:geometry.attributes.position.count/3,key:''});
  }
 }
 let closed=false,last=null,lastCamera=null,lastContext=null,lastSignature='',currentTier=tier;
 const stats={placements:placements.length,near:0,mid:0,far:0,under:0,active:0,draws:0,triangles:0,shadowTriangles:0,updates:0,atlasBytes:FOREST_TEXTURE_BYTES,atlasMipBytes:FOREST_TEXTURE_MIP_BYTES,barkBytes:FOREST_BARK_BYTES};
 function apply(selection,viewEye,height){
  let submitted=0,draws=0,shadowTriangles=0;
  const aerial=height>=27,billboardKey=aerial?'aerial':Math.round(viewEye.x/4)+':'+Math.round(viewEye.z/4);
  const keys=Object.fromEntries(Object.entries(selection).map(([k,v])=>[k,v.join(',')+';'+currentTier+(k==='far'?';'+billboardKey:'')]));
  const signature=Object.values(keys).join('|');if(signature===lastSignature)return;lastSignature=signature;
  // Preserve the original source-order writing, even though selection is
  // distance-ordered. Build each selected kind/LOD list once instead of
  // scanning the full authored kind repeatedly for each render primitive.
  let allowed=null,byKind=null;
  if(spatial){
   byKind={};for(const [lod,ids] of Object.entries(selection)){
    const groups=byKind[lod]=new Map();
    for(const i of [...ids].sort((a,b)=>a-b)){const kind=placements[i].kind;let v=groups.get(kind);if(!v)groups.set(kind,v=[]);v.push(i);}
   }
  }else allowed=Object.fromEntries(Object.entries(selection).map(([key,v])=>[key,new Set(v)]));
  const billboard=new T.Matrix4(),pp=V(),ss=V(),qq=new T.Quaternion();
  for(const b of batches){
   if(b.key!==keys[b.lod]){
    b.key=keys[b.lod];let n=0,ids=[];
    if(b.lod==='far'){const geo=prototypes.get(b.kind)[aerial?'farAerial':'far'].leaf;if(b.mesh.geometry!==geo)b.mesh.geometry=geo;b.triangles=geo.attributes.position.count/3;}
    const eligibleIndices=spatial?(byKind[b.lod].get(b.kind)||[]):b.indices;
    for(const i of eligibleIndices){if(!spatial&&!allowed[b.lod].has(i))continue;if(n>=b.capacity)throw Error('Forest LOD capacity exceeded');
     let matrix=matrices[i];const placement=placements[i];
     if(b.lod==='far'&&!aerial){const yaw=Math.atan2(viewEye.x-placement.x,viewEye.z-placement.z);matrix=billboard.compose(pp.set(placement.x,placement.y,placement.z),qq.setFromAxisAngle(UP,yaw),ss.set(...placement.scale));}
     b.mesh.setMatrixAt(n,matrix);b.mesh.setColorAt(n,(b.type==='wood'?woodTints:leafTints)[i]);ids.push(placement.id);n++;
    }
    b.mesh.count=n;b.mesh.visible=n>0;b.mesh.userData.instanceIds=ids;
    if(n){b.mesh.instanceMatrix.clearUpdateRanges();b.mesh.instanceMatrix.addUpdateRange(0,n*16);b.mesh.instanceMatrix.needsUpdate=true;b.mesh.instanceColor.clearUpdateRanges();b.mesh.instanceColor.addUpdateRange(0,n*3);b.mesh.instanceColor.needsUpdate=true;}
   }
   b.mesh.castShadow=b.lod==='near'&&FOREST_BUDGETS[currentTier].shadow;b.mesh.receiveShadow=b.lod==='near'||b.lod==='mid'||b.lod==='under';
   if(b.mesh.count){submitted+=b.mesh.count*b.triangles;draws++;if(b.mesh.castShadow)shadowTriangles+=b.mesh.count*b.triangles;}
  }
  Object.assign(stats,{near:selection.near.length,mid:selection.mid.length,far:selection.far.length,under:selection.under.length,active:Object.values(selection).reduce((n,v)=>n+v.length,0),triangles:submitted,shadowTriangles,draws,updates:stats.updates+1,farMode:aerial?'aerial canopy':'facing silhouette'});Object.assign(root.userData,stats);
 }
 function update(camera,v=currentTier,context={}){
  if(closed)return;if(FOREST_BUDGETS[v])currentTier=v;
  lastCamera=camera||lastCamera;lastContext=context;
  const use=lastCamera?.isCamera?lastCamera:null;
  if(use){use.getWorldPosition(eye);use.getWorldDirection(forward);}else{eye.set(context.player?.x??camera?.x??0,context.player?.y??camera?.y??0,context.player?.z??camera?.z??0);forward.set(0,0,-1);}
  const h=context.height??0,skip=last&&last.tier===currentTier&&last.eye.distanceTo(eye)<2.25&&last.forward.dot(forward)>.997&&Math.abs(last.height-h)<2;
  if(skip)return;
  last={eye:eye.clone(),forward:forward.clone(),tier:currentTier,height:h};const selected=selectForest(placements,lastCamera,currentTier,context,spatial);apply(selected,last.eye,h);
 }
 // Keep real forest visuals and collision roots aligned if a surveyed road
 // cut locally changes terrain after scene construction. No model replacement.
 function regrade(groundAt,accept=()=>true){
  let changed=0;if(closed)return changed;
  for(let i=0;i<placements.length;i++){const o=placements[i];if(!accept(o))continue;const y=groundAt(o.x,o.z);if(!Number.isFinite(y)||Math.abs(y-o.y)<1e-6)continue;const d=y-o.y;o.y=y;o.center.y+=d;matrices[i].setPosition(o.x,y,o.z);changed++;}
  if(changed){last=null;lastSignature='';for(const b of batches)b.key='';if(lastCamera||lastContext)update(lastCamera,currentTier,lastContext||{});}
  return changed;
 }
 return {root,placements,stats,update,regrade,setTier(next){if(!FOREST_BUDGETS[next]||next===currentTier||closed)return;currentTier=next;last=null;if(lastCamera||lastContext)update(lastCamera,next,lastContext||{});},dispose(){if(closed)return;closed=true;root.removeFromParent();for(const b of batches){b.mesh.removeFromParent();b.mesh.dispose();}for(const lods of prototypes.values())for(const geos of Object.values(lods))for(const g of Object.values(geos))g.dispose();atlas.dispose();barkAtlas.dispose();material.dispose();bark.dispose();batches.length=0;}};
}
