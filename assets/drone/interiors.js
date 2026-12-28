import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import portrait from '../portrait.webp';
import { projects } from './projects.js';
import {OFFICE_INTERIORS} from './career-story.js';
import {buildCareerOffice} from './career-interiors.js';
import {fitMedia,mediaAspect,createVideoSurface} from './campaign-media.js';
import {buildKothi,KOTHI_ROOMS} from './kothi-interior.js';
export const INTERIORS=[
 {id:'house',name:"Gurzant’s house",description:'Original fictional house with living room, kitchen, two bedrooms and a separate studio. Personal decor and Goldie likeness are illustrative, not real-home documentation.'},
 {id:'studio',name:'Creative studio',description:'Screening room, rotating product forms and artwork from the portfolio.'},
 {id:'gallery',name:'Creative gallery',description:'Original portfolio campaign banners and product motion. Separate street photography originals are pending.'},
 {id:'music',name:'Record & music shop',description:'Original fictional shop. No unlicensed recordings or album artwork added.'},
 {id:'disco',name:'Night District disco',description:'Original neon scene, slow floor lights, DJ and motion screening.'},
 {id:'cafe',name:'Creative café',description:'Chai counter, rooftop fairy lights and journal menu.'},
 ...OFFICE_INTERIORS
];
export function buildInterior(type,textures,logo){
 const scene=new T.Scene();scene.background=new T.Color('#2b2929');const camera=new T.PerspectiveCamera(52,1,.1,60);camera.position.set(0,3.2,10);camera.lookAt(0,1.6,-3);
 const own=[],rotating=[],dancers=[],floorLights=[],motionItems=[];let roomMotion=null,motionIndex=0,roomCleanup=null;const roomMaterials=new Map();const mat=c=>{if(!roomMaterials.has(c))roomMaterials.set(c,new T.MeshStandardMaterial({color:c,roughness:.8}));return roomMaterials.get(c)};
 function mesh(g,m,x,y,z){const o=new T.Mesh(g,typeof m==='string'?mat(m):m);o.position.set(x,y,z);scene.add(o);return o}
 const box=(x,y,z,w,h,d,c)=>mesh(new T.BoxGeometry(w,h,d),c,x,y,z);
 const cyl=(x,y,z,r,h,c)=>mesh(new T.CylinderGeometry(r,r,h,24),c,x,y,z);
 function screen(tex,x,y,z,w,h,aspect=null){const native=aspect||(tex?.image?.width&&tex?.image?.height?tex.image.width/tex.image.height:w/h),size=fitMedia(w,h,native);const m=new T.MeshBasicMaterial({map:tex,toneMapped:false,fog:false});return mesh(new T.PlaneGeometry(size.w,size.h),m,x,y,z)}
 function workScreen(item,x,y,z,w,h,{motion=false}={}){if(!item)return null;const source=motion&&item.id==='haldirams'?'haldirams-motion':item.id,tex=textures.get(source)||textures.get(item.id);if(!tex)return null;const a=mediaAspect(source),face=screen(tex,x,y,z,w,h,a);if(motion&&item.video)motionItems.push({item,face,width:face.geometry.parameters.width,height:face.geometry.parameters.height});return face}
 function label(text,x,y,z,w,h){const c=document.createElement('canvas');c.width=640;c.height=200;const ctx=c.getContext('2d');ctx.fillStyle='#f7ead9';ctx.fillRect(0,0,640,200);ctx.fillStyle='#282828';ctx.font='bold 46px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText(text,320,100,600);const tex=new T.CanvasTexture(c);own.push(tex);return screen(tex,x,y,z,w,h,w/h)}
 const hemi=new T.HemisphereLight('#fff1d0','#ac8f74',2.4),light=new T.DirectionalLight('#ffa971',3);light.position.set(-5,7,4);scene.add(hemi,light);
 box(0,-.25,-2,16,.5,17,'#8d7761');box(0,3,-10,16,6,.35,'#d5c0a5');box(-8,3,-2,.3,6,16,'#ae947d');box(8,3,-2,.3,6,16,'#9a9a8c');
 for(let x=-6;x<=6;x+=3)box(x,5.55,-5,.13,.1,6,'#f7d39e');
 if(type.startsWith('office-')){buildCareerOffice({type,scene,screen,label,box,cyl,mesh,textures,own})
 }else if(type==='house'){
  const tx=new T.TextureLoader().load(portrait);tx.colorSpace=T.SRGBColorSpace;own.push(tx);
  roomCleanup=buildKothi({scene,box,cyl,mesh,label,screen,workScreen,projects,logo,portraitTexture:tx});
 }else if(type==='studio'){
  const items=projects.filter(p=>p.image).slice(0,8),featured=projects.find(p=>p.id==='haldirams-motion');workScreen(featured,0,3.65,-9.72,5,3.9,{motion:true});label('SCREENING ROOM / PRODUCTS IN MOTION',0,1.25,-9.76,7,.65);
  for(let s of [-1,1]){for(let i=0;i<3;i++){box(s*5,0.7,-4+i*2.2,2.2,1.4,1.8,'#60574e');const item=items[1+(i+(s+1)*1.5)%items.length];const t=textures.get(item.id);if(t){const q=workScreen(item,s*5,2,-4+i*2.2,1.65,1.8);if(q)rotating.push(q)}}}
  for(let i=0;i<3;i++)cyl(-2.3+i*2.3,.44,-.7,1,.88,'#665b50');for(let i=0;i<3;i++){const q=mesh(new T.BoxGeometry(.85,1.5,.65),['#a24731','#d79f49','#4c8d8b'][i],-2.3+i*2.3,1.58,-.7);rotating.push(q)}
  label('PACKAGING / PROCESS BOARD',0,5.4,-9.75,6,.8)
 }else if(type==='gallery'){
  const featured=['haldirams-motion','bestor','newatoms','khoob','28-black','studies'].map(id=>projects.find(p=>p.id===id));
  label('GURZANT / CAMPAIGN & MOTION GALLERY',0,5.65,-9.73,11,.56);
  for(let i=0;i<featured.length;i++){const item=featured[i],x=-5+i%3*5,y=i<3?4.2:1.83;box(x,y,-9.67,4.5,2.04,.13,'#25292a');workScreen(item,x,y,-9.53,4.2,1.86,{motion:i<2});label(item.name,x,y-1.13,-9.53,4,.25)}
  label('Street photography originals pending · campaign work shown here',0,.36,-9.5,11,.32);
  // Walk the side walls to see every remaining real campaign; each image retains
  // its native proportions and original attribution, with no fictitious work.
  const rest=projects.filter(p=>p.image&&!featured.includes(p));
  for(let i=0;i<rest.length;i++){const item=rest[i],side=i%2?1:-1,j=Math.floor(i/2),x=side*7.66,z=-7.8+j*3.02,y=3.25;
   box(side*7.75,y,z,.13,2.6,2.79,'#25292a');const face=workScreen(item,x,y,z,2.55,2.35);if(face)face.rotation.y=-side*Math.PI/2;
   const caption=label(item.name,x,1.81,z,2.55,.29);caption.rotation.y=-side*Math.PI/2;
  }
 }else if(type==='disco'){
  label('AIR / NIGHT SESSION',0,5.1,-9.7,8,1.2);box(0,1,-8,5.5,2,2.1,'#222e44');box(0,2.12,-8,5.8,.24,2.4,'#be7240');
  for(let i=0;i<2;i++)cyl(-1.5+i*3,2.32,-8, .64,.12,'#2c3c54');const dj=mesh(new T.SphereGeometry(.3,12,8),'#b28a6b',0,3,-8.4);box(0,2.54,-8.4,.7,.8,.4,'#9881b7');
  const mb=mesh(new T.SphereGeometry(.82,18,12),new T.MeshStandardMaterial({color:'#d5d8f3',metalness:.9,roughness:.18}),0,4.9,-3);rotating.push(mb);
  for(let i=0;i<7;i++)for(let j=0;j<7;j++){const material=new T.MeshStandardMaterial({color:j%2?'#663c86':'#285a78',emissive:j%2?'#8c5aba':'#4a94bd',emissiveIntensity:.4,roughness:.75});const o=box(-3.4+i*1.15,.04,-5+j*1.13,1.07,.08,1.06,material);floorLights.push(o)}
  for(let j=0;j<5;j++){const g=new T.Group();g.position.set(-3.3+j*1.65,.1,-2+(j%2)*1.5);scene.add(g);const body=new T.Mesh(new T.BoxGeometry(.38,.65,.33),mat(['#cf6b87','#e3af6d','#688fba'][j%3]));body.position.y=1.03;g.add(body);const head=new T.Mesh(new T.SphereGeometry(.21,10,6),mat('#ba905f'));head.position.y=1.57;g.add(head);dancers.push(g)}
  for(let s of [-1,1]){const item=projects.find(p=>p.video&&p.id===(s<0?'haldirams-motion':'bestor'));if(item)workScreen(item,s*5,3.5,-9.65,3.7,2.5,{motion:true})}
 }else if(type==='cafe'){
  label('AIR / CHAI & NOTES',0,5.2,-9.72,7.3,1.2);box(0,1,-7.5,8,2,2,'#8d5b37');box(0,2.1,-7.5,8.3,.23,2.2,'#efd5ad');for(let i=-2;i<=2;i++){cyl(i*1.1,2.35,-7.4,.18,.36,'#a57255');cyl(i*1.1,2.56,-7.4,.13,.03,'#b59373')}
  for(let s of [-1,1])for(let j=0;j<3;j++){cyl(s*4,.75,-4+j*2.6,.82,.17,'#ae8050');cyl(s*4,.34,-4+j*2.6,.12,.7,'#563922');box(s*4+1.05,.37,-4+j*2.6,.65,.7,.65,'#9a5f3e')}
  for(let x=-6;x<=6;x+=.75){mesh(new T.SphereGeometry(.07,8,6),new T.MeshBasicMaterial({color:'#ffd48f'}),x,5.15-Math.cos(x*.3)*.42,-2)}
  label('JOURNAL MENU / DESIGN NOTES',0,3.8,-9.72,7,1.0);
  // Open-front indoor/outdoor café: separate patio paving, two table settings,
  // and original planted pots. They are physical room objects, not camera overlays.
  box(0,.012,4.25,14.8,.025,3.8,'#b7a28c');
  for(const side of [-1,1]){
   cyl(side*3.3,.78,4.35,.76,.13,'#9c7652');cyl(side*3.3,.36,4.35,.12,.72,'#70553e');
   for(const dx of [-1.15,1.15]){box(side*3.3+dx,.45,4.3,.65,.1,.65,'#a47a53');for(const corner of [-1,1])box(side*3.3+dx+corner*.25,.22,4.3,.055,.43,.055,'#675343');}
   for(const z of [2.5,5.5,-8.35]){const x=side*6.62;cyl(x,.34,z,.57,.68,'#986a4e');cyl(x,.78,z,.06,.62,'#5d6945');for(let k=0;k<7;k++){const a=k*2.399963;const leaf=mesh(new T.SphereGeometry(.38,8,6),k%2?'#52764a':'#315f48',x+Math.cos(a)*.44,1.06+(k%3)*.15,z+Math.sin(a)*.43);leaf.scale.set(1,.36,.77);leaf.rotation.z=Math.sin(a)*.65;}}
  }
  label('OPEN PATIO / CHAI & GREENERY',0,5.35,-9.72,7,.65);
 }else if(type==='music'){
  label('AIR / MUSIC SHOP',0,5,-9.74,7,1.2);for(let i=0;i<4;i++){box(-5+i*3.4,1.4,-8.8,2.6,2.8,.8,'#644c39');for(let j=0;j<4;j++){cyl(-5+i*3.4,.7+j*.51,-8.2,.35,.08,'#22272a').rotation.x=Math.PI/2}}label('Original shop · visit studio soundtrack on portfolio',0,3.6,-9.74,10,.8)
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
 function walkable(x,z){if(x<-7.35||x>7.35||z<-9.30||z>6.15)return false;return !blockers.some(b=>x>b.min.x-.24&&x<b.max.x+.24&&z>b.min.z-.24&&z<b.max.z+.24)}
 function enterWalk(){let spawn=[0,5.75];outer:for(const z of [5.75,5,4.5,3.5,2.5])for(const x of [0,-1.5,1.5,-3,3,-5,5])if(walkable(x,z)){spawn=[x,z];break outer}camera.position.set(spawn[0],1.65,spawn[1]);camera.lookAt(spawn[0],1.65,spawn[1]-4);}
 function walkView(yaw,amount=0){const dx=Math.sin(yaw),dz=-Math.cos(yaw);const steps=Math.max(1,Math.ceil(Math.abs(amount)/.10));for(let i=0;i<steps;i++){const x=camera.position.x+dx*amount/steps,z=camera.position.z+dz*amount/steps;if(walkable(x,z)){camera.position.x=x;camera.position.z=z}else{if(walkable(x,camera.position.z))camera.position.x=x;if(walkable(camera.position.x,z))camera.position.z=z;}}camera.lookAt(camera.position.x+dx*4,1.65,camera.position.z+dz*4);}
 return {scene,camera,enterWalk,walkView,walkable,rooms:type==='house'?KOTHI_ROOMS:[],greetGoldie(){roomCleanup?.greet?.()},motionCount:motionItems.length,get motionPlaying(){return !!roomMotion},playMotion(status,next=false){if(!motionItems.length)return false;if(roomMotion){roomMotion.dispose();roomMotion=null;if(!next)return false;motionIndex=(motionIndex+1)%motionItems.length}roomMotion=createVideoSurface({...motionItems[motionIndex],status});return true},stopMotion(){roomMotion?.dispose();roomMotion=null},update(t){roomCleanup?.update?.(t);for(const o of rotating)o.rotation.y=t*.6;dancers.forEach((d,i)=>{d.rotation.y=Math.sin(t*2+i)*.65;d.position.y=.1+Math.abs(Math.sin(t*2.1+i))*.1});floorLights.forEach((o,i)=>{o.material.emissiveIntensity=.3+.25*(1+Math.sin(t*.8+i*.13))})},resize(w,h){camera.aspect=w/Math.max(1,h);camera.updateProjectionMatrix()},dispose(){roomMotion?.dispose();roomMotion=null;roomCleanup?.dispose();const materials=new Set();scene.traverse(o=>{if(o.isMesh){o.geometry.dispose();for(const m of [].concat(o.material))materials.add(m)}});materials.forEach(m=>m.dispose());own.forEach(t=>t.dispose())}}
}
