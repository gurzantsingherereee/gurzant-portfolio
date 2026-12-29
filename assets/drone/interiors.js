import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import portrait from '../portrait.webp';
import { projects } from './projects.js';
import {OFFICE_INTERIORS} from './career-story.js';
import {furnishInterior} from './interior-furnishings.js';
import {makePerson} from './npc-characters.js';
import {createVenueHost} from './venue-host.js';
import {buildCareerOffice} from './career-interiors.js';
import {fitMedia,mediaAspect,createVideoSurface} from './campaign-media.js';
import {buildKothi,KOTHI_ROOMS} from './kothi-interior.js';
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
export function buildInterior(type,textures,logo,{interactionId=null}={}){
 const scene=new T.Scene();scene.background=new T.Color('#2b2929');const camera=new T.PerspectiveCamera(52,1,.1,60);camera.position.set(0,3.2,10);camera.lookAt(0,1.6,-3);
 const own=[],rotating=[],dancers=[],floorLights=[],motionItems=[];let roomMotion=null,motionIndex=0,roomCleanup=null;const roomMaterials=new Map();const mat=c=>{if(!roomMaterials.has(c))roomMaterials.set(c,new T.MeshStandardMaterial({color:c,roughness:.8}));return roomMaterials.get(c)};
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
 }else kit=furnishInterior({type:type==='retail-demo'?'gallery':type,scene,mesh,box,cyl,own});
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
  const o=makePerson(variant);o.position.set(x,y,z);scene.add(o);
  // A room has its own material instance; its disposal cannot invalidate the
  // shared outdoor resident material. Existing articulated geometry, no fetch.
  const ch=o.userData.character;ch.mesh.material=ch.mesh.material.clone();ch.mesh.castShadow=false;
  if(dance)dancers.push(o);return o;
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
  // Recessed benches permit a quiet view of the prints; no opaque divider or
  // high furniture impedes their view corridors.
  for(const z of [-3.5,2]){kit.rounded(0,.34,z,2.9,.49,1.04,kit.wood,.10);kit.rounded(0,.61,z,2.72,.15,.96,kit.fabric,.07)}
  label(type==='retail-demo'?'Fictional display room · no real shopping or transactions':'Campaign archive · street photography originals pending',0,.35,-9.55,9.5,.28);
 }else if(type==='disco'){
  label('AIR / NIGHT SESSION',0,3.58,-9.68,5.1,.39);
  roundedPanel(0,2.57,-9.69,5.0,1.25,.12,'#171921');
  for(const x of [-1.8,-.6,.6,1.8])box(x,2.57,-9.59,.055,.94,.04,kit.emitter('#c480b4',.68));
  box(0,.11,-7.95,7,.22,3.4,'#373440');kit.rounded(0,.87,-7.3,4.1,1.1,1.4,kit.mat('#27282f'),.07);
  kit.rounded(0,1.455,-7.3,4.23,.09,1.5,kit.metal,.025);
  for(let i=0;i<2;i++){const x=-1+i*2;kit.rounded(x,1.53,-7.38,1.12,.065,.78,kit.mat('#171a23'),.015);kit.cylinder(x,1.578,-7.38,.30,.30,.036,kit.mat('#53606b',.35,.3),24)}
  for(let j=0;j<8;j++)kit.cylinder(-.38+j*.108,1.54,-6.91,.028,.028,.042,kit.mat('#adb2be'),8);
  addRoomPerson('performer',0,-8.22,false,.22).rotation.y=Math.PI;
  const mb=mesh(new T.IcosahedronGeometry(.48,2),kit.mat('#b2b9d1',.28,.65),0,3.38,-2.7);rotating.push(mb);
  kit.link([0,3.87,-2.7],[0,4.2,-2.7],.014,kit.metal);
  // Calm, continuous two-material floor animation. Floor panels stay below
  // walker collision height and leave a continuous perimeter aisle.
  const mats=['#554970','#375367'].map(c=>new T.MeshStandardMaterial({color:c,emissive:c,emissiveIntensity:.25,roughness:.54}));
  const danceFloor=box(0,.027,-2.35,7.54,.045,7.23,kit.mat('#272c36',.65));danceFloor.name='Recessed dance floor';
  for(let i=0;i<7;i++)for(let j=0;j<7;j++)floorLights.push(box(-3.15+i*1.05,.054,-5.5+j*1.05,1.005,.016,1.005,mats[(i+j)%2]));
  for(let j=0;j<3;j++)addRoomPerson(j%2?'curator':'performer',-2.4+j*2.4,-1.55-j%2*1.45,true,.085);
  // Side lounges, black felt panels and a small service bar.
  for(const side of [-1,1]){
   kit.sofa(side*6.24,-2.0,3.2,-side*Math.PI/2);kit.table(side*5.09,-2.0,.45,.47);
   kit.sofa(side*6.24,2.8,2.6,-side*Math.PI/2);kit.table(side*5.12,2.8,.40,.47);
   for(let i=0;i<9;i++)box(side*7.70,2.4,-5.9+i*.56,.14,1.64,.34,kit.mat(i%3?'#3b3648':'#473b52'));
   const item=projects.find(p=>p.video&&p.id===(side<0?'haldirams-motion':'bestor'));
   roundedPanel(side*5.58,2.7,-9.69,3.15,2.15,.10,'#171b23');
   if(item)workScreen(item,side*5.58,2.7,-9.60,2.94,1.94,{motion:true});
  }
  kit.rounded(-5.65,.56,-8.25,3.8,1.06,1.15,kit.wood,.09);kit.rounded(-5.65,1.09,-8.25,4.0,.12,1.31,kit.mat('#4f5962',.35),.05);
 }else if(type==='cafe'){
  label('AIR / CHAI & NOTES',0,3.29,-9.68,5.8,.39);
  // Solid walnut service bar at a true standing height.
  kit.rounded(0,.54,-7.30,7.5,1.08,1.32,kit.wood,.07);kit.rounded(0,1.13,-7.30,7.68,.10,1.5,kit.mat('#cdb89c',.48),.04);
  for(let i=0;i<23;i++)box(-3.46+i*.313,.60,-6.62,.085,1.00,.055,kit.mat('#6c442e'));
  // Working back counter: coffee boiler, tea equipment, ceramic mugs and shelves.
  kit.rounded(0,.51,-9.10,7.5,.99,1.05,kit.wood,.04);kit.rounded(0,1.035,-9.10,7.65,.10,1.15,kit.mat('#b6a28a',.50),.04);
  kit.rounded(-2.35,1.34,-9.08,.91,.51,.50,kit.metal,.07);kit.rounded(-2.35,1.62,-9.08,.88,.09,.48,kit.brass,.025);
  for(let j=0;j<3;j++)kit.mug(-2.65+j*.28,1.13,-8.62,'#e2d4c1');
  for(let i=0;i<2;i++){box(1.80,1.65+i*.57,-9.45,3.30,.10,.50,kit.wood);for(let j=0;j<5;j++)kit.mug(.46+j*.65,1.71+i*.57,-9.42,j%2?'#b78d69':'#e3d3bb')}
  for(let j=0;j<4;j++)kit.mug(-2.35+j*1.35,1.18,-7.18,j%2?'#b79b7f':'#e3d5be');
  label('JOURNAL / DESIGN NOTES',-3.6,2.65,-9.66,3.86,.35);label('CHAI · COFFEE · CREATIVE CONVERSATION',0,2.24,-9.66,3.05,.25);
  for(const side of [-1,1]){
   // Proper banquettes, rounded tops and two chairs facing each table.
   for(const z of [-3.65,.03,3.75]){
    kit.sofa(side*6.22,z,2.75,-side*Math.PI/2);kit.table(side*4.45,z,.67);kit.chair(side*3.15,z,side*Math.PI/2);
    kit.mug(side*4.45+.18,.76,z-.17);kit.mug(side*4.45-.19,.76,z+.18,'#ba9079');
   }
   kit.plant(side*6.78,-8.45,.30,1.15);
   kit.plant(side*6.95,5.48,.35,1.35);
  }
  // Two smaller center seating islands give the cafe useful density while
  // retaining a continuous central aisle between the rounded tables.
  for(const side of [-1,1]){
   kit.table(side*1.46,1.24,.56);kit.chair(side*1.46,2.27,Math.PI);kit.chair(side*1.46,.20,0);
   kit.mug(side*1.46,.76,1.24,'#c4ad90');
   kit.rug(side*1.46,1.24,1.64,2.47,'#92806d');
  }
  kit.rug(0,4.60,4.5,2.15,'#8b7860');kit.rug(0,-4.64,3.8,1.12,'#98775b');
  // Framed original public campaign work on café walls; no new assets.
  wallWork(projects.find(p=>p.id==='haldirams'),-1,-4.60,2.41,2.0,1.46);
  wallWork(projects.find(p=>p.id==='act-ii'),1,-4.60,2.41,2.0,1.46);
  for(const z of [-.4,3.2]){
   for(let i=0;i<=18;i++)mesh(new T.SphereGeometry(.037,8,5),kit.emitter('#ffdb9d',.88),-6.4+i*.71,3.24-Math.sin(Math.PI*i/18)*.23,z);
  }
 }else if(type==='music'){
  label('AIR / RECORDS & LISTENING',0,3.32,-9.68,6.5,.38);
  // Record sleeves are plain original fictional color studies: no copyrighted
  // album logos or music assets. Shelves, turntable and speakers are physical.
  for(const side of [-1,1])for(let i=0;i<2;i++){
   const x=side*(2.05+i*3.68),z=-8.77;
   kit.rounded(x,.55,z,3.05,1.1,.84,kit.wood,.05);kit.rounded(x,1.12,z,3.12,.095,.93,kit.metal,.025);
   for(let j=0;j<4;j++){const xx=x-1.20+j*.80;
    kit.rounded(xx,1.46,z-.06,.70,.62,.14,kit.mat(['#a96a51','#8e9b92','#c7ac80','#5e7372'][j]),.015);
    const disc=kit.cylinder(xx,1.46,z+.041,.25,.25,.018,kit.mat('#27292b',.48),28);disc.rotation.x=Math.PI/2;
    const center=kit.cylinder(xx,1.46,z+.052,.074,.074,.012,kit.mat('#c3ae83',.72),18);center.rotation.x=Math.PI/2;
   }
  }
  for(let s of [-1,1]){
   kit.rounded(s*6.3,.94,-3.45,1.46,1.84,.67,kit.wood,.065);
   for(const yy of [1.18,.63]){const d=kit.cylinder(s*6.30,yy,-3.10,yy<1?.29:.20,yy<1?.29:.20,.06,kit.mat('#343738',.6),20);d.rotation.x=Math.PI/2}
   kit.sofa(s*5.65,1.7,2.95,-s*Math.PI/2);kit.table(s*4.35,1.7,.49,.48);kit.plant(s*6.95,4.9);
  }
  kit.rounded(0,.52,-4.8,3.3,.98,1.5,kit.wood,.07);kit.rounded(0,1.02,-4.8,3.42,.09,1.62,kit.mat('#b0a28d',.52),.03);
  kit.rounded(0,1.105,-4.8,1.35,.12,.95,kit.mat('#303434',.45),.045);
  kit.cylinder(-.12,1.18,-4.82,.36,.36,.036,kit.mat('#2b3031',.48),32);
  kit.link([.48,1.18,-5.08],[.32,1.23,-4.87],.025,kit.brass);kit.link([.32,1.23,-4.87],[.13,1.18,-4.70],.017,kit.brass);
  label('Original shop · portfolio soundtrack via existing controls',0,2.63,-9.68,10,.27);
 }
 // First-person room movement uses the actual rendered furniture bounds. The room
 // front is open but movement is intentionally confined to the modeled walkable floor.
 scene.updateMatrixWorld(true);
 const blockers=[];scene.traverse(o=>{const c=o.userData.collisionBounds;if(c)blockers.push(new T.Box3(new T.Vector3(c.minX,c.minY,c.minZ),new T.Vector3(c.maxX,c.maxY,c.maxZ)));if(!o.isMesh||!o.geometry||!o.visible)return;const b=new T.Box3().setFromObject(o);if(b.max.y>.28&&b.min.y<1.52&&b.max.x-b.min.x>.06&&b.max.z-b.min.z>.06)blockers.push(b)});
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
 const danceMats=[...new Set(floorLights.map(o=>o.material))];
 function walkable(x,z){if(x<-7.35||x>7.35||z<-9.30||z>6.15)return false;return !blockers.some(b=>x>b.min.x-.24&&x<b.max.x+.24&&z>b.min.z-.24&&z<b.max.z+.24)}
 const venue=createVenueHost({room:type,interactionId,scene,camera,walkable,addBlocker:b=>blockers.push(b)});
 function enterWalk(){let spawn=[0,5.75];outer:for(const z of [5.75,5,4.5,3.5,2.5])for(const x of [0,-1.5,1.5,-3,3,-5,5])if(walkable(x,z)){spawn=[x,z];break outer}camera.position.set(spawn[0],1.65,spawn[1]);camera.lookAt(spawn[0],1.65,spawn[1]-4);}
 function walkView(yaw,amount=0,strafe=0,pitch=0){
  const dx=Math.sin(yaw),dz=-Math.cos(yaw),mx=dx*amount+Math.cos(yaw)*strafe,mz=dz*amount+Math.sin(yaw)*strafe;
  const steps=Math.max(1,Math.ceil(Math.hypot(mx,mz)/.10));
  // Sweep both components in small increments; sliding preserves furniture and
  // door collisions even when walking diagonally or strafing sideways.
  for(let i=0;i<steps;i++){const x=camera.position.x+mx/steps,z=camera.position.z+mz/steps;if(walkable(x,z)){camera.position.x=x;camera.position.z=z}else{if(walkable(x,camera.position.z))camera.position.x=x;if(walkable(camera.position.x,z))camera.position.z=z;}}
  camera.lookAt(camera.position.x+dx*4,1.65+Math.tan(pitch)*4,camera.position.z+dz*4);
 }
 return {scene,camera,enterWalk,walkView,walkable,venueContext:()=>venue?.context()||null,venueStats:()=>venue?.stats()||{residents:0,activeRig:0,cachedSources:0},greetVenue:()=>venue?.greet(),rooms:type==='house'?KOTHI_ROOMS:[],greetGoldie(){roomCleanup?.greet?.()},commandGoldie(name){return roomCleanup?.command?.(name)||false},motionCount:motionItems.length,get motionPlaying(){return !!roomMotion},playMotion(status,next=false,present){if(!motionItems.length)return false;if(roomMotion){roomMotion.dispose();roomMotion=null;if(!next)return false;motionIndex=(motionIndex+1)%motionItems.length}roomMotion=createVideoSurface({...motionItems[motionIndex],status,present});return true},stopMotion(){roomMotion?.dispose();roomMotion=null},update(t){venue?.update(t);roomCleanup?.update?.(t);for(const o of rotating)o.rotation.y=t*.6;dancers.forEach((d,i)=>{d.rotation.y=Math.sin(t*.9+i)*.36;d.userData.character.animate(t*.8,.42,i*1.6)});for(const [i,m] of danceMats.entries())m.emissiveIntensity=.24+.10*(1+Math.sin(t*.64+i*.65))},resize(w,h){camera.aspect=w/Math.max(1,h);camera.updateProjectionMatrix()},dispose(){roomMotion?.dispose();roomMotion=null;venue?.dispose();roomCleanup?.dispose();const materials=new Set();scene.traverse(o=>{if(o.isMesh){if(type!=='house'&&o.isSkinnedMesh)o.skeleton.dispose();o.geometry.dispose();for(const m of [].concat(o.material))materials.add(m)}});materials.forEach(m=>m.dispose());own.forEach(t=>t.dispose())}}
}
