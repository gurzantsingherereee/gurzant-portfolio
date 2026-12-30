import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {acquireStreetLampAsset} from './street-lamp-asset.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {citySurface} from './surface-shaders.js';
import {createFleetVisuals} from './vehicle-assets.js';
import {fleetDetailWanted,FLEET_BODY_BOUNDS} from './fleet-visuals.js';
import {createBazaarFrontage} from './old-bazaar.js';
import {createGreeneryAssets,createGreeneryLayer,createPlacementBatch,GREENERY_CREDITS} from './greenery.js';
import {AVENUE,AVENUE_HOUSES,LAMP_PLACEMENTS,PARKING,CROSSINGS,PARK,BUS_STOP,AVENUE_INTERACTIONS,avenueBounds,avenueWalkSurface,toLocal} from './avenue/layout.js';
import kitUrl from './avenue/avenue.glb?url';
import lampUrl from './avenue/street-lamp.glb?url';
import barrierUrl from './avenue/road-barrier.glb?url';
import asphaltDiff from './avenue/asphalt_diff_512.webp?url';
import asphaltNormal from './avenue/asphalt_normal_512.webp?url';
import asphaltARM from './avenue/asphalt_arm_512.webp?url';
export const AVENUE_CREDITS=[
 ...GREENERY_CREDITS,
 {name:'Asphalt 01 PBR maps',source:'https://polyhaven.com/a/asphalt_01',license:'CC0 / Poly Haven',changes:'512 px WebP derivatives, tiled 4 m'},
 {name:'Street Lamp 01',source:'https://polyhaven.com/a/street_lamp_01',license:'CC0 / Poly Haven',changes:'Simplified self-contained GLB, 512 px maps'},
 {name:'Concrete Road Barrier',source:'https://polyhaven.com/a/concrete_road_barrier',license:'CC0 / Poly Haven',changes:'Simplified self-contained GLB, 512 px maps'},
 {name:'Sunset in the Chalk Quarry',source:'https://polyhaven.com/a/sunset_in_the_chalk_quarry',license:'CC0 / Poly Haven',changes:'512px linear RGBE environment only'},
 {name:'Moonlit Golf',source:'https://polyhaven.com/a/moonlit_golf',license:'CC0 / Poly Haven',changes:'512px linear RGBE environment only'}
];
export function createAvenueRoad(lite,wet){
 const material=new T.MeshStandardMaterial({color:'#57595a',roughness:.78,metalness:0});
 // Share the city's wet road response even when this session starts on Low.
 // Live uniforms gate fine noise; switching to High does not need a reload.
 citySurface(material,'road',wet);
 let alive=true;const textures=[];
 async function image(url,srgb){const response=await fetch(url);if(!response.ok)throw Error('Avenue texture '+response.status);
  const bitmap=await createImageBitmap(await response.blob(),{imageOrientation:'flipY'});
  if(!alive){bitmap.close?.();return null}
  const tex=new T.Texture(bitmap);tex.flipY=false;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.repeat.set(AVENUE.roadWidth/4,AVENUE.length/4);tex.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;tex.anisotropy=lite?2:8;tex.needsUpdate=true;textures.push(tex);return tex;
 }
 const ready=Promise.all([image(asphaltDiff,true),image(asphaltNormal,false),image(asphaltARM,false)]).then(([map,normal,arm])=>{
  if(!alive||!map||!normal||!arm)return false;material.color.set('#ffffff');material.map=map;material.normalMap=normal;material.normalScale.set(.48,.48);material.roughnessMap=arm;material.aoMap=arm;material.aoMapIntensity=.6;material.metalness=0;material.needsUpdate=true;return true
 }).catch(err=>{console.warn('Palm Avenue PBR fallback:',err?.message);return false});
 return{material,ready,dispose(){alive=false;textures.forEach(t=>{t.image?.close?.();t.dispose()});material.dispose()}};
}
async function load(url){const r=await fetch(url);if(!r.ok)throw Error('Palm Avenue model unavailable');return (await new GLTFLoader().parseAsync(await r.arrayBuffer(),'')).scene}
function texturedFloor(kind){
 const size=64,data=new Uint8Array(size*size*4);let seed=kind==='grass'?31:49;
 const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296};
 for(let j=0;j<size;j++)for(let i=0;i<size;i++){
  const k=(j*size+i)*4;
  if(kind==='grass'){const n=random(),p=n<.08?-19:n*20;data[k]=Math.max(0,55+p);data[k+1]=Math.max(0,101+p);data[k+2]=Math.max(0,46+p)}
  else{const grout=i%16===0||j%16===0,n=random()*12;data[k]=grout?90:167+n;data[k+1]=grout?90:158+n;data[k+2]=grout?83:142+n}
  data[k+3]=255
 }
 const tex=new T.DataTexture(data,size,size);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.repeat.set(kind==='grass'?8:4,kind==='grass'?7:4);tex.needsUpdate=true;return tex
}
// Preserve the authored quantized root transforms by composing each entire source chain with placement wrapper matrix.
function placeInstances(target,source,placements,lite){
 source.updateMatrixWorld(true);const srcInv=source.matrixWorld.clone().invert();const grouped=new Map(),owned=[];
 for(const p of placements){if(!grouped.has(p.name))grouped.set(p.name,[]);grouped.get(p.name).push(p)}
 for(const [name,items] of grouped){
  const base=name==='__full__'?source:source.getObjectByName(name);if(!base)continue;
  base.traverse(o=>{if(!o.isMesh)return;const relative=srcInv.clone().multiply(o.matrixWorld),inst=new T.InstancedMesh(o.geometry,o.material,items.length);
   for(let i=0;i<items.length;i++){const p=items[i],pos=new T.Vector3(p.x,p.y||0,p.z),q=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),p.yaw||0),s=Array.isArray(p.scale)?new T.Vector3(...p.scale):new T.Vector3().setScalar(p.scale||1);inst.setMatrixAt(i,new T.Matrix4().compose(pos,q,s).multiply(relative))}
   inst.name='avenue-'+name+'-instances';inst.castShadow=!lite;inst.receiveShadow=true;inst.instanceMatrix.needsUpdate=true;inst.computeBoundingSphere();target.add(inst);owned.push(inst)
  })
 }
 return owned;
}
export function createPalmAvenue(scene,lite,colliders=[],sharedGreenery=null,weather={value:0,detail:{value:lite?0:2}}){
 const root=new T.Group();root.name='Palm Avenue / residential street';root.position.set(AVENUE.center.x,0,AVENUE.center.z);root.rotation.y=AVENUE.angle;scene.add(root);
 const ownMaterials=[],geometries=[],ownedSources=[],textures=[],lights=[],fallbacks=[],placements=[],batches=new Map(),staticMeshes=[],oldPlants=[],newPlants=[];
 const assets=sharedGreenery||createGreeneryAssets();let fallbackPlants=null,activePlantIds=new Set(),plantIndex=0,quality=lite?'low':'high';
 let alive=true,active=true,fallback=null;
 // Both LODs occupy the same planted site; detailed geometry is selected only after successful parse.
 function plant(old,next,kind){const id='avenue-plant-'+(++plantIndex);if(old)oldPlants.push({...old,id});newPlants.push({...next,id,kind});}
 function syncPlantFallback(){fallbackPlants?.setVisibleIds(new Set(oldPlants.map(p=>p.id).filter(id=>!activePlantIds.has(id))))}
 function mat(color,opts={}){const m=new T.MeshStandardMaterial({color,roughness:.84,...opts});ownMaterials.push(m);return m}
 const pavingMap=texturedFloor('paving'),grassMap=texturedFloor('grass');textures.push(pavingMap,grassMap);
 const grass=mat('#a4b69b',{map:grassMap}),pave=mat('#d7c5ac',{map:pavingMap}),walk=mat('#cabca5'),post=mat('#c7bdad'),wood=mat('#6b4934'),metal=mat('#353d46',{metalness:.35}),paint=mat('#f6e4be'),busPaint=mat('#2d6170'),glass=mat('#83b8c5',{transparent:true,opacity:.33,roughness:.16,metalness:.18});
 citySurface(grass,'terrain',weather);citySurface(pave,'concrete',weather);citySurface(walk,'concrete',weather);
 const addBox=(x,y,z,w,h,d,m)=>{const g=new T.BoxGeometry(w,h,d),o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=!lite&&h>.2;o.receiveShadow=true;root.add(o);geometries.push(g);if(!m.transparent)staticMeshes.push(o);return o};
 function collider(x,z,w,d,h,y=0){colliders.push(avenueBounds(x,z,w,d,h,y))}
 const L=AVENUE.length;
 // Sidewalks and asphalt are the real shared bridge geometry, not an overlapping second mesh.
 for(const side of [-1,1]){
  addBox(side*15.97,-.04,0,14.18,.14,L,grass);
  // A planted verge between pavement and front boundary.
  addBox(side*9.35,.015,0,.85,.07,L,grass);
  for(let j=0;j<4;j++){
   const z=-L/2+j*L/4;
   // Small stone joint details safely outside the drivable surface.
   addBox(side*9.05,.065,z,.08,.08,.16,post);
  }
  // Edge line keeps parked cars out of the moving lane; central dashes from actual road layout.
  addBox(side*6.48,.076,0,.10,.02,L-.7,paint);
 }
 for(let z=-L/2+7;z<L/2-6;z+=6)addBox(0,.076,z,.13,.02,2.3,paint);
 for(const z of CROSSINGS)for(let x=-5.8;x<=5.9;x+=1.16)addBox(x,.077,z,.66,.021,2.1,paint);
 for(const h of AVENUE_HOUSES){
  const sx=h.side;
  placements.push({name:h.model,x:h.x,y:.035,z:h.z,yaw:h.yaw,scale:h.scale});
  // Villa footprint and driveway are calculated against its actual measured source dimensions.
  collider(h.x,h.z,8.9,7.1,h.model==='VillaBalcony'?5.3:4.15);
  addBox(sx*12.1,.052,h.z,7.25,.055,2.85,pave);
  const gap=3.1,part=(h.lot-gap)/2-.15,offset=gap/2+part/2;
  for(const sign of [-1,1]){
   const z=h.z+sign*offset;
   placements.push({name:(h.id.endsWith('2')||h.id.endsWith('7'))?'Fence':'GardenWall',x:h.gateX,y:.03,z,yaw:Math.PI/2,scale:[part/4.2,.76,.82]});
   collider(h.gateX,z,.32,part,.95,.03);
   addBox(h.gateX,.57,h.z+sign*gap/2,.31,1.14,.31,post);collider(h.gateX,h.z+sign*gap/2,.31,.31,1.14);
   plant({name:'Hedge',x:sx*11.25,y:.03,z,yaw:Math.PI/2,scale:[Math.max(.3,part/4.2),.6,.7]},
    {name:'BougainvilleaHedge',x:sx*11.25,y:.005,z,yaw:Math.PI/2,scale:[part/5.538,.49,.28]},'hedge');
   collider(sx*11.25,z,.6,part,.75,.03);
  }
  const pz=h.z+h.lot*.36;
  plant({name:h.id.endsWith('3')?'PalmLean':'PalmTall',x:sx*12.65,y:.03,z:pz,yaw:h.side*1.2,scale:h.id.endsWith('1')?.78:.83},
   {name:h.id.endsWith('3')||h.id.endsWith('7')?'PalmRoyal':'PalmCoconut',x:sx*12.65,y:.03,z:pz,yaw:h.side*1.2,scale:h.id.endsWith('1')?.69:.73},'palm');
  collider(sx*12.65,pz,.40,.40,5.7);
  // Flower strip stays inside the existing verge, outside the bus bay, crosswalks and gate/driveway envelope.
  const fz=h.z-h.lot*.36;
  if(Math.abs(fz)<L/2-4.0&&Math.abs(fz-h.z)>2.0&&(sx<0||Math.abs(fz-BUS_STOP.z)>3.3)){
   plant(null,{name:'FlowerVerge',x:sx*9.35,y:.055,z:fz,yaw:Math.PI/2,scale:[.66,.48,.38]},'accent');
   if(h.id.endsWith('1')||h.id.endsWith('4')||h.id.endsWith('6')||h.id.endsWith('8'))plant(null,{name:'PottedTropical',x:sx*12.05,y:.03,z:fz,yaw:h.side*.5,scale:.37},'accent');
  }
  // Back hedge divides neighbouring gardens while preserving a small walkable lane into the pocket park.
  plant({name:'Hedge',x:sx*22.75,y:.03,z:h.z,yaw:Math.PI/2,scale:[.85,.64,.72]},
   {name:'BougainvilleaHedge',x:sx*22.75,y:.005,z:h.z,yaw:Math.PI/2,scale:[.65,.55,.32]},'hedge');
 }
 // Compact pocket park, not an invented district. Walkable path, shade palms, benches, low flowers.
 addBox(PARK.x,-.04,0,PARK.w,.14,PARK.d,grass);addBox(PARK.x,.049,0,2.1,.042,PARK.d,pave);
 for(const z of [-7,0,7]){
  plant({name:'PalmLean',x:PARK.x-2.2,y:.03,z,yaw:z*.11,scale:.88},
   {name:z===0?'BanyanCanopy':'PalmCoconut',x:PARK.x-2.2,y:.03,z,yaw:z*.11,scale:z===0?.47:.72},z===0?'tree':'palm');collider(PARK.x-2.2,z,.40,.40,z===0?3.5:5.1);
  addBox(PARK.x+1.8,.48,z,1.2,.12,1.95,wood);addBox(PARK.x+2.3,.86,z,.12,.67,1.95,wood);for(const zz of [-.67,.67])addBox(PARK.x+1.8,.24,z+zz,.11,.48,.11,metal);collider(PARK.x+1.8,z,1.25,2.05,1.13);
 }
 // Opening between the centre plots gives actual foot access to the park, no gate across path.
 addBox(-19.4,.037,0,17.1,.055,.9,pave);
 // Roadside bus shelter (scenic bus stop; boarding is not claimed).
 const bx=BUS_STOP.x,bz=BUS_STOP.z;
 addBox(bx,.26,bz,1.38,.22,3.95,pave);
 for(const zz of [-1.65,1.65]){addBox(bx,.26+1.16,bz+zz,.12,2.32,.12,metal);collider(bx,bz+zz,.18,.18,2.32,.26)}
 addBox(bx+.36,1.25,bz,.06,1.85,3.15,glass);addBox(bx,2.58,bz,1.42,.14,3.94,busPaint);
 addBox(bx+.19,.69,bz,.65,.13,2.4,wood);addBox(bx+.36,.47,bz,.15,.45,2.28,metal);collider(bx+.18,bz,.7,2.4,.8,.26);
 addBox(bx-.28,2.35,bz,.07,.38,3,busPaint);
 const c=document.createElement('canvas');c.width=512;c.height=96;const ctx=c.getContext('2d');ctx.fillStyle='#183d4a';ctx.fillRect(0,0,512,96);ctx.fillStyle='#ffedd2';ctx.font='bold 43px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('PALM AVENUE / BUS STOP',256,48,495);const sign=new T.CanvasTexture(c);textures.push(sign);const sm=new T.MeshBasicMaterial({map:sign});ownMaterials.push(sm);const sg=new T.PlaneGeometry(2.85,.34),so=new T.Mesh(sg,sm);so.position.set(bx-.326,2.35,bz);so.rotation.y=-Math.PI/2;root.add(so);geometries.push(sg);
 // Actual marked parallel parking is entirely outside the lane's vehicle envelope.
 const parkedFleet=createFleetVisuals(),parked=[];
 for(const [i,p] of PARKING.entries()){
  const side=Math.sign(p.x),w=2.22,d=5.05;
  addBox(p.x-side*w/2,.078,p.z,.055,.02,d,paint);
  for(const zz of [-d/2,d/2])addBox(p.x,.078,p.z+zz,w,.02,.055,paint);
  const holder=new T.Group();holder.position.set(p.x,.058,p.z);holder.rotation.y=p.yaw;root.add(holder);
  const proxy=parkedFleet.proxy(p.type,i,p.colour,lite),variant=proxy.userData.variant,b=FLEET_BODY_BOUNDS[variant];holder.add(proxy);
  collider(p.x,p.z,b.w,b.l,b.h,.058);parked.push({p,holder,proxy,variant,close:null,pending:false,retryAt:0});
 }
 // Real CC0 street lamps with a small night glow; shadows and material maps retained.
 for(const p of LAMP_PLACEMENTS){
  collider(p.x,p.z,.34,.34,3.9,.15);
  const glowG=new T.SphereGeometry(.10,8,6),glowMat=new T.MeshBasicMaterial({color:'#ffe3a6'}),glow=new T.Mesh(glowG,glowMat);glow.position.set(p.x,3.68,p.z);root.add(glow);geometries.push(glowG);ownMaterials.push(glowMat);glow.visible=false;lights.push(glow);
 }
 // The city-wide nearest-light pool already contains each of these six
 // fixture coordinates. Retain the visible lenses, not two duplicate globals.
 // Concrete barrier sits only behind the bus shelter, not on road/crossing.
 const barrier=[{name:'__full__',x:10.5,z:2.7,y:.035,yaw:Math.PI/2,scale:.78}];collider(10.5,2.7,.52,1.24,.66);
 // Fetch assets only inside drone mode; no modified source geometry or building-boundary seams.
 // Merge the authored static landscape primitives into material batches. Model meshes are separately instanced.
 for(const o of staticMeshes){o.updateMatrix();const key=o.material.uuid+'-'+o.castShadow,g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();g.applyMatrix4(o.matrix);if(!batches.has(key))batches.set(key,{m:o.material,shadow:o.castShadow,gs:[]});batches.get(key).gs.push(g);o.removeFromParent()}
 for(const b of batches.values()){const g=mergeGeometries(b.gs,false);b.gs.forEach(x=>x.dispose());if(g){const m=new T.Mesh(g,b.m);m.castShadow=b.shadow;m.receiveShadow=true;root.add(m);geometries.push(g)}}
 const greenery=createGreeneryLayer(root,assets,newPlants,{kind:'avenue',lite,onSelection(ids){activePlantIds=ids;syncPlantFallback()}});
 const lampLease=acquireStreetLampAsset(lampUrl);let lampMounted=false;
 const ready=Promise.all([load(kitUrl),lampLease.ready,load(barrierUrl)]).then(([kit,lamps,bar])=>{
  if(!alive){[kit,bar].forEach(disposeSource);return false}
  ownedSources.push(kit,bar);const villas=placeInstances(root,kit,placements,lite);
  fallbackPlants=createPlacementBatch(root,kit,oldPlants,{prefix:'avenue-old-greenery',tier:quality});syncPlantFallback();
  lampMounted=true;placeInstances(root,lamps,LAMP_PLACEMENTS.map(p=>({...p,name:'__full__'})),lite);placeInstances(root,bar,barrier,lite);
  root.userData.villaInstances=AVENUE_HOUSES.length;root.userData.instancedMeshes=villas.length;return true
 }).catch(e=>{
  if(!lampMounted)lampLease.dispose();console.warn('Palm Avenue model fallback:',e?.message);if(!alive)return false;
  fallback=createBazaarFrontage(root,AVENUE_HOUSES.map(h=>({model:h.model==='VillaBalcony'?'House_3':'House_2',x:h.x,y:.035,z:h.z,yaw:h.yaw,scale:.82})),lite);fallback.ready.catch(()=>{});return false
 });
 function disposeSource(source){const gs=new Set(),ms=new Set(),ts=new Set();source.traverse(o=>{if(o.isMesh){gs.add(o.geometry);for(const m of [].concat(o.material)){ms.add(m);for(const v of Object.values(m))if(v?.isTexture)ts.add(v)}}});gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());ts.forEach(t=>{t.source?.data?.close?.();t.dispose()})}
 function environment(time){const night=time==='night';for(const g of lights)g.visible=night}
 return {root,ready,greenery,greeneryReady:greenery.ready,walkSurface:avenueWalkSurface,interactionPoints:AVENUE_INTERACTIONS,environment,
  setGraphics(tier){quality=tier;greenery.setTier(tier);fallbackPlants?.setTier(tier)},
  update(s){root.visible=Math.hypot(s.x-AVENUE.center.x,s.z-AVENUE.center.z)<220;const local=toLocal(s.x,s.z);greenery.update(local);if(!root.visible)return;
   for(const v of parked){const near=fleetDetailWanted(quality,Math.hypot(v.p.x-local.x,v.p.z-local.z,s.y||0),!!v.close?.root.visible);
    if(near&&!v.close&&!v.pending&&Date.now()>=v.retryAt){v.pending=true;parkedFleet.closeModel(v.holder,v.variant,quality==='low',v.p.colour).then(m=>{if(!m)return;if(!alive){m.root.removeFromParent();return}m.root.visible=false;v.close=m}).catch(e=>{v.retryAt=Date.now()+22000;console.warn('Parked car keeps silhouette:',e?.message)}).finally(()=>{v.pending=false})}
    if(v.close){v.close.root.visible=near;v.proxy.visible=!near;}
   }
  },
  dispose(){alive=false;parkedFleet.dispose();greenery.dispose();fallbackPlants?.dispose();if(!sharedGreenery)assets.dispose();root.removeFromParent();fallback?.dispose?.();lampLease.dispose();ownedSources.forEach(disposeSource);geometries.forEach(g=>g.dispose());ownMaterials.forEach(m=>m.dispose());textures.forEach(t=>t.dispose())}};
}
