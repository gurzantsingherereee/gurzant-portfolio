// Nearby rural detail in the same continuous world. Existing original Bazaar
// GLB modules and original grass blade geometry reused; no whole-country city
// generation, no external asset or claim of a finished regional town.
import * as T from 'three';
import {createHarvestBasin} from './harvest-basin.js';
import {createHarvestCropField} from './harvest-crop-field.js';
import {createGrassGeometry} from './grass-detail.js';
import {createBazaarFrontage} from './old-bazaar.js';
import {createSandstoneStreet} from './sandstone-street.js';
import {createSandstoneMaps,buildDesertScrub,disposeScrub} from './desert-visuals.js';
import {planDesertHamlet,buildDesertHouse,disposeDesertHouse} from './desert-hamlet.js';
import {bazaarPropEnvelope} from './bazaar/layout.js';
import {HARVEST_VILLAGE,HARVEST_WALK_PATHS,inHarvestVillage} from './harvest-village-site.js';
import {planHarvestHomes,createHarvestVillageDetail} from './harvest-village-detail.js';

const CELL=48,CAP_EDGE=840;
export const REGIONAL_FEATURE_BUDGETS=Object.freeze({
 low:Object.freeze({radius:80,fields:2,settlements:1,plants:90}),
 medium:Object.freeze({radius:115,fields:3,settlements:1,plants:180}),
 high:Object.freeze({radius:145,fields:5,settlements:2,plants:320})
});
const quality=t=>REGIONAL_FEATURE_BUDGETS[t]?t:'low';
const finite=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.z);
const hash=(i,j,s)=>{let n=(Math.imul(i,1836311903)^Math.imul(j,2971215073)^s)|0;n=Math.imul(n^(n>>>16),0x45d9f3b);n=Math.imul(n^(n>>>16),0x45d9f3b);return ((n^(n>>>16))>>>0)/4294967296};
const overlaps=(a,b,p=0)=>a.minX<b.maxX+p&&a.maxX>b.minX-p&&a.minZ<b.maxZ+p&&a.maxZ>b.minZ-p;
const bounds=(x,z,rx,rz)=>({minX:x-rx,maxX:x+rx,minZ:z-rz,maxZ:z+rz});
const mid=(a,b)=>(a+b)/2;
function samples(b){
 const pts=[];
 for(const x of [b.minX,mid(b.minX,b.maxX),b.maxX])for(const z of [b.minZ,mid(b.minZ,b.maxZ),b.maxZ])pts.push([x,z]);
 return pts;
}
function clearFootprint(profile,b,{treeQuery,tileLoaded,allowUnloaded=false,occupied=[],margin=.7}={}){
 const x=mid(b.minX,b.maxX),z=mid(b.minZ,b.maxZ),r=Math.hypot((b.maxX-b.minX)/2,(b.maxZ-b.minZ)/2);
 if(Math.max(Math.abs(x),Math.abs(z))<CAP_EDGE+r+3)return false;
 if(occupied.some(q=>overlaps(q,b,margin)))return false;
 if(profile.capitalDevelopmentNear?.(x,z,r+margin)||profile.waterAt(x,z,r+margin)||profile.continentalRoadNear?.(x,z,r+margin)||profile.roadAt?.(x,z,{radius:r+margin}))return false;
 for(const [px,pz] of samples(b)){
  if(!allowUnloaded&&(!tileLoaded||!tileLoaded(px,pz)))return false;
  if(!Number.isFinite(profile.heightAt(px,pz))||profile.capitalDevelopmentNear?.(px,pz,margin)||profile.waterAt(px,pz,margin)||
     profile.continentalRoadNear?.(px,pz,margin)||profile.roadAt?.(px,pz,{radius:margin}))return false;
 }
 if(treeQuery?.(x,z,r+3)?.some(q=>overlaps(q,b,margin)))return false;
 return true;
}
const footprintModel=(p)=>{
 if(p.model!=='House_Dhaba')return bazaarPropEnvelope(p);
 // Actual measured GLB House_Dhaba extents, from architecture.glb accessor
 // min/max; conservative yaw-transformed solid envelope. No interior claimed.
 const [a,b]=[[-4.485,0,-3.38],[4.485,7.25,5.04]],s=p.scale,c=Math.cos(p.yaw),n=Math.sin(p.yaw);
 const q=[[a[0],a[2]],[b[0],a[2]],[b[0],b[2]],[a[0],b[2]]].map(([x,z])=>
  [p.x+s*(x*c+z*n),p.z+s*(-x*n+z*c)]);
 return {minX:Math.min(...q.map(x=>x[0])),maxX:Math.max(...q.map(x=>x[0])),
  minZ:Math.min(...q.map(x=>x[1])),maxZ:Math.max(...q.map(x=>x[1])),
  minY:p.y,maxY:p.y+b[1]*s};
};
const getBiome=(profile,x,z)=>profile.continentSample?.(x,z)?.biome||profile.continentGeography?.(x,z)?.biome;
function roadsideYaw(profile,x,z,seed){
 let best=null;
 outer:for(const r of [8,12,18,26,38,48])for(let i=0;i<24;i++){
  const a=i*Math.PI/12,px=x+Math.sin(a)*r,pz=z+Math.cos(a)*r;
  if(profile.continentalRoadNear?.(px,pz,1)){best=a;break outer}
 }
 return best??seed*Math.PI*2;
}
function modelPlacement(profile,p){
 const y=profile.heightAt(p.x,p.z);
 if(!Number.isFinite(y))return null;
 const entry={...p,y},b=footprintModel(entry);
 const slope=Math.max(...samples(b).map(([x,z])=>Math.abs(profile.heightAt(x,z)-y)));
 // All corners stay within 18cm of the original model's level foundation.
 // Do not hide a large slope under a floating house platform.
 if(slope>.18)return null;
 return {...entry,bounds:{...b,id:p.id}};
}
/** Pure deterministic local layout, with actual ground profile and live
 * corridor/tree queries supplied by the same world. Never writes city data. */
function planRegionalLayout(p,profile,{tier='low',nearObstacles=null,hasTileAt=null}={}){
 const b=REGIONAL_FEATURE_BUDGETS[quality(tier)],fields=[],settlements=[],occupied=[],candidates=[];
 if(!finite(p)||Math.max(Math.abs(p.x),Math.abs(p.z))<CAP_EDGE-30)return {fields,settlements,occupied};
 const i0=Math.floor(p.x/CELL),j0=Math.floor(p.z/CELL),r=Math.ceil(b.radius/CELL);
 for(let i=i0-r;i<=i0+r;i++)for(let j=j0-r;j<=j0+r;j++){
  const x=i*CELL+CELL*(.29+.42*hash(i,j,13)),z=j*CELL+CELL*(.29+.42*hash(i,j,29)),d=Math.hypot(x-p.x,z-p.z);
  if(d>b.radius||Math.max(Math.abs(x),Math.abs(z))<CAP_EDGE+16||profile.capitalDevelopmentNear?.(x,z,12))continue;
  const biome=getBiome(profile,x,z);
  if(!['farmland','grassland'].includes(biome))continue;
  candidates.push({i,j,x,z,d,biome,id:i+':'+j});
 }
 candidates.sort((a,b)=>a.d-b.d||a.i-b.i||a.j-b.j);
 const safe=(bbox,biome,extra=[])=>clearFootprint(profile,bbox,{
  treeQuery:nearObstacles,tileLoaded:hasTileAt,
  // Continental terrain explicitly excludes trees in farmland. Grassland
  // solid/detail placement requires loaded tree survey, or no props appear.
  allowUnloaded:biome==='farmland'&&samples(bbox).every(([x,z])=>getBiome(profile,x,z)==='farmland'),occupied:[...occupied,...extra]
 });
 const desert=planDesertHamlet(p,profile,{allow:safe});
 if(desert){settlements.push(desert);occupied.push(...desert.items.map(q=>q.bounds));}
 // One actual small roadside dhaba / agricultural homestead. Only display
 // after the shared original GLB kit successfully instantiated. Rural
 // structures remain decorative exteriors with physical obstacle envelopes.
 for(const c of candidates){
  if(settlements.length>=b.settlements)break;
  const {x,z,i,j,biome,id}=c,road=profile.continentalRoadNear?.(x,z,48)||false;
  if(biome==='grassland'&&(!road||!nearObstacles||!hasTileAt))continue;
  if(!road&&hash(i,j,997)>.37)continue;
  const yaw=roadsideYaw(profile,x,z,hash(i,j,671)),place=(model,u,v,scale,suffix)=>modelPlacement(profile,{
    model,scale,yaw,x:x+u*Math.cos(yaw)+v*Math.sin(yaw),z:z-u*Math.sin(yaw)+v*Math.cos(yaw),
    id:'regional-'+id+'-'+suffix
  });
  const home=place('House_Dhaba',0,0,.80,'dhaba');if(!home||!safe(home.bounds,biome))continue;
  const items=[home];
  const produce=place('MarketStall',10,1.0,.82,'stall');
  if(produce&&safe(produce.bounds,biome,items.map(q=>q.bounds)))items.push(produce);
  const sacks=place('Sacks',10.2,3.6,.84,'sacks');
  if(sacks&&safe(sacks.bounds,biome,items.map(q=>q.bounds)))items.push(sacks);
  settlements.push({id:'regional-homestead-'+id,biome,x,z,road,items});
  occupied.push(...items.map(q=>q.bounds));
 }
 for(const c of candidates){
  if(fields.length>=b.fields)break;
  const {i,j,x,z,biome,id}=c;
  // Farmland uses crop rows; grassland near the physical connector uses
  // soft, non-solid planted strips. Grassland also needs loaded tree survey.
  if(biome==='grassland'&&(!nearObstacles||!hasTileAt||!profile.continentalRoadNear?.(x,z,48)))continue;
  const bb=bounds(x,z,6.4,7.2);
  if(!safe(bb,biome))continue;
  const tint=hash(i,j,503)<.58?'green':'gold';
  fields.push({id:'regional-field-'+id,x,z,bounds:bb,biome,tint,seed:hash(i,j,313)});
  occupied.push(bb);
 }
 return {fields,settlements,occupied};
}
// Keep the real named farmyard at its surveyed site across camera movement
// and visual quality changes; high quality only increases plant detail.
export function planRegionalFeatures(p,profile,options={}){
 const fixed=finite(p)&&inHarvestVillage(p.x,p.z);
 // The named Harvest farmyard is an approved stable layout, not a new
 // roadside procedural seed. Town road additions must not rotate or relocate
 // its pre-existing fields, cottage placements or footpaths.
 if(fixed&&profile.harvestBaseProfile)profile=profile.harvestBaseProfile;
 const plan=planRegionalLayout(fixed?HARVEST_VILLAGE:p,profile,fixed?{...options,tier:'low'}:options);
 if(fixed&&plan.fields.length===2&&plan.settlements.length===1){
  plan.cottages=planHarvestHomes(profile,plan.occupied);plan.occupied.push(...plan.cottages.map(c=>c.bounds));
  const clear=([x,z])=>!profile.waterAt(x,z,1.2)&&!profile.continentalRoadNear?.(x,z,1.2)&&Number.isFinite(profile.heightAt(x,z))&&plan.occupied.every(b=>Math.hypot(Math.max(b.minX-x,x-b.maxX,0),Math.max(b.minZ-z,z-b.maxZ,0))>1.2);
  const paths=HARVEST_WALK_PATHS.filter(path=>path.every((q,i)=>{if(!i)return clear([q.x,q.z]);const a=path[i-1],steps=Math.ceil(Math.hypot(q.x-a.x,q.z-a.z));return Array.from({length:steps+1},(_,j)=>[a.x+(q.x-a.x)*j/steps,a.z+(q.z-a.z)*j/steps]).every(clear)}));
  plan.paths=paths;plan.site=HARVEST_VILLAGE;
 }
 return plan;
}
export function harvestWalkGeometry(paths,profile,anchor){
 const v=[],color=[],uv=[],sand=new T.Color('#eee2cc');
 for(const path of paths)for(let i=1;i<path.length;i++){
  const a=path[i-1],b=path[i],len=Math.hypot(b.x-a.x,b.z-a.z),n=Math.ceil(len/.75),nx=(b.z-a.z)/len*.65,nz=(a.x-b.x)/len*.65;
  const at=(t,side)=>{const x=a.x+(b.x-a.x)*t+nx*side,z=a.z+(b.z-a.z)*t+nz*side;return [x-anchor.x,profile.heightAt(x,z)+.035,z-anchor.z]};
  for(let j=0;j<n;j++){
   const q=[at(j/n,-1),at(j/n,1),at((j+1)/n,-1),at((j+1)/n,1)];
   for(const k of [0,2,1,2,3,1]){v.push(...q[k]);uv.push(q[k][0]*.5,q[k][2]*.5);color.push(sand.r,sand.g,sand.b)}
  }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(v,3));g.setAttribute('color',new T.Float32BufferAttribute(color,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();g.computeBoundingSphere();return g;
}
// Terrain ribbons sample every corner and midpoint, rejecting a segment if
// the real profile differs too much from its interpolated triangle floor.
export function regionalFieldGeometry(fields,profile,anchor){
 const verts=[],colors=[],soil=new T.Color(0x776344),rich=new T.Color(0x9b8660);
 for(const f of fields)for(let row=-2;row<=2;row++)for(let j=-6;j<6;j++){
  const x=f.x+row*2.15,z=f.z+j+f.seed*.2,half=.44;
  const q=[[x-half,z],[x-half,z+1],[x+half,z],[x+half,z+1]].map(([a,b])=>[a,profile.heightAt(a,b)+.026,b]);
  if(q.some(([a,y,b])=>!Number.isFinite(y)||profile.waterAt(a,b,.1)||profile.continentalRoadNear?.(a,b,.1)))continue;
  const center=profile.heightAt(x,z+.5)+.026;
  if(Math.abs(center-(q[1][1]+q[2][1])*.5)>.025)continue;
  const col=soil.clone().lerp(rich,.12+f.seed*.38+(row+2)*.04);
  for(const k of [0,2,1,2,3,1]){verts.push(q[k][0]-anchor.x,q[k][1],q[k][2]-anchor.z);colors.push(col.r,col.g,col.b)}
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.computeVertexNormals();g.computeBoundingSphere();return g;
}
function makePlants(fields,profile,budget){
 const out=[];
 for(const f of fields)for(let row=-2;row<=2;row++)for(let j=0;j<14;j++){
  const x=f.x+row*2.15+(hash(row,j,Math.floor(f.seed*1e9))-.5)*.18,z=f.z-6+j*.91;
  const y=profile.heightAt(x,z);if(!Number.isFinite(y)||profile.waterAt(x,z,.3)||profile.continentalRoadNear?.(x,z,.3))continue;
  out.push({x,y:y+.028,z,scale:.75+hash(row,j,610)*.35,angle:hash(row,j,216)*Math.PI*2,tint:f.tint});
 }
 // Thin evenly across all rows and fields, not just the first near rows.
 if(out.length<=budget)return out;
 return Array.from({length:budget},(_,i)=>out[Math.floor(i*out.length/budget)]);
}
/** Frame-budgeted local visuals, independent of origin shift. Update after the
 * terrain stream, pass the same physical road/profile and live tree query.
 * No solid obstacle is made active before matching GLB geometry is ready. */
export function createRegionalFeatureStream(scene,{profile,tier='low',nearObstacles=null,hasTileAt=null,frontageFactory=createBazaarFrontage}={}){
 if(!profile?.heightAt||!profile?.waterAt)throw Error('regional feature stream requires terrain profile');
 let desertMaps=null;
 let current=quality(tier),origin={x:0,z:0},anchor={x:0,z:0},last=null,lastCell='',frame=0,closed=false,layout=null,content=null,solid=[],activeFrontage=null,villageDetail=null,harvestCrops=null,harvestBasin=null,sandstoneStreet=null,ready=Promise.resolve(false),generation=0,signature='',built=0;
 const root=new T.Group();root.name='AIR grounded regional rural detail';scene.add(root);
 const grassGeometry=createGrassGeometry(),cropMaterial=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.96}),soilMaterial=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:1});
 function shift(){if(content)content.position.set(anchor.x-origin.x,0,anchor.z-origin.z)}
 function clean(){
  generation++;solid=[];desertMaps?.dispose();desertMaps=null;villageDetail?.dispose();villageDetail=null;harvestCrops?.dispose();harvestCrops=null;harvestBasin?.dispose();harvestBasin=null;sandstoneStreet?.dispose();sandstoneStreet=null;
  if(activeFrontage){activeFrontage.root?.traverse(o=>{if(o.isInstancedMesh)o.dispose?.()});activeFrontage.dispose();activeFrontage=null;}
  if(content){for(const m of [...content.children]){if(m.userData?.desertOwned)disposeDesertHouse(m);if(m.userData?.desertScrubOwned)disposeScrub(m);if(m.isInstancedMesh)m.dispose?.();if(m.userData?.regionalOwnedGeometry)m.geometry.dispose();}content.removeFromParent();content.clear();content=null;}
 }
 function rebuild(p,planned){
  clean();layout=planned;
  anchor={x:Math.floor(p.x/CELL)*CELL,z:Math.floor(p.z/CELL)*CELL};
  content=new T.Group();root.add(content);shift();
  if(layout.site&&layout.fields.length){harvestCrops=createHarvestCropField(content,{fields:layout.fields,profile,anchor,tier:current});harvestCrops.update(frame/60,p);}
  else if(layout.fields.length){
   const geometry=regionalFieldGeometry(layout.fields,profile,anchor),soil=new T.Mesh(geometry,soilMaterial);soil.name='Ground-following rural crop furrows';soil.userData.regionalOwnedGeometry=true;content.add(soil);
   const plants=makePlants(layout.fields,profile,REGIONAL_FEATURE_BUDGETS[current].plants);
   if(plants.length){
    const mesh=new T.InstancedMesh(grassGeometry,cropMaterial,plants.length);mesh.name='Original local crop leaf clumps';mesh.castShadow=false;mesh.receiveShadow=false;
    const o=new T.Object3D();
    for(let i=0;i<plants.length;i++){const q=plants[i];o.position.set(q.x-anchor.x,q.y,q.z-anchor.z);o.rotation.y=q.angle;o.scale.set(.9*q.scale,2.15*q.scale,.9*q.scale);o.updateMatrix();mesh.setMatrixAt(i,o.matrix);mesh.setColorAt(i,new T.Color(q.tint==='green'?0xafc77c:0xd6b96a));}
    mesh.instanceMatrix.needsUpdate=true;mesh.instanceColor.needsUpdate=true;mesh.computeBoundingSphere();content.add(mesh);
   }
  }
  if(layout.paths?.length){
   const geometry=harvestWalkGeometry(layout.paths,profile,anchor),path=new T.Mesh(geometry,soilMaterial);path.name='Harvest Village dry farmyard footpaths';path.userData.regionalOwnedGeometry=true;path.receiveShadow=true;content.add(path);
  }
  if(layout.site&&layout.cottages?.length){villageDetail=createHarvestVillageDetail(content,{homes:layout.cottages,fields:layout.fields,profile,anchor,lite:current==='low',externalCrops:!!harvestCrops});solid.push(...villageDetail.solids);const path=content.getObjectByName('Harvest Village dry farmyard footpaths');if(path)path.material=villageDetail.pathMaterial;}
  if(layout.site){harvestBasin=createHarvestBasin(content,{profile,anchor,tier:current,obstacles:[...layout.occupied,...solid]});solid.push(...harvestBasin.solids);layout.basin=harvestBasin.plan;harvestBasin.update(frame/60,p);}
  // Reuse cached original GLB material/geometry (do not dispose shared
  // source assets). Asynchronous failed loads do not create invisible solids.
  const all=layout.settlements.flatMap(s=>s.items),desert=all.filter(q=>q.model==='DesertHouse'),objects=all.filter(q=>q.model!=='DesertHouse');
  if(desert.length){desertMaps=createSandstoneMaps(current==='low');sandstoneStreet=createSandstoneStreet(content,{profile,anchor,old:desert.map(q=>q.bounds),maps:desertMaps,lite:current==='low'});solid.push(...sandstoneStreet.solids);layout.sandstone=sandstoneStreet.plan;const scrub=buildDesertScrub(profile,anchor,current==='low',sandstoneStreet.solids);scrub.userData.desertScrubOwned=true;content.add(scrub);}
  for(const q of desert){const group=buildDesertHouse(q,anchor,desertMaps);group.userData.desertOwned=true;if(current==='low')group.traverse(o=>{if(o.isMesh)o.castShadow=false;});content.add(group);solid.push(q.bounds);}
  const token=generation;
  if(objects.length){
   activeFrontage=frontageFactory(content,objects.map(q=>({...q,x:q.x-anchor.x,z:q.z-anchor.z})),current==='low');
   ready=Promise.resolve(activeFrontage.ready).then(group=>{
    if(closed||token!==generation||!group)return false;
    group.updateMatrixWorld?.(true);
    let visible=0;group.traverse(o=>{if(o.isMesh&&o.visible)visible++});
    if(!visible)return false;
    solid.push(...objects.map(q=>q.bounds));return true;
   }).catch(()=>false);
  }else ready=Promise.resolve(true);
  built++;
 }
 function update(p,z,tier){
  if(closed)return;
  if(typeof p==='number')p={x:p,z};
  if(typeof tier==='string')setTier(tier);
  if(!finite(p))return;
  frame++;villageDetail?.update?.(frame/60,p);harvestCrops?.update(frame/60,p);harvestBasin?.update(frame/60,p);
  const cell=Math.floor(p.x/12)+':'+Math.floor(p.z/12)+':'+current;
  if(lastCell===cell&&frame%30!==0)return;
  lastCell=cell;
  const planned=planRegionalFeatures(p,profile,{tier:current,nearObstacles,hasTileAt});
  const sig=current+':'+(planned.site?.id||'')+':'+planned.fields.map(x=>x.id).join(',')+':'+planned.settlements.map(x=>x.items.map(i=>i.id).join(',')).join(';');
  if(sig===signature)return;
  signature=sig;
  if(!planned.fields.length&&!planned.settlements.length){clean();layout=planned;return;}
  rebuild(p,planned);
 }
 function setTier(t){t=quality(t);if(t!==current){current=t;lastCell='';signature='';}}
 function setOrigin(x=0,z=0){if(typeof x==='object'){z=x.z||0;x=x.x||0}origin={x:Number.isFinite(x)?x:0,z:Number.isFinite(z)?z:0};shift();}
 function obstacles(x,z,r=12){const q=bounds(x,z,r,r);return solid.filter(b=>overlaps(b,q));}
 return {root,update,setTier,setOrigin,nearObstacles:obstacles,sampleSurface:(x,z)=>sandstoneStreet?.sampleSurface(x,z)||null,get ready(){return ready},get layout(){return layout},
  get stats(){let draws=0,triangles=0;root.traverse(o=>{if(o.isMesh&&o.visible){draws++;triangles+=((o.geometry.index?.count??o.geometry.attributes.position.count)/3)*(o.isInstancedMesh?o.count:1)}});
  return {tier:current,fields:layout?.fields.length??0,settlements:layout?.settlements.length??0,solid:solid.length,draws,triangles,built,village:villageDetail?.stats??null,crops:harvestCrops?.stats??null,basin:harvestBasin?.stats??null,sandstone:sandstoneStreet?.stats??null};},
  dispose(){if(closed)return;closed=true;clean();root.removeFromParent();grassGeometry.dispose();cropMaterial.dispose();soilMaterial.dispose();}};
}
