// Original street art pass. Building & prop geometry: procedural modular GLB, authored specifically for this portfolio.
// Coordinates remain district-local; caller attaches once, updates during nearby flight, and disposes on exit.
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import architectureUrl from './bazaar/architecture.glb?url';
import propsUrl from './bazaar/street-props.glb?url';
import {OLD_BAZAAR_LAYOUT,OLD_BAZAAR_COLLIDERS} from './bazaar/layout.js';
import {districtProjects} from './projects.js';
import {streamBudget} from './streaming-policy.js';
export {OLD_BAZAAR_COLLIDERS,OLD_BAZAAR_LAYOUT} from './bazaar/layout.js';

let kitPromise=null;
const v=new T.Vector3(),q=new T.Quaternion(),s=new T.Vector3(),matrix=new T.Matrix4(),Y=new T.Vector3(0,1,0);
function loadKit(){
 if(!kitPromise){
  const loader=new GLTFLoader();
  kitPromise=Promise.all([loader.loadAsync(architectureUrl),loader.loadAsync(propsUrl)]).then(files=>{
   const models=new Map();
   for(const f of files){f.scene.updateMatrixWorld(true);for(const o of f.scene.children)models.set(o.name,o)}
   return models;
  }).catch(e=>{kitPromise=null;throw e});
 }
 return kitPromise;
}
function placementMatrix(p){
 v.set(p.x||0,p.y||0,p.z||0);q.setFromAxisAngle(Y,p.yaw||0);s.setScalar(p.scale||1);return matrix.compose(v,q,s);
}
function instanceModules(root,models,placements,lite){
 const byName=new Map();
 placements.forEach(p=>{if(!byName.has(p.model))byName.set(p.model,[]);byName.get(p.model).push(p)});
 const groups=[];
 for(const [model,items] of byName){
  const asset=models.get(model);if(!asset)throw new Error('Missing modular model: '+model);
  asset.updateMatrixWorld(true);
  // A small number of draw calls per material, no geometry duplication for repeated houses.
  const inv=asset.matrixWorld.clone().invert();
  asset.traverse(obj=>{
   if(!obj.isMesh)return;
   const local=new T.Matrix4().multiplyMatrices(inv,obj.matrixWorld);
   const mesh=new T.InstancedMesh(obj.geometry,obj.material,items.length);mesh.name='bazaar-instance-'+model;
   mesh.castShadow=!lite&&!model.includes('Tree');mesh.receiveShadow=true;
   items.forEach((p,i)=>mesh.setMatrixAt(i,new T.Matrix4().multiplyMatrices(placementMatrix(p),local)));
   mesh.instanceMatrix.needsUpdate=true;mesh.computeBoundingSphere();root.add(mesh);groups.push(mesh);
  });
 }
 return groups;
}
/**
 * Reusable original street-frontage kit. Placements are {model,x,y,z,yaw,scale}, local to returned root.
 * Available modules: House_2, House_3, House_4, MarketStall, TeaCart, Crates, Sacks,
 * ScooterBlue, ScooterRed, Rickshaw, StreetLamp, Tree. Named, original GLB assets, texture maps embedded.
 * No new district or project semantics. ready is nonblocking; a failure rejects and root remains empty.
 */
export function createBazaarFrontage(parent,placements,lite=false){
 const root=new T.Group();root.name='original-bazaar-frontage';parent?.add(root);
 let disposed=false;
 const ready=loadKit().then(models=>{if(!disposed)instanceModules(root,models,placements,lite);return root});
 return {root,ready,dispose(){disposed=true;root.removeFromParent();root.clear()}};
}

const INK='#293733',SAND='#baaa89';
function textureCanvas(w,h,draw){
 if(typeof document==='undefined')return null;
 const c=document.createElement('canvas');c.width=w;c.height=h;const ctx=c.getContext('2d');draw(ctx,w,h);
 const tex=new T.CanvasTexture(c);tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;return tex;
}
function rng(seed){let x=seed|0;return()=>{x=(Math.imul(x,1664525)+1013904223)|0;return(x>>>0)/4294967296}}
function roadMaps(){
 const random=rng(832);const size=256;
 const height=Array.from({length:size*size},()=>.42+.16*random());
 const base=textureCanvas(size,size,(ctx,w,h)=>{
  ctx.fillStyle='#69665e';ctx.fillRect(0,0,w,h);
  for(let i=0;i<7500;i++){const a=random();ctx.fillStyle=a>.5?'rgba(234,230,208,.055)':'rgba(32,30,25,.070)';ctx.fillRect(random()*w,random()*h,.6+random()*2,.7+random()*1.8)}
  for(let i=0;i<6;i++){let x=random()*w,y=random()*h;ctx.strokeStyle='rgba(38,35,28,.20)';ctx.lineWidth=.6;ctx.beginPath();ctx.moveTo(x,y);for(let j=0;j<8;j++){x+=random()*19-9;y+=random()*23-5;ctx.lineTo(x,y)}ctx.stroke()}
  ctx.fillStyle='rgba(98,90,71,.05)';ctx.fillRect(60,0,29,h);ctx.fillRect(174,0,29,h);
 });
 const make=(type)=>textureCanvas(size,size,(ctx,w,h)=>{
  const im=ctx.createImageData(w,h);
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const j=4*(y*w+x),i=y*w+x,k=height[i];
   if(type==='normal'){
    const dx=(height[y*w+(x+1)%w]-height[y*w+(x+w-1)%w])*.8,dy=(height[((y+1)%h)*w+x]-height[((y+h-1)%h)*w+x])*.8,l=Math.hypot(dx,dy,1);
    im.data[j]=(1-dx/l)*127.5;im.data[j+1]=(1-dy/l)*127.5;im.data[j+2]=(1+1/l)*127.5;
   }else if(type==='rough'){im.data[j]=255;im.data[j+1]=205+k*20;im.data[j+2]=0}
   else im.data[j]=im.data[j+1]=im.data[j+2]=235+k*15;
   im.data[j+3]=255;
  }ctx.putImageData(im,0,0);
 });
 const tex={base,normal:make('normal'),rough:make('rough'),ao:make('ao')};
 Object.entries(tex).forEach(([k,t])=>{if(t){if(k!=='base')t.colorSpace=T.NoColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(3.1,24);t.needsUpdate=true}});
 return tex;
}
function tileMap(){
 const rand=rng(190);const t=textureCanvas(256,256,(ctx,w,h)=>{ctx.fillStyle='#817661';ctx.fillRect(0,0,w,h);const cols=5;
 for(let y=0;y<6;y++)for(let x=0;x<cols;x++){const xx=x*52+(y%2?25:0),yy=y*43;const a=Math.floor(159+rand()*23);ctx.fillStyle='rgb('+a+','+(a-15)+','+(a-36)+')';ctx.fillRect(xx,yy,50,41);ctx.fillRect(xx-260,yy,50,41)}
 for(let i=0;i<1500;i++){ctx.fillStyle='rgba(57,49,34,.055)';ctx.fillRect(rand()*w,rand()*h,1+rand()*2,1)}
 });
 if(t){t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(1.5,35)}return t;
}
const rgb=hex=>new T.Color(hex);
export function createOldBazaar(scene,textures,lite=false,district={x:0,z:0}){
 const root=new T.Group();root.name='old-bazaar-original-art';root.position.set(district.x||0,0,district.z||0);scene?.add(root);
 const ownGeo=new Set(),ownMats=new Set(),ownTextures=new Set(),walkers=[],headlightMats=[];
 let disposed=false,night=null,rain=false,glowApplied=null;const rand=rng(6231);
 const material=(color,params={})=>{const a=new T.MeshStandardMaterial({color,roughness:.8,...params});ownMats.add(a);return a};
 function mesh(g,m,x,y,z,yaw=0,rx=0){
  ownGeo.add(g);const o=new T.Mesh(g,m);o.position.set(x,y,z);o.rotation.set(rx,yaw,0);o.receiveShadow=true;root.add(o);return o;
 }
 const box=(x,y,z,w,h,d,m,yaw=0)=>mesh(new T.BoxGeometry(w,h,d),m,x,y,z,yaw);
 const addTexture=t=>{if(t)ownTextures.add(t);return t};
 const asphaltMaps=roadMaps();Object.values(asphaltMaps).forEach(addTexture);
 const ground=material('#a98c65'),asphalt=material('#fff',{map:asphaltMaps.base,normalMap:asphaltMaps.normal,normalScale:new T.Vector2(.25,.25),roughnessMap:asphaltMaps.rough,aoMap:asphaltMaps.ao,aoMapIntensity:.36,roughness:.91});
 const curbLight=material('#d4bf96'),curbDark=material('#655e4e'),paintMat=material('#cabc8a',{roughness:.95});
 const sidewalkMat=material('#fff',{map:addTexture(tileMap())});
 // Raised, continuous local land surface. The central road sits slightly below the separate landing ring.
 box(0,-.25,0,100,.46,120,ground);
 mesh(new T.PlaneGeometry(12.45,117),asphalt,0,.004,0,0,-Math.PI/2).userData.trafficRoadSurface=true;
 for(const side of [-1,1]){
  box(side*7.35,.064,0,2.12,.13,116,sidewalkMat).userData.trafficSidewalkSurface=true;
  const g=new T.BoxGeometry(.20,.19,1.5);ownGeo.add(g);
  for(let k=0;k<2;k++){
   const curbs=new T.InstancedMesh(g,k===0?curbLight:curbDark,38);
   for(let i=0;i<38;i++)curbs.setMatrixAt(i,new T.Matrix4().makeTranslation(side*6.27,.075,-57+(i*2+k)*1.50));
   curbs.instanceMatrix.needsUpdate=true;curbs.computeBoundingSphere();curbs.receiveShadow=true;root.add(curbs);
  }
  // Side alleys, drain grilles and street tiles visibly connect the courtyard façades.
  const drain=material('#514e44',{metalness:.35,roughness:.65});
  for(let i=0;i<7;i++){const z=-49+i*16;box(side*6.55,.151,z,.39,.035,.74,drain);for(let b=0;b<5;b++)box(side*6.55,.176,z-.29+b*.145,.035,.022,.09,curbDark)}
  mesh(new T.PlaneGeometry(3.2,110),sidewalkMat,side*21.5,.012,0,0,-Math.PI/2);
 }
 // Thin faded road seam and pedestrian crossing, not obstructing the landing pad.
 for(let j=0;j<15;j++){const z=-54+j*7.7;if(Math.abs(z)>8)box(0,.016,z,.072,.005,2.3,paintMat)}
 for(const z of [-42,42])for(let i=-3;i<=3;i++)box(i*1.52,.015,z,.88,.006,2.3,paintMat);
 // Weather-driven irregular puddles with restrained Fresnel shine. No expensive cube reflection pass.
 const puddles=[],water=material('#938b7b',{roughness:.14,metalness:.48,transparent:true,opacity:.24,depthWrite:false});
 for(let i=0;i<(lite?8:18);i++){
  const x=(i%2?-1:1)*(2.9+rand()*2.6),z=(rand()-.5)*102;
  const shape=new T.Shape(),rx=.38+rand()*1.2,ry=.54+rand()*1.5;
  for(let k=0;k<=13;k++){const a=k*Math.PI*2/13,f=.78+rand()*.22;const px=Math.cos(a)*rx*f,py=Math.sin(a)*ry*f;if(k===0)shape.moveTo(px,py);else shape.lineTo(px,py)}
  const p=mesh(new T.ShapeGeometry(shape),water,x,.022,z,0,-Math.PI/2);p.visible=false;puddles.push(p);
 }
 // Hand-painted locally generated Hindi/Punjabi generic merchant sign lettering. No fictional client names or endorsements.
 function signTexture(sign){
  return textureCanvas(768,140,(cx,w,h)=>{
   cx.fillStyle=sign.color;cx.fillRect(0,0,w,h);cx.strokeStyle='#e6c38c';cx.lineWidth=8;cx.strokeRect(13,9,w-26,h-18);
   cx.fillStyle='#f7e8c4';cx.textAlign='center';cx.textBaseline='middle';
   cx.font='bold 52px "Noto Sans Devanagari","Noto Sans Gurmukhi","Nirmala UI",sans-serif';cx.fillText(sign.primary,w/2,49,w-48);
   cx.font='700 29px sans-serif';cx.letterSpacing='3px';cx.fillText(sign.secondary,w/2,107,w-60);
   cx.globalAlpha=.10;cx.fillStyle='#e9c99b';for(let i=0;i<180;i++){cx.fillRect(rand()*w,rand()*h,rand()*17,.9)}cx.globalAlpha=1;
  });
 }
 for(const sign of OLD_BAZAAR_LAYOUT.signs){
  const tex=addTexture(signTexture(sign));if(!tex)continue;
  const m=new T.MeshBasicMaterial({map:tex});ownMats.add(m);mesh(new T.PlaneGeometry(6.85,.49),m,sign.x,sign.y,sign.z,sign.yaw);
 }
 // Old bazaar gateway and original real campaign hoardings. Artwork fits its exact native aspect ratio, no stretch.
 const frame=material('#635144',{metalness:.35,roughness:.56}),panel=material('#dad0b6');
 const billboardPositions=[{x:-8.55,y:5.75,z:-23,yaw:Math.PI/2,w:5.3,h:5.4},{x:8.55,y:5.70,z:-1,yaw:-Math.PI/2,w:5.1,h:5.0},{x:-8.55,y:5.7,z:23,yaw:Math.PI/2,w:5.1,h:5.0}];
 const items=districtProjects.food||[];
 for(let i=0;i<items.length;i++){
  const item=items[i],p=billboardPositions[i];if(!p)continue;
  // Mount poles, an oversized brass surround and use existing streamed art as immediate fallback.
  const holder=new T.Group();holder.position.set(p.x,p.y,p.z);holder.rotation.y=p.yaw;root.add(holder);
  const panelGeo=new T.BoxGeometry(p.w+.16,p.h+.16,.16);ownGeo.add(panelGeo);const panelMesh=new T.Mesh(panelGeo,frame);holder.add(panelMesh);
  const poleGeo=new T.BoxGeometry(.12,2.9,.15);ownGeo.add(poleGeo);for(const side of [-1,1]){const pole=new T.Mesh(poleGeo,frame);pole.position.set(side*p.w*.43,-p.h/2-1.27,.02);holder.add(pole)}
  const imageMat=new T.MeshBasicMaterial({map:textures?.get(item.id)||null,color:'#fff'});ownMats.add(imageMat);
  const imageGeo=new T.PlaneGeometry(1,1);ownGeo.add(imageGeo);const pic=new T.Mesh(imageGeo,imageMat);pic.position.z=.092;holder.add(pic);
  const fit=(aw,ah)=>{const ratio=aw/ah;const w=Math.min(p.w-.16,(p.h-.16)*ratio);pic.scale.set(w,w/ratio,1)};
  fit(1,1);
  if(item.image){
   // Explicitly load the original existing case-study image; no stretch/crop, max anisotropy.
   new T.TextureLoader().load(item.image,tex=>{if(disposed){tex.dispose();return}tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;addTexture(tex);imageMat.map=tex;imageMat.needsUpdate=true;fit(tex.image.width||1,tex.image.height||1)},undefined,()=>{/* streamed project fallback stays visible */});
  }
  const headTex=addTexture(textureCanvas(768,96,(c,w,h)=>{c.fillStyle='#38433d';c.fillRect(0,0,w,h);c.fillStyle='#f4e3c1';c.font='bold 38px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(item.name.toUpperCase(),w/2,h/2,w-36)}));
  if(headTex){const mat=new T.MeshBasicMaterial({map:headTex});ownMats.add(mat);const geo=new T.PlaneGeometry(p.w,.39);ownGeo.add(geo);const tag=new T.Mesh(geo,mat);tag.position.set(0,p.h/2+.26,.10);holder.add(tag)}
 }
 // Original power cables, street festoon lights, fabric pennants. Cables sit above vehicle height.
 const wireMat=material('#3b3c32',{roughness:.58}),bulb=material('#f3d6a0',{emissive:'#db9b55',emissiveIntensity:.65});headlightMats.push(bulb);
 function cable(z,height,sag,flags){
  const a=[];for(let i=0;i<=20;i++){const k=i/20;a.push(new T.Vector3(-8.6+k*17.2,height-sag*Math.sin(Math.PI*k),z+.18*Math.sin(k*Math.PI)))}
  const line=new T.CatmullRomCurve3(a);mesh(new T.TubeGeometry(line,24,.027,5,false),wireMat,0,0,0);
  if(flags)for(let j=1;j<10;j++){
   const p=line.getPoint(j/10);const geo=new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute([-.34,0,0,.34,0,0,0,-.59,.04],3));geo.computeVertexNormals();
   const mat=material(['#b85c3e','#cdab62','#6d9282','#8b748c'][j%4],{side:T.DoubleSide});mesh(geo,mat,p.x,p.y,p.z,.15);
  }else for(let j=1;j<12;j++){const p=line.getPoint(j/12);mesh(new T.SphereGeometry(.086,7,5),bulb,p.x,p.y-.09,p.z)}
 }
 for(const z of [-43,-22,-5,16,39]){cable(z,8.55,1.05,false);cable(z+1.8,8.9,.78,true)}
 const archTexture=addTexture(textureCanvas(1024,180,(c,w,h)=>{c.fillStyle='#763f31';c.fillRect(0,0,w,h);c.strokeStyle='#dabe83';c.lineWidth=9;c.strokeRect(15,15,w-30,h-30);c.fillStyle='#f3e2af';c.textAlign='center';c.font='bold 78px "Noto Sans Gurmukhi","Nirmala UI",sans-serif';c.fillText('ਪੁਰਾਣਾ ਬਜ਼ਾਰ',w/2,86);c.font='bold 30px sans-serif';c.fillText('OLD BAZAAR · ORIGINAL VIRTUAL DISTRICT',w/2,144)}));
 if(archTexture){const mat=new T.MeshBasicMaterial({map:archTexture});ownMats.add(mat);box(0,12.2,56,14,2.05,.22,frame);mesh(new T.PlaneGeometry(13.8,1.93),mat,0,12.2,56.13);for(const side of [-1,1])box(side*7.05,6.08,56,.35,12.15,.35,frame)}
 // Batch fixed street-detail meshes by material. Signs, photo boards, instanced kerbs and transparent
 // puddles keep separate lifecycles; the fixed metalwork and road paint become a few draw calls.
 const staticGroups=new Map();root.updateMatrixWorld(true);const rootInv=root.matrixWorld.clone().invert();
 for(const o of [...root.children]){
  if(!o.isMesh||o.isInstancedMesh||o.material.transparent||o.material.map||!o.geometry.attributes.uv)continue;
  const group=staticGroups.get(o.material)||[];staticGroups.set(o.material,group);
  const geo=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();geo.applyMatrix4(new T.Matrix4().multiplyMatrices(rootInv,o.matrixWorld));group.push({o,geo});
 }
 for(const [material,group] of staticGroups){
  if(group.length<2){group[0].geo.dispose();continue}
  const merged=mergeGeometries(group.map(a=>a.geo),false);group.forEach(a=>a.geo.dispose());if(!merged)continue;
  group.forEach(({o})=>{root.remove(o);ownGeo.delete(o.geometry);o.geometry.dispose()});
  ownGeo.add(merged);const o=new T.Mesh(merged,material);o.name='bazaar-batched-street-detail';o.receiveShadow=true;root.add(o);
 }
 // Static GLB modules and animated pedestrians mount as soon as the kit arrives.
 let frontage=null;
 function makeWalker(models,index){
  const g=new T.Group();g.name='bazaar-pedestrian-'+index;root.add(g);
  const torso=models.get(index%3===0?'WalkerTorsoTurban':'WalkerTorso').clone(true);torso.position.y=.84;g.add(torso);
  const legs=[],arms=[];
  for(const side of [-1,1]){
   const l=new T.Group();l.position.set(side*.111,.79,0);const leg=models.get('WalkerLeg').clone(true);l.add(leg);g.add(l);legs.push(l);
   const a=new T.Group();a.position.set(side*.24,1.22,0);a.add(models.get('WalkerArm').clone(true));g.add(a);arms.push(a);
  }
  return {g,legs,arms,side:index%2===0?-1:1,offset:(index/14)*112,pace:.58+(index%4)*.095};
 }
 const ready=loadKit().then(models=>{
  if(disposed)return null;
  const instances=new T.Group();instances.name='original-glb-instanced-street';root.add(instances);
  instanceModules(instances,models,[...OLD_BAZAAR_LAYOUT.houses,...OLD_BAZAAR_LAYOUT.props],lite);
  frontage=instances;
  for(let i=0;i<(lite?8:17);i++)walkers.push(makeWalker(models,i));
  return root;
 }).catch(error=>{console.warn('[AIR] Original bazaar kit failed',error);return null});
 let visibleWalkers=0;
 function update(state,t=0,weather='clear',time='day',{quality=lite?'low':'high',heightAboveGround=Math.max(0,state.y)}={}){
  // Accept normal world weather names and optional numeric time fraction; current world night/material changes remain compatible.
  const wet=weather==='rain'||weather==='storm'||weather===true;
  const dark=time==='night'||time==='midnight'||(typeof time==='number'&&(time<.18||time>.82));
  if(rain!==wet){rain=wet;asphalt.roughness=wet?.40:.91;asphalt.metalness=wet?.13:0;asphalt.needsUpdate=true;puddles.forEach(p=>p.visible=wet)}
  if(night!==dark){night=dark;headlightMats.forEach(m=>m.emissiveIntensity=night?1.6:.55);}
  // Shared GLB glow materials are part of loaded named models and adjust with day/night.
  if(frontage&&glowApplied!==night){glowApplied=night;frontage.traverse(o=>{if(o.isMesh){const m=o.material;if(m?.name==='warm-window'||m?.name==='lamp-glow')m.emissiveIntensity=night?1.8:.55}});}
  const budget=streamBudget(quality),cap={low:4,medium:6,high:8}[quality]||4;
  const rows=walkers.map((w,i)=>{const z=-56+(w.offset+t*w.pace)%112,x=w.side*(7.03+.12*Math.sin(z*.11+i));return{w,i,x,z,d:Math.hypot(state.x-(district.x||0)-x,state.z-(district.z||0)-z)}});
  const chosen=new Set(heightAboveGround<budget.npcHeight?rows.filter(r=>r.d<=budget.npcRadius).sort((a,b)=>a.d-b.d||a.i-b.i).slice(0,cap).map(r=>r.i):[]);visibleWalkers=chosen.size;
  for(const {w,i,x,z} of rows){w.g.visible=chosen.has(i);if(!w.g.visible)continue;
   w.g.position.set(x,.136,z);w.g.rotation.y=0;
   const f=Math.sin(t*5.2*w.pace+i*2)*.52;w.legs[0].rotation.x=f;w.legs[1].rotation.x=-f;w.arms[0].rotation.x=-f*.64;w.arms[1].rotation.x=f*.64;
   w.g.position.y=.136+.018*Math.abs(Math.sin(t*10*w.pace+i));
  }
 }
 function dispose(){
  disposed=true;root.removeFromParent();root.clear();ownGeo.forEach(g=>g.dispose());ownMats.forEach(m=>m.dispose());ownTextures.forEach(t=>t.dispose());
  // Shared original GLB source is kept by the module for re-entry; Three handles GPU release with parent scene disposal.
 }
 return {root,ready,colliders:OLD_BAZAAR_COLLIDERS,update,dispose,get visibleWalkers(){return root.visible?visibleWalkers:0}};
}
