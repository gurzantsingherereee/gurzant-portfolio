import * as T from 'three';
import {FLEET_VARIANTS,trafficVariant,makeFleetProxyGeometry} from './fleet-visuals.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
export const CAR_CREDIT={name:'McLaren P1 GTR 2015',author:'LC Design ⓥⓘⓟ',source:'https://sketchfab.com/3d-models/mclaren-p1-gtr-2015-187bdc110d16417e8a02e71af4ebd8d8',license:'CC BY 4.0',licenseUrl:'https://creativecommons.org/licenses/by/4.0/',changes:'Converted from the supplied USDZ, simplified geometry, resized textures, adjusted scale/orientation and wheel pivots. No sponsorship implied.'};
let sportsPromise=null;
export function loadSportsModel(){
 if(!sportsPromise)sportsPromise=import("./vehicles/mclaren.glb?url").then(m=>fetch(m.default)).then(r=>{if(!r.ok)throw Error('Sports car model unavailable');return r.arrayBuffer()}).then(b=>new GLTFLoader().parseAsync(b,'')).then(g=>g.scene).catch(e=>{sportsPromise=null;throw e});
 return sportsPromise;
}
export async function mountSportsCar(parent,lite){
 const source=await loadSportsModel(),wrapper=new T.Group(),mesh=source.clone(true);mesh.rotation.y=Math.PI;wrapper.add(mesh);wrapper.name='licensed-mclaren';
 const wheels=[];for(const name of ['front_L','front_R','rear_L','rear_R']){const wheel=mesh.getObjectByName(name);if(wheel)wheels.push(wheel)}
 mesh.traverse(o=>{if(o.isMesh){o.castShadow=!lite;o.receiveShadow=!lite}});
 parent.add(wrapper);return{root:wrapper,wheels};
}
// Shared immutable source is fetched only when a *visible*, near vehicle needs it.
let fleetPromise=null;
export function loadFleet(){
 if(!fleetPromise)fleetPromise=(async()=>{
  const compressed=typeof DecompressionStream==='function',src=compressed?await import('./vehicles/generic-fleet.glb.gz?url'):await import('./vehicles/generic-fleet.glb?url');
  const r=await fetch(src.default);if(!r.ok)throw Error('Fleet model unavailable');
  let b=await r.arrayBuffer();
  // Accept correctly content-decoded HTTP responses as well as stored gzip.
  const h=new Uint8Array(b,0,Math.min(2,b.byteLength));
  if(compressed&&h[0]===0x1f&&h[1]===0x8b)b=await new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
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
