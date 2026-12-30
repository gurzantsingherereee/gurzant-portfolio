import * as T from 'three';
import {CAR_DRIVER} from './seated-driver.js';
import {FLEET_VARIANTS,trafficVariant,makeFleetProxyGeometry} from './fleet-visuals.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {fetchGLB} from './asset-transport.js';
import {createSportsSurfaceBatches,mergeSharedCockpitMaterials} from './sports-surface-batches.js';
import {clearVehicleDamage} from './vehicle-damage.js';
export const CAR_CREDIT={name:'McLaren P1 GTR 2015',author:'LC Design ⓥⓘⓟ',source:'https://sketchfab.com/3d-models/mclaren-p1-gtr-2015-187bdc110d16417e8a02e71af4ebd8d8',license:'CC BY 4.0',licenseUrl:'https://creativecommons.org/licenses/by/4.0/',changes:'Converted from the supplied USDZ, simplified geometry, resized textures, adjusted scale/orientation and wheel pivots. Added an original cockpit and adapted cloned glazing for the personalized driver. Runtime opaque PBR batching preserves source materials. Low tier uses bounded offline simplification of untextured surfaces only. No sponsorship implied.'};
let sportsPromise=null;
export function loadSportsModel(){
 if(!sportsPromise)sportsPromise=import("./vehicles/mclaren.glb?url").then(m=>fetch(m.default)).then(r=>{if(!r.ok)throw Error('Sports car model unavailable');return r.arrayBuffer()}).then(b=>new GLTFLoader().parseAsync(b,'')).then(g=>g.scene).catch(e=>{sportsPromise=null;throw e});
 return sportsPromise;
}
// Fetch only when a real licensed car is mounted; other gameplay and normal
// portfolio do not load the generated lower-detail indices.
let sportsLODPromise=null;
function loadSportsLOD(){return sportsLODPromise??=import('./vehicles/sports-low-indices.js').then(m=>m.reducedParts).catch(()=>null)}
export async function mountSportsCar(parent,lite,{load=loadSportsModel,loadLOD=loadSportsLOD,quality=lite?'low':'high'}={}){
 const [source,reducedParts]=await Promise.all([load(),Promise.resolve().then(loadLOD).catch(()=>null)]),wrapper=new T.Group(),mesh=source.clone(true);mesh.rotation.y=Math.PI;wrapper.add(mesh);wrapper.name='licensed-mclaren';
 const wheels=[];for(const name of ['front_L','front_R','rear_L','rear_R']){const wheel=mesh.getObjectByName(name);if(wheel)wheels.push(wheel)}
 parent.add(wrapper);const releaseCabin=prepareCarCockpit(wrapper);let batches=null,tier=null,disposed=false;
 function setQuality(value){
  value=['low','medium','high'].includes(value)?value:lite?'low':'high';if(disposed||tier===value)return false;
  const useBatches=value!=='high',shadows=value!=='low';
  // Each tier can replace geometry; clear dents before changing their source.
  if(tier!==null)clearVehicleDamage(parent);
  if(useBatches&&!batches)batches=createSportsSurfaceBatches(mesh,reducedParts,{initialLow:value==='low'});
  mesh.traverse(o=>{if(o.isMesh){o.castShadow=shadows;o.receiveShadow=shadows}});
  batches?.setEnabled(useBatches,shadows,value==='low');tier=value;return true;
 }
 setQuality(quality);
 return{root:wrapper,wheels,setQuality,get surfaceBatchStats(){return batches?.stats??null},disposeDriverCabin(){if(disposed)return;disposed=true;clearVehicleDamage(parent);batches?.dispose();releaseCabin()}};
}
// Source glazing is opaque; adapt only this clone, retaining source paint
// and wheel meshes. Original seat and controls are measured in car-local metres.
export function prepareCarCockpit(wrapper){
 const glass=[],materials=new Set(),cabin=new T.Group();cabin.name='driver-cabin-protected';wrapper.add(cabin);
 wrapper.traverse(o=>{if(o.isMesh&&['_011','_018'].includes(o.material?.name)){
  const m=o.material.clone();m.transparent=true;m.opacity=.22;m.depthWrite=false;m.roughness=.22;m.metalness=0;m.color.set('#86979d');o.material=m;glass.push(m)
 }});
 const leather=new T.MeshStandardMaterial({color:'#272829',roughness:.75}),seam=new T.MeshStandardMaterial({color:'#782b1e',roughness:.68}),metal=new T.MeshStandardMaterial({color:'#40464b',metalness:.55,roughness:.38});materials.add(leather).add(seam).add(metal);
 const add=(g,m,x,y,z)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);cabin.add(o);return o};
 const box=(w,h,d,m,x,y,z)=>add(new T.BoxGeometry(w,h,d),m,x,y,z);
 const {seat,wheel,radius}=CAR_DRIVER;
 for(const x of [seat[0],-seat[0]]){
  box(.43,.09,.43,leather,x,.107,seat[2]+.04);
  const back=box(.43,.55,.08,leather,x,.45,.37);back.rotation.x=.45;
  for(const side of [-1,1])box(.054,.10,.40,seam,x+side*.211,.15,seat[2]);
 }
 box(1.3,.09,.27,leather,0,.58,-.76);add(new T.TorusGeometry(radius,.018,8,24),leather,...wheel);
 box(radius*1.65,.035,.026,metal,...wheel);box(.045,.16,.028,metal,wheel[0],wheel[1]-.04,wheel[2]);box(.055,.06,.22,metal,wheel[0],wheel[1],wheel[2]-.12);
 mergeSharedCockpitMaterials(cabin);
 return()=>{cabin.traverse(o=>{if(o.isMesh)o.geometry.dispose()});cabin.removeFromParent();for(const m of [...glass,...materials])m.dispose()};
}
// Shared immutable source is fetched only when a *visible*, near vehicle needs it.
let fleetPromise=null;
export function loadFleet(){
 if(!fleetPromise)fleetPromise=(async()=>{
  const [compressed,raw]=await Promise.all([import('./vehicles/generic-fleet.glb.gz?url'),import('./vehicles/generic-fleet.glb?url')]);
  const b=await fetchGLB([compressed.default,raw.default]);
  return (await new GLTFLoader().parseAsync(b,'')).scene;
 })().catch(e=>{fleetPromise=null;throw e});
 return fleetPromise;
}
export function createFleetVisuals({load=loadFleet}={}){
 const geometries=new Map(),paints=new Map(),fixed=new T.MeshStandardMaterial({vertexColors:true,roughness:.57,metalness:.13});
 let closed=false;
 function geometry(variant,colour,level='far'){
  const key=variant+'/'+colour+'/'+level;
  if(!geometries.has(key))geometries.set(key,makeFleetProxyGeometry(variant,colour,level));
  return geometries.get(key);
 }
 function proxy(type,slot,colour,lite){
  const variant=trafficVariant(type,slot);
  const mesh=new T.Mesh(geometry(variant,colour),fixed);mesh.name='traffic silhouette · '+variant;mesh.castShadow=false;mesh.receiveShadow=!lite;mesh.userData.variant=variant;mesh.userData.lod='far';return mesh;
 }
 async function closeModel(parent,variant,lite,colour){
  const src=await load();if(closed)return null;
  const model=src.getObjectByName(variant),spec=FLEET_VARIANTS[variant];
  if(!model||!spec)throw Error('Missing fleet model '+variant);
  const wrapper=new T.Group(),body=model.clone(true),gears=[];wrapper.add(body);body.rotation.y=Math.PI;body.scale.setScalar(spec.scale);wrapper.name='original-vehicle-'+variant;
  body.traverse(o=>{
   if(o.name.startsWith(variant+'_wheel_'))gears.push(o);
   if(!o.isMesh)return;o.castShadow=!lite;o.receiveShadow=!lite;
   if(colour&&o.material.name==='FleetPaint'){if(!paints.has(colour)){const m=o.material.clone();m.color.set(colour);paints.set(colour,m)}o.material=paints.get(colour)}
  });
  if(gears.length!==4)throw Error('Invalid four-wheel pivots: '+variant);
  let shadows=!lite;
  parent.add(wrapper);return{root:wrapper,wheels:gears,setShadows(on){if(on===shadows)return;shadows=on;body.traverse(o=>{if(o.isMesh){o.castShadow=on;o.receiveShadow=on}})}};
 }
 return{proxy,closeModel,setProxyLOD(mesh,colour,level){const variant=mesh?.userData?.variant;if(!FLEET_VARIANTS[variant]?.threeLOD||mesh.userData.lod===level)return false;mesh.geometry=geometry(variant,colour,level);mesh.userData.lod=level;return true},dispose(){closed=true;for(const g of geometries.values())g.dispose();for(const m of paints.values())m.dispose();fixed.dispose();geometries.clear();paints.clear()}};
}
