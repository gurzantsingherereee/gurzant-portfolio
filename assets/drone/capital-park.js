// Small original botanical park between North Quarter blocks. Reuses AIR's
// shared procedural forest geometry/materials and altitude LOD, no model,
// image or license download. Park trees use actual visible trunk geometry.
import * as T from 'three';
import {createForestVegetation,FOREST_PLANT_DIMENSIONS} from './forest-vegetation.js';
const hash=s=>{let n=2166136261;for(const c of String(s))n=Math.imul(n^c.charCodeAt(0),16777619);return(n>>>0)/4294967296};
const distance=(x,z,b)=>Math.hypot(Math.max(b.minX-x,0,x-b.maxX),Math.max(b.minZ-z,0,z-b.maxZ));
const overlaps=(a,b)=>a.minX<=b.maxX&&a.maxX>=b.minX&&a.minZ<=b.maxZ&&a.maxZ>=b.minZ;

export function planCapitalPark({plots,architecture,profile,groundAt=profile.heightAt}){
 // Each connected neighbourhood gets its own bounded deterministic landscape
 // selection, avoiding a large pooled budget that starves the new district.
 if(profile.capitalDevelopmentZones?.length>1){
  const plans=profile.capitalDevelopmentZones.map(zone=>{
   const colliders=architecture.colliders.filter(c=>c.id.startsWith('capital-architecture:'+zone.id+'-'));
   if(!colliders.length)return null;
   const bounds=colliders.reduce((b,c)=>({minX:Math.min(b.minX,c.minX),maxX:Math.max(b.maxX,c.maxX),minZ:Math.min(b.minZ,c.minZ),maxZ:Math.max(b.maxZ,c.maxZ)}),
    {minX:Infinity,maxX:-Infinity,minZ:Infinity,maxZ:-Infinity});
   return planCapitalPark({plots,architecture:{...architecture,colliders,bounds},
    profile:{...profile,capitalDevelopmentZones:null,capitalDevelopmentNear:(x,z,m=0)=>x>=zone.minX-m&&x<=zone.maxX+m&&z>=zone.minZ-m&&z<=zone.maxZ+m},groundAt});
  }).filter(Boolean);
  return{sites:plans.flatMap(p=>p.sites),bounds:architecture.bounds,grassAllowed:(x,z)=>plans.some(p=>p.grassAllowed(x,z)),districts:plans};
 }
 const sites=[],bounds=architecture.bounds,parcels=plots?.length?plots.map(p=>p.bounds):architecture.colliders,cx=(bounds.minX+bounds.maxX)/2,cz=(bounds.minZ+bounds.maxZ)/2;
 if(!Number.isFinite(cx)||!Number.isFinite(cz))return{sites,bounds,grassAllowed:()=>false};
 // Keep the central park manicured, not an unsurveyed dense forest. The
 // strip is bounded by the actual protected building plots and paved roads.
 const minX=bounds.minX+4,maxX=bounds.maxX-4,minZ=cz-36,maxZ=cz+36;
 const grassAllowed=(x,z)=>x>=minX&&x<=maxX&&z>=minZ&&z<=maxZ&&
  !!profile.capitalDevelopmentNear?.(x,z)&&!parcels.some(b=>distance(x,z,b)<.30);
 const clear=(x,z,r)=>grassAllowed(x,z)&&!parcels.some(b=>distance(x,z,b)<r+.45)&&
  !profile.waterAt(x,z,r+.2)&&!profile.continentalRoadNear?.(x,z,r+1.8);
 const candidates=[],meter=11;
 for(let i=Math.floor(minX/meter);i<=Math.floor(maxX/meter);i++)for(let j=Math.floor(minZ/meter);j<=Math.floor(maxZ/meter);j++){
  const id='capital-park:'+i+':'+j,x=(i+.15+.70*hash(id+'x'))*meter,z=(j+.15+.70*hash(id+'z'))*meter;
  const scale=[.53+.21*hash(id+'width'),.56+.22*hash(id+'height'),.53+.21*hash(id+'depth')],radius=FOREST_PLANT_DIMENSIONS.broadleaf.radius*Math.max(scale[0],scale[2]);
  if(!clear(x,z,radius))continue;
  const y=groundAt(x,z)-.06;if(!Number.isFinite(y))continue;
  candidates.push({id,x,y,z,kind:'broadleaf',scale,radius,yaw:hash(id+'yaw')*Math.PI*2,rank:hash(id+'rank')});
 }
 candidates.sort((a,b)=>a.rank-b.rank||a.id.localeCompare(b.id));
 for(const tree of candidates){
  if(sites.length>=22)break;
  if(sites.some(s=>Math.hypot(s.x-tree.x,s.z-tree.z)<s.radius+tree.radius+1.6))continue;
  sites.push(tree);
 }
 // Small flowering/leafy ground shrubs along the park, not solid barriers.
 for(const tree of [...sites])for(let i=0;i<2;i++){
  const id=tree.id+':shrub:'+i,a=hash(id+'a')*Math.PI*2,r=tree.radius+.9,x=tree.x+Math.cos(a)*r,z=tree.z+Math.sin(a)*r;
  if(sites.length>=58||!clear(x,z,.8)||sites.some(s=>Math.hypot(s.x-x,s.z-z)<1.1))continue;
  const y=groundAt(x,z)-.015;if(!Number.isFinite(y))continue;
  const scale=.48+.22*hash(id+'s');sites.push({id,x,y,z,kind:'shrub',scale,radius:.65,yaw:a});
 }
 return{sites,bounds:{minX,maxX,minZ,maxZ},grassAllowed};
}

export function createCapitalPark(root,plan,tier='low'){
 const forest=createForestVegetation(root,plan.sites,{tier});forest.root.name='Capital ornamental broadleaf parks';
 let closed=false,lastRevision=-1,solids=[];
 const sourceBounds=new Map(),matrix=new T.Matrix4(),local=new T.Vector3(),world=new T.Box3();
 // Derive a conservative solid of the lower real tapered trunk, never a
 // whole canopy AABB or a remotely-unloaded billboard as collision.
 function lowerStem(g){
  let b=sourceBounds.get(g);if(b)return b;
  b=new T.Box3();const p=g.attributes.position;
  for(let i=0;i<p.count;i++){local.fromBufferAttribute(p,i);if(local.y<=3.0)b.expandByPoint(local);}
  sourceBounds.set(g,b);return b;
 }
 function syncSolids(){
  if(lastRevision===forest.stats.updates)return;lastRevision=forest.stats.updates;solids=[];
  forest.root.traverse(mesh=>{
   if(!mesh.isInstancedMesh||!mesh.visible||!mesh.name.endsWith('-wood'))return;
   const b=lowerStem(mesh.geometry);if(b.isEmpty())return;
   for(let i=0;i<mesh.count;i++){
    mesh.getMatrixAt(i,matrix);world.copy(b).applyMatrix4(matrix);
    solids.push({id:mesh.userData.instanceIds[i]+':stem',minX:world.min.x,maxX:world.max.x,minY:world.min.y,maxY:world.max.y,minZ:world.min.z,maxZ:world.max.z});
   }
  });
 }
 return {root:forest.root,plan,
  update(p,camera,height,quality){if(closed)return;forest.update(camera,quality,{player:p,height});syncSolids()},
  setTier(t){if(!closed){forest.setTier(t);syncSolids();}},
  nearObstacles(x,z,r=12){return solids.filter(b=>overlaps(b,{minX:x-r,maxX:x+r,minZ:z-r,maxZ:z+r}))},
  get stats(){return {...forest.stats,trees:plan.sites.filter(p=>p.kind==='broadleaf').length,shrubs:plan.sites.filter(p=>p.kind==='shrub').length,solidStems:solids.length}},
  dispose(){if(closed)return;closed=true;solids=[];sourceBounds.clear();forest.dispose();}
 };
}
