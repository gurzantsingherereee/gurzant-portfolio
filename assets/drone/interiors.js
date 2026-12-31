import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import portrait from '../portrait.webp';
import { projects } from './projects.js';
import {OFFICE_INTERIORS} from './career-story.js';
import {furnishInterior} from './interior-furnishings.js';
import {buildHospitality,HOSPITALITY_THEMES} from './hospitality-interiors.js';
import {makePerson} from './npc-characters.js';
import {createLicensedDanceCast,danceFloorContext} from './dance-session.js';
import {createVenueHost} from './venue-host.js';
import {buildCareerOffice} from './career-interiors.js';
import {fitMedia,mediaAspect,createVideoSurface} from './campaign-media.js';
import {buildKothi,KOTHI_ROOMS} from './kothi-interior.js';
import {polishWorkspace} from './workspace-finishes.js';
export const INTERIORS=[
 {id:'house',name:"Gurzant’s house",description:'Original fictional house with living room, kitchen, two bedrooms and a separate studio. Personal decor and Goldie likeness are illustrative, not real-home documentation.'},
 {id:'studio',name:'Creative studio',description:'Screening room, rotating product forms and artwork from the portfolio.'},
 {id:'gallery',name:'Creative gallery',description:'Original portfolio campaign banners and product motion. Separate street photography originals are pending.'},
 {id:'retail-demo',name:'AIR Retail Preview',description:'Original fictional high-street display room for real public portfolio campaigns; not a shop selling real merchandise.'},
 {id:'music',name:'Record & music shop',description:'Original fictional shop. No unlicensed recordings or album artwork added.'},
 {id:'disco',name:'Night District disco',description:'Original neon scene, slow floor lights, DJ and motion screening.'},
 {id:'cafe',name:'Creative café',description:'Chai counter, rooftop fairy lights and journal menu.'},
 ...OFFICE_INTERIORS
];
export function buildInterior(type,textures,logo,{interactionId=null,humanUpgraderFactory}={}){
 const scene=new T.Scene();scene.background=new T.Color('#2b2929');const camera=new T.PerspectiveCamera(52,1,.1,60);camera.position.set(0,3.2,10);camera.lookAt(0,1.6,-3);
 const own=[],rotating=[],dancers=[],roomPeople=[],floorLights=[],motionItems=[];let roomMotion=null,motionIndex=0,roomCleanup=null;const roomMaterials=new Map();const mat=c=>{if(!roomMaterials.has(c))roomMaterials.set(c,new T.MeshStandardMaterial({color:c,roughness:.8}));return roomMaterials.get(c)};
 function mesh(g,m,x,y,z){const o=new T.Mesh(g,typeof m==='string'?mat(m):m);o.position.set(x,y,z);scene.add(o);return o}
 const box=(x,y,z,w,h,d,c)=>mesh(new T.BoxGeometry(w,h,d),c,x,y,z);
 const cyl=(x,y,z,r,h,c)=>mesh(new T.CylinderGeometry(r,r,h,24),c,x,y,z);
 function screen(tex,x,y,z,w,h,aspect=null){const native=aspect||(tex?.image?.width&&tex?.image?.height?tex.image.width/tex.image.height:w/h),size=fitMedia(w,h,native);const m=new T.MeshBasicMaterial({map:tex,toneMapped:false,fog:false});return mesh(new T.PlaneGeometry(size.w,size.h),m,x,y,z)}
 function workScreen(item,x,y,z,w,h,{motion=false}={}){if(!item)return null;const source=motion&&item.id==='haldirams'?'haldirams-motion':item.id,tex=textures.get(source)||textures.get(item.id);if(!tex)return null;const a=mediaAspect(source),face=screen(tex,x,y,z,w,h,a);if(motion&&item.video)motionItems.push({item,face,width:face.geometry.parameters.width,height:face.geometry.parameters.height});return face}
 function label(text,x,y,z,w,h){
  const c=document.createElement('canvas');
  if(type==='house'){c.width=640;c.height=200;const ctx=c.getContext('2d');ctx.fillStyle='#f7ead9';ctx.fillRect(0,0,640,200);ctx.fillStyle='#282828';ctx.font='bold 46px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,320,100,600)}
  else{
   // Physical signs have their intended aspect rather than a stretched 640×200 strip.
   const aspect=w/h;c.width=Math.min(1024,Math.max(192,Math.round(88*aspect)));c.height=Math.max(32,Math.round(c.width/aspect));
   const ctx=c.getContext('2d'),dark=type==='disco';ctx.fillStyle=dark?'#292733':'#d4cdc2';ctx.fillRect(0,0,c.width,c.height);ctx.fillStyle=dark?'#e4d8ca':'#282a26';ctx.font='bold '+Math.round(c.height*.59)+'px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,c.width/2,c.height/2,c.width*.94);
  }
  const tex=new T.CanvasTexture(c);if(type!=='house')tex.colorSpace=T.SRGBColorSpace;own.push(tex);return screen(tex,x,y,z,w,h,w/h)
 }
 let kit=null;
 if(type==='house'){
  const hemi=new T.HemisphereLight('#fff1d0','#ac8f74',2.4),light=new T.DirectionalLight('#ffa971',3);light.position.set(-5,7,4);scene.add(hemi,light);
  box(0,-.25,-2,16,.5,17,'#8d7761');box(0,3,-10,16,6,.35,'#d5c0a5');box(-8,3,-2,.3,6,16,'#ae947d');box(8,3,-2,.3,6,16,'#9a9a8c');
  for(let x=-6;x<=6;x+=3)box(x,5.55,-5,.13,.1,6,'#f7d39e');
 }else kit=furnishInterior({type:type==='retail-demo'?'gallery':type,scene,mesh,box,cyl,own,theme:HOSPITALITY_THEMES[type]||null});
 function roundedPanel(x,y,z,w,h,d,c){return kit.rounded(x,y,z,w,h,d,kit.mat(c),.045)}
 function wallWork(item,side,z,y,w,h){
  if(!item)return null;
  const dims=fitMedia(w,h,mediaAspect(item.id));
  box(side*7.72,y,z,.12,dims.h+.15,dims.w+.16,kit.mat('#514d47'));
  const face=workScreen(item,side*7.642,y,z,w,h);
  if(face)face.rotation.y=-side*Math.PI/2;
  const caption=label(item.name,side*7.643,y-dims.h/2-.17,z,Math.max(1.05,dims.w),.245);caption.rotation.y=-side*Math.PI/2;
  return face;
 }
 function addRoomPerson(variant,x,z,dance=false,y=0){
  const o=makePerson(variant,null,'interior:'+variant+':'+x+':'+z);o.position.set(x,y,z);scene.add(o);
  // A room has its own material instance; its disposal cannot invalidate the
  // shared outdoor resident material. Existing articulated geometry, no fetch.
  const ch=o.userData.character;ch.mesh.geometry=ch.mesh.geometry.clone();ch.mesh.material=ch.mesh.material.clone();ch.mesh.castShadow=false;
  if(dance)dancers.push(o);if(type==='disco')roomPeople.push(o);return o;
 }
 if(type.startsWith('office-')){buildCareerOffice({type,scene,screen,label,box,cyl,mesh,textures,own,kit,workScreen})
 }else if(type==='house'){
  const tx=new T.TextureLoader().load(portrait);tx.colorSpace=T.SRGBColorSpace;own.push(tx);
  roomCleanup=buildKothi({scene,box,cyl,mesh,label,screen,workScreen,projects,logo,portraitTexture:tx});
 }else if(type==='studio'){
  const featured=projects.find(p=>p.id==='haldirams-motion');
  roundedPanel(0,2.32,-9.69,5.7,2.48,.14,'#232927');
  workScreen(featured,0,2.29,-9.58,5.45,2.32,{motion:true});
  label('SCREENING / PRODUCTS IN MOTION',0,.81,-9.59,5.1,.25);
  // Two low client-review benches and a material sample island; central
  // corridor remains open from entry to the motion display.
  for(const x of [-4.8,4.8]){
   kit.sofa(x,1.15,2.2,Math.PI);kit.rug(x,.05,2.45,3.25,'#605c50');kit.table(x,-1.05,.48,.43);
   kit.rounded(x,.47,-5.5,2.35,.92,2.05,kit.wood,.07);
   kit.rounded(x,.975,-5.5,2.56,.12,2.25,kit.metal,.04);
  }
  // Three original unbranded form studies stay on their own turntables.
  // The real project work is on the separately identified artwork walls.
  for(let i=0;i<3;i++){
   const x=-5.6+i*.65;kit.cylinder(x,1.07,-5.5,.27,.27,.055,kit.mat('#d9d8ca',.42),18);
   const m=kit.mat(['#b5866e','#aab4b0','#465c59'][i],.50+i*.1,.10);
   let o;if(i===0)o=kit.rounded(x,1.44,-5.5,.40,.67,.40,m,.14);
   else if(i===1)o=kit.cylinder(x,1.39,-5.5,.28,.19,.57,m,20);
   else o=kit.rounded(x,1.34,-5.5,.46,.50,.34,m,.10);
   rotating.push(o);
  }
  for(let i=0;i<4;i++){const x=4.2+(i%2)*.82,z=-5.92+Math.floor(i/2)*.65;kit.rounded(x,1.09,z,.72,.12,.52,kit.mat(['#aea091','#b88b74','#718780','#d2c2a6'][i]),.025)}
  label('FORM STUDIES / ORIGINAL GAME PROPS',-4.85,1.80,-9.68,3.45,.26);label('MATERIAL LIBRARY',4.85,1.80,-9.68,3.45,.26);
  const works=['haldirams','havells','28-black','khoob','bestor','newatoms','mutantishere','studies'];
  for(let i=0;i<works.length;i++){
   const side=i%2?1:-1,z=-7.5+Math.floor(i/2)*3.25;
   wallWork(projects.find(p=>p.id===works[i]),side,z,2.05,2.72,1.95);
  }
  // Accessible central review desk with unbranded colour swatches,
  // notebook, and a real physical monitor instead of floating work panels.
  const workstationStart=scene.children.length;kit.rug(0,1.50,4.25,3.2,'#74786b');
  kit.rounded(0,.78,1.42,3.10,.12,1.36,kit.wood,.05);
  for(const x of [-1.35,1.35])for(const z of [.91,1.93])kit.link([x,.73,z],[x,.02,z],.042,kit.metal);
  for(const x of [-1.0,1.0])kit.chair(x,2.70,Math.PI);
  kit.rounded(-.54,.86,1.69,.69,.041,.44,kit.mat('#c6bdac'),.02);
  for(let j=0;j<5;j++)kit.rounded(.42+j*.19,.87,1.80,.16,.055,.40,kit.mat(['#ad6951','#d4ad75','#9ca88e','#637a7b','#595e65'][j]),.012);
  kit.rounded(0,.91,.92,.81,.075,.38,kit.metal,.02);box(0,1.08,.82,.12,.28,.13,kit.metal);kit.rounded(0,1.36,.82,1.15,.61,.085,kit.mat('#262d2d'),.035);box(0,1.36,.87,1.04,.50,.019,kit.mat('#465759'));
  // Workstation sits to the left: the entry's direct screening sightline is intact.
  for(const o of scene.children.slice(workstationStart))o.position.x-=2.05;
  kit.plant(-6.7,-8.4);kit.plant(6.7,4.5);
 }else if(type==='gallery'||type==='retail-demo'){
  // Eye-level, museum-style printed work: every existing image gets an
  // individual physically mounted, non-stretched display.
  const featured=(type==='retail-demo'?['haldirams-motion','haldirams','everyuth','khoob']:['haldirams-motion','bestor','newatoms','28-black']).map(id=>projects.find(p=>p.id===id));
  for(let i=0;i<featured.length;i++){
   const item=featured[i],x=-5.65+i*3.77,y=2.2;
   const source=i===0?'haldirams-motion':item.id,dims=fitMedia(3.12,2.12,mediaAspect(source));
   roundedPanel(x,y,-9.69,dims.w+.16,dims.h+.15,.14,'#5b5650');
   workScreen(item,x,y,-9.58,3.12,2.12,{motion:type==='retail-demo'?i===0:i<2});
   label(item.name,x,y-dims.h/2-.22,-9.59,dims.w,.27);
  }
  label(type==='retail-demo'?'AIR / PUBLIC RETAIL CAMPAIGNS':'GURZANT / CAMPAIGN & MOTION GALLERY',0,3.89,-9.66,10,.40);
  const rest=projects.filter(p=>p.image&&!featured.includes(p));
  for(let i=0;i<rest.length;i++){const side=i%2?1:-1,z=-8.1+Math.floor(i/2)*2.50;wallWork(rest[i],side,z,2.05,2.27,1.96)}
  // Refined museum seating / showroom plinths within the two original
  // furnishing footprints. No wall display or central sightline obstructed.
  for(const z of [-3.5,2]){
   if(type==='retail-demo'){
    kit.rounded(0,.41,z,2.90,.77,1.04,kit.mat('#d0c3ad',.83),.065);
    kit.rounded(0,.82,z,2.97,.07,1.10,kit.wood,.025);
    for(const x of [-.90,0,.90]){kit.cylinder(x,.88,z,.23,.25,.06,kit.metal,16);
     kit.rounded(x,1.07,z,.34,.32,.36,kit.mat(x===0?'#b89961':'#c6b8a4',.68),.065);
     kit.rounded(x,1.25,z,.24,.06,.26,kit.mat('#655b49',.61),.025);}
   }else{
    kit.rounded(0,.41,z,2.90,.14,1.04,kit.wood,.05);
    for(const x of [-1.17,1.17])for(const dz of [-.34,.34])kit.link([x,.37,z+dz],[x,.025,z+dz],.042,kit.metal);
    for(const x of [-.90,0,.90])kit.rounded(x,.57,z,.86,.20,.96,kit.fabric,.07);
   }
  }
  label(type==='retail-demo'?'Fictional display room · no real shopping or transactions':'Campaign archive · street photography originals pending',0,.35,-9.55,9.5,.28);
 }else if(HOSPITALITY_THEMES[type]){
  buildHospitality({type,scene,kit,box,mesh,label,wallWork,workScreen,roundedPanel,projects,addRoomPerson,rotating,floorLights});
 }
 polishWorkspace({type,scene,kit,own,box,mesh});
 // First-person room movement uses the actual rendered furniture bounds. The room
 // front is open but movement is intentionally confined to the modeled walkable floor.
 scene.updateMatrixWorld(true);
 const blockers=[];scene.traverse(o=>{const c=o.userData.collisionBounds;if(c)blockers.push(new T.Box3(new T.Vector3(c.minX,c.minY,c.minZ),new T.Vector3(c.maxX,c.maxY,c.maxZ)));if(!o.isMesh||!o.geometry||!o.visible||o.userData.visualOverlayOnly===true)return;const b=new T.Box3().setFromObject(o);if(b.max.y>.28&&b.min.y<1.52&&b.max.x-b.min.x>.06&&b.max.z-b.min.z>.06)blockers.push(b)});
 // House static furniture and partitions share material batches. Collision bounds
 // above are captured from the individual real furniture/doors BEFORE batching, not
 // from a coarse merged AABB. Keep all images, video screens and the skinned dog separate.
 if(type==='house'){
  const batches=new Map();
  for(const o of [...scene.children]){if(!o.isMesh||o.isSkinnedMesh||o.material?.map||o.material?.transparent||!o.geometry?.attributes?.uv)continue;const key=o.material;const row=batches.get(key)||[];row.push(o);batches.set(key,row)}
  for(const [material,objects] of batches){if(objects.length<2)continue;const chunks=objects.map(o=>{const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();g.applyMatrix4(o.matrixWorld);return g}),merged=mergeGeometries(chunks,false);chunks.forEach(g=>g.dispose());if(!merged)continue;for(const o of objects){o.removeFromParent();o.geometry.dispose()}const m=new T.Mesh(merged,material);m.name='Kothi static architectural batch';scene.add(m)}
 }
 if(type!=='house'){
  const changing=new Set(rotating),batches=new Map();
  for(const o of [...scene.children]){
   if(!o.isMesh||o.isSkinnedMesh||changing.has(o)||o.material?.transparent||!o.material?.isMeshStandardMaterial||o.material.map&&!o.material.userData.roomFinish||!o.geometry.attributes.uv)continue;
   const row=batches.get(o.material)||[];row.push(o);batches.set(o.material,row);
  }
  for(const [material,objects] of batches){
   if(objects.length<2)continue;
   const chunks=objects.map(o=>{const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();g.applyMatrix4(o.matrixWorld);return g}),merged=mergeGeometries(chunks,false);chunks.forEach(g=>g.dispose());if(!merged)continue;
   for(const o of objects){o.removeFromParent();o.geometry.dispose()}
   const m=new T.Mesh(merged,material);m.name='Interior furnished architecture batch';scene.add(m);
  }
 }
 const danceMats=[...new Set(floorLights.map(o=>o.material))];let nextDanceUpdate=-Infinity;
 function walkable(x,z){if(x<-7.35||x>7.35||z<-9.30||z>6.15)return false;return !blockers.some(b=>x>b.min.x-.24&&x<b.max.x+.24&&z>b.min.z-.24&&z<b.max.z+.24)}
 const venue=createVenueHost({room:type,interactionId,scene,camera,walkable,addBlocker:b=>blockers.push(b)});
 const danceCast=type==='disco'?createLicensedDanceCast(roomPeople,dancers,{upgraderFactory:humanUpgraderFactory}):null;
 function enterWalk(){let spawn=[0,5.75];outer:for(const z of [5.75,5,4.5,3.5,2.5])for(const x of [0,-1.5,1.5,-3,3,-5,5])if(walkable(x,z)){spawn=[x,z];break outer}camera.position.set(spawn[0],1.65,spawn[1]);camera.lookAt(spawn[0],1.65,spawn[1]-4);}
 function walkView(yaw,amount=0,strafe=0,pitch=0){
  const dx=Math.sin(yaw),dz=-Math.cos(yaw),mx=dx*amount+Math.cos(yaw)*strafe,mz=dz*amount+Math.sin(yaw)*strafe;
  const steps=Math.max(1,Math.ceil(Math.hypot(mx,mz)/.10));
  // Sweep both components in small increments; sliding preserves furniture and
  // door collisions even when walking diagonally or strafing sideways.
  for(let i=0;i<steps;i++){const x=camera.position.x+mx/steps,z=camera.position.z+mz/steps;if(walkable(x,z)){camera.position.x=x;camera.position.z=z}else{if(walkable(x,camera.position.z))camera.position.x=x;if(walkable(camera.position.x,z))camera.position.z=z;}}
  camera.lookAt(camera.position.x+dx*4,1.65+Math.tan(pitch)*4,camera.position.z+dz*4);
 }
 return {scene,camera,enterWalk,walkView,walkable,venueContext:()=>type==='disco'?danceFloorContext(camera):venue?.context()||null,danceContext:()=>type==='disco'?danceFloorContext(camera):null,danceStats:()=>danceCast?.stats()||null,venueStats:()=>venue?.stats()||{residents:0,activeRig:0,cachedSources:0},greetVenue:()=>venue?.greet(),rooms:type==='house'?KOTHI_ROOMS:[],greetGoldie(){roomCleanup?.greet?.()},commandGoldie(name){return roomCleanup?.command?.(name)||false},motionCount:motionItems.length,get motionPlaying(){return !!roomMotion},playMotion(status,next=false,present){if(!motionItems.length)return false;if(roomMotion){roomMotion.dispose();roomMotion=null;if(!next)return false;motionIndex=(motionIndex+1)%motionItems.length}roomMotion=createVideoSurface({...motionItems[motionIndex],status,present});return true},stopMotion(){roomMotion?.dispose();roomMotion=null},update(t,{danceState=null,reducedMotion=false}={}){venue?.update(t);roomCleanup?.update?.(t);for(const o of rotating)if(!(type==='disco'&&reducedMotion))o.rotation.y=t*.6;if(danceCast)danceCast.update(t,danceState,reducedMotion);else if(t>=nextDanceUpdate||t<nextDanceUpdate-.3){nextDanceUpdate=t+.10;dancers.forEach((d,i)=>{d.rotation.y=Math.sin(t*.9+i)*.36;d.userData.character.animate(t*.8,.42,i*1.6)})};for(const [i,m] of danceMats.entries())m.emissiveIntensity=reducedMotion?.28:.24+.06*(1+Math.sin(t*.64+i*.65))},resize(w,h){camera.aspect=w/Math.max(1,h);camera.updateProjectionMatrix()},dispose(){roomMotion?.dispose();roomMotion=null;danceCast?.dispose();venue?.dispose();roomCleanup?.dispose();const materials=new Set();scene.traverse(o=>{if(o.isMesh){if(type!=='house'&&o.isSkinnedMesh)o.skeleton.dispose();o.geometry.dispose();for(const m of [].concat(o.material))materials.add(m)}});materials.forEach(m=>m.dispose());own.forEach(t=>t.dispose())}}
}
