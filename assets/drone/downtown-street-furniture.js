// Two genuine Poly Haven CC0 meshes, offline optimized to 512px materials.
// Furniture is only mounted on the existing surveyed Downtown promenade,
// never on a road, campaign line of sight, lane, or an imagined new plaza.
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {fetchGLB} from './asset-transport.js';
import {orientedPlacementBox} from './organic-placement.js';
import {planNearest} from './planning/organic-plan.js';
import modelURL from './downtown/street-furniture/downtown-furniture.glb?url';

const measured={CafeSet:{w:.743,d:1.719,h:.860,yaw:0},StreetBench:{w:2.454,d:.672,h:.869,yaw:Math.PI/2}};
const spots=[
 {model:'CafeSet',id:'coffee-north',x:-11.10,z:11.4},{model:'CafeSet',id:'coffee-south',x:-11.10,z:16.7},
 {model:'StreetBench',id:'studio',x:-10.95,z:27.4},{model:'StreetBench',id:'gallery',x:-11.3,z:-19.9},
 {model:'StreetBench',id:'book-corner',x:-11.6,z:-28.8}
];
const minClear=1.35;
function lampReserves(d){
 const all=[];
 for(const x of [-10,2,13,-39])for(let z=-35;z<=35;z+=10)all.push(orientedPlacementBox(d.x+x,d.z+z,.70,.70,0,-.05,3.4));
 return all;
}
function roadClearance(box,roads){
 const points=[box.minX,(box.minX+box.maxX)/2,box.maxX].flatMap(x=>[box.minZ,(box.minZ+box.maxZ)/2,box.maxZ].map(z=>({x,z})));
 let min=Infinity;
 for(const p of points)for(const r of roads){
  if(r.grade||r.kind==='walk')continue;
  const edge=planNearest(p,r);if(edge)min=Math.min(min,edge.distance-edge.width/2);
 }
 return min;
}
export function planDowntownStreetFurniture(d,survey,{terrain,graph,extra=[]}={}){
 const placements=[],rejected={};const roads=graph.roads.filter(r=>r.path.points.some(p=>Math.hypot(p.x-d.x,p.z-d.z)<105));
 for(const spot of spots){
  let chosen;
  const m=measured[spot.model];
  search:for(const dz of [0,-.75,.75,-1.45,1.45,-2.15,2.15])for(const dx of [0,-.20,.20,-.40,-.60]){
   const x=d.x+spot.x+dx,z=d.z+spot.z+dz,y=Math.max(-.05,terrain.heightAt(x,z)),b=orientedPlacementBox(x,z,m.w,m.d,m.yaw,y,m.h);
   // Existing street width, actual sidewalk and lamp poles are authoritative.
   const why=survey.fit(b,{extra:[...extra,...lampReserves(d),...placements.map(p=>p.bounds)],margin:.12,waterMargin:.3});
   if(why){rejected[why]=(rejected[why]||0)+1;continue}
   const clear=roadClearance(b,roads);
   if(clear<minClear){rejected.walkClearance=(rejected.walkClearance||0)+1;continue}
   const h=[b.minX,b.maxX].flatMap(xx=>[b.minZ,b.maxZ].map(zz=>terrain.heightAt(xx,zz)));
   if(h.some(v=>Math.abs(Math.max(-.05,v)-y)>.07)){rejected.slope=(rejected.slope||0)+1;continue}
   chosen={id:'downtown-licensed-'+spot.id,model:spot.model,x,y,z,yaw:m.yaw,bounds:b,walkClearance:clear};break search;
  }
  if(chosen){placements.push(chosen);survey.add(chosen.bounds)}
 }
 return{placements,rejected};
}
function disposeSource(root){
 const geo=new Set(),mats=new Set(),tex=new Set();
 root.traverse(o=>{if(!o.isMesh)return;geo.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material]){mats.add(m);for(const v of Object.values(m))if(v?.isTexture)tex.add(v)}});
 geo.forEach(g=>g.dispose());mats.forEach(m=>m.dispose());tex.forEach(t=>t.dispose());
}
function footing(p,host){
 // Survey the real decoded authored sidewalk surface, not a fabricated flat
 // plane. Reject legacy planter/cone/lamp intersections and uneven bases.
 const ray=new T.Raycaster(),dir=new T.Vector3(0,-1,0),b=p.bounds,hs=[];
 const nx=Math.ceil((b.maxX-b.minX)/.19),nz=Math.ceil((b.maxZ-b.minZ)/.19);
 for(let i=0;i<=nx;i++)for(let j=0;j<=nz;j++){
  const x=T.MathUtils.lerp(b.minX+.007,b.maxX-.007,i/nx),z=T.MathUtils.lerp(b.minZ+.007,b.maxZ-.007,j/nz);
  ray.set(new T.Vector3(x,p.y+2.2,z),dir);ray.far=2.75;
  const hit=ray.intersectObject(host,true)[0];
  if(!hit||hit.point.y>p.y+.09||hit.point.y<p.y-.25)return null;
  hs.push(hit.point.y);
 }
 const max=Math.max(...hs),min=Math.min(...hs);
 if(max-min>.075)return null;
 return {y:Math.max(p.y,max),rays:hs.length,range:max-min};
}
export async function mountDowntownStreetFurniture(parent,host,plan,{tier='high',closed=()=>false,register=()=>{},load=()=>fetchGLB(modelURL).then(b=>new GLTFLoader().parseAsync(b,''))}={}){
 if(!plan?.placements.length)return null;
 parent.updateMatrixWorld(true);const seats=[],rejectedFootings=[];
 for(const p of plan.placements){
  const f=footing(p,host);
  if(!f){rejectedFootings.push(p.id);continue}
  const dy=f.y-p.y;seats.push({...p,y:f.y,bounds:{...p.bounds,minY:p.bounds.minY+dy,maxY:p.bounds.maxY+dy,id:p.id,kind:'licensed-street-furniture'},footing:f});
 }
 if(!seats.length)return null;
 const {scene:source}=await load();
 if(closed()){disposeSource(source);return null}
 source.updateMatrixWorld(true);
 const root=new T.Group();root.name='Poly Haven Downtown street furniture';
 const meshes=[],materials=new Set(),textures=new Set(),fullMaps=new Map();let triangles=0;
 for(const [name,bounds] of Object.entries(measured)){
  const asset=source.getObjectByName(name),sites=seats.filter(p=>p.model===name);
  if(!asset||!sites.length)continue;
  const actual=new T.Box3().setFromObject(asset),size=actual.getSize(new T.Vector3());
  if(Math.abs(size.x-bounds.w)>.03||Math.abs(size.z-bounds.d)>.03||Math.abs(size.y-bounds.h)>.03||Math.abs(actual.min.y)>.02)throw Error('Furniture asset bounds changed for '+name);
  asset.traverse(o=>{
   if(!o.isMesh)return;
   const geo=o.geometry.clone().applyMatrix4(o.matrixWorld),m=o.material.clone(),batch=new T.InstancedMesh(geo,m,sites.length);
   m.name='Licensed Downtown '+name+' '+o.material.name;m.envMapIntensity=.68;
   for(const v of Object.values(m))if(v?.isTexture)textures.add(v);
   fullMaps.set(m,{normal:m.normalMap,roughness:m.roughnessMap,metalness:m.metalnessMap,ao:m.aoMap,roughnessValue:m.roughness,metalnessValue:m.metalness});
   materials.add(m);batch.name='Licensed '+name+' material';batch.receiveShadow=true;
   for(const [i,p] of sites.entries()){
    const matrix=new T.Matrix4().makeRotationY(p.yaw);matrix.setPosition(p.x-parent.position.x,p.y-parent.position.y,p.z-parent.position.z);batch.setMatrixAt(i,matrix);
   }
   batch.instanceMatrix.needsUpdate=true;batch.computeBoundingBox();batch.computeBoundingSphere();root.add(batch);meshes.push(batch);
   triangles+=(geo.index?.count??geo.attributes.position.count)/3*sites.length;
  });
 }
 // Transfer shared image maps to our owned cloned materials. Source cleanup
 // must not dispose texture objects still used by the instanced renderer.
 const sourceGeo=new Set(),sourceMaterials=new Set(),sourceTextures=new Set();
 source.traverse(o=>{if(!o.isMesh)return;sourceGeo.add(o.geometry);for(const m of Array.isArray(o.material)?o.material:[o.material]){sourceMaterials.add(m);for(const v of Object.values(m))if(v?.isTexture&&!textures.has(v))sourceTextures.add(v)}});
 sourceGeo.forEach(g=>g.dispose());sourceMaterials.forEach(m=>m.dispose());sourceTextures.forEach(t=>t.dispose());
 const mounted=seats.filter(s=>root.children.some(o=>o.name.startsWith('Licensed '+s.model+' ')));
 if(!mounted.length){root.traverse(o=>{if(o.isMesh){o.geometry.dispose();o.material.dispose()}});textures.forEach(t=>t.dispose());return null}
 parent.add(root);const colliders=mounted.map(p=>p.bounds);register(colliders);
 const stats={sites:mounted.map(({id,model,x,y,z,yaw,walkClearance,footing})=>({id,model,x,y,z,yaw,walkClearance,footing})),draws:meshes.length,triangles,footingRays:mounted.reduce((s,p)=>s+p.footing.rays,0),rejectedFootings,materials:materials.size,textures:textures.size};
 root.userData={...stats};
 let activeTier=null,activeTextures=new Set();function setTier(next){if(next===activeTier)return;const wanted=new Set();for(const m of materials){const p=fullMaps.get(m);m.normalMap=next==='high'?p.normal:null;m.aoMap=next==='low'?null:p.ao;m.roughnessMap=next==='low'?null:p.roughness;m.metalnessMap=next==='low'?null:p.metalness;if(next==='low'){m.roughness=.76;m.metalness=Math.min(.08,p.metalnessValue)}else{m.roughness=p.roughnessValue;m.metalness=p.metalnessValue}for(const v of [m.map,m.normalMap,m.aoMap,m.roughnessMap,m.metalnessMap])if(v)wanted.add(v);m.needsUpdate=true;}for(const tex of activeTextures)if(!wanted.has(tex))tex.dispose();for(const tex of wanted)if(!activeTextures.has(tex))tex.needsUpdate=true;activeTier=next;activeTextures=wanted;for(const o of meshes)o.castShadow=next==='high';}
 setTier(tier);
 return {root,stats,colliders,setTier,dispose(){root.removeFromParent();meshes.forEach(o=>{o.geometry.dispose();o.dispose()});materials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose())}};
}
