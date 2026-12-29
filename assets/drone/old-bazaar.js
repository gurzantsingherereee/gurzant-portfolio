// Original street art pass. Building & prop geometry: procedural modular GLB, authored specifically for this portfolio.
// Coordinates remain district-local; caller attaches once, updates during nearby flight, and disposes on exit.
import * as T from 'three';
import {createFacadeMaterialKit} from './facade-materials.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import architectureUrl from './bazaar/architecture.glb?url';
import propsUrl from './bazaar/street-props.glb?url';
import {OLD_BAZAAR_LAYOUT,OLD_BAZAAR_COLLIDERS,bazaarPropEnvelope,BAZAAR_PARK_BAND} from './bazaar/layout.js';
import {districtProjects} from './projects.js';
import {buildStreetCampaign,BAZAAR_CAMPAIGN_MOUNTS} from './campaign-board.js';
import {streamBudget} from './streaming-policy.js';
import {citySurface} from './surface-shaders.js';
export {OLD_BAZAAR_COLLIDERS,OLD_BAZAAR_LAYOUT} from './bazaar/layout.js';

let kitPromise=null,facadeKit=null,facadeTier='low';
export function setBazaarFacadeTier(tier){facadeTier=tier;facadeKit?.setTier(tier);}
export function bazaarFacadeStats(){return facadeKit?.stats()||null;}
const v=new T.Vector3(),q=new T.Quaternion(),s=new T.Vector3(),matrix=new T.Matrix4(),Y=new T.Vector3(0,1,0);
function loadKit(){
 if(!kitPromise){
  const loader=new GLTFLoader();
  kitPromise=Promise.all([loader.loadAsync(architectureUrl),loader.loadAsync(propsUrl)]).then(files=>{
   facadeKit=createFacadeMaterialKit({tier:facadeTier});facadeKit.apply(files[0].scene);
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
 let disposed=false;setBazaarFacadeTier(lite?'low':'high');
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
 let disposed=false,night=null,rain=false,puddleQuality=null,glowApplied=null;const rand=rng(6231),wetSurface={value:0,detail:{value:lite?0:2},clock:{value:0}};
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
 citySurface(asphalt,'road',wetSurface);citySurface(ground,'terrain',wetSurface);citySurface(sidewalkMat,'concrete',wetSurface);citySurface(curbLight,'concrete',wetSurface);citySurface(curbDark,'concrete',wetSurface);
 // Raised, continuous local land surface. The central road sits slightly below the separate landing ring.
 box(0,-.25,0,100,.46,120,ground);
 mesh(new T.PlaneGeometry(12.45,117),asphalt,0,.004,0,0,-Math.PI/2).userData.trafficRoadSurface=true;
 for(const side of [-1,1]){
  // The authored zebra needs an actual lowered approach, not a raised kerb in
  // front of the paint. Replace exactly 3m at each crossing with a continuous
  // ramp/landing matching the neighbouring 2.12m pavement and road edge.
  const cuts=[-42,42],cutHalf=1.50;
  let from=-58;for(const z of [...cuts,59.5]){
   const to=z-cutHalf;if(to>from+.01)box(side*7.35,.064,(from+to)/2,2.12,.13,to-from,sidewalkMat).userData.trafficSidewalkSurface=true;
   from=z+cutHalf;
  }
  for(const center of cuts){
   const pos=[],uv=[],ix=[],xs=[6.225,6.65,7.12,8.41],zs=[-1.5,-1.15,1.15,1.5];
   for(const z of zs)for(const x of xs){const flat=z===zs[0]||z===zs.at(-1),h=flat?.129:.005+(.129-.005)*Math.min(1,(x-6.225)/(.895));pos.push(side*x,h,center+z);uv.push(side*x/2,(center+z)/2)}
   for(let j=0;j<zs.length-1;j++)for(let k=0;k<xs.length-1;k++){const a=j*xs.length+k,b=a+1,c=a+xs.length,d=c+1;ix.push(...(side>0?[a,c,b,b,c,d]:[a,b,c,b,d,c]))}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();mesh(g,sidewalkMat,0,0,0).userData.trafficSidewalkSurface=true;
  }
  const g=new T.BoxGeometry(.20,.19,1.5);ownGeo.add(g);
  for(let k=0;k<2;k++){
   const spans=[];for(let i=0;i<38;i++){const mid=-57+(i*2+k)*1.50,a=mid-.75,b=mid+.75;
    let segments=[[a,b]];for(const c of cuts)segments=segments.flatMap(([u,v])=>c+cutHalf<=u||c-cutHalf>=v?[[u,v]]:[[u,Math.max(u,c-cutHalf)],[Math.min(v,c+cutHalf),v]].filter(([x,y])=>y-x>.001));spans.push(...segments);
   }
   const curbs=new T.InstancedMesh(g,k===0?curbLight:curbDark,spans.length);
   spans.forEach(([a,b],i)=>curbs.setMatrixAt(i,new T.Matrix4().makeScale(1,1,(b-a)/1.50).setPosition(side*6.27,.075,(a+b)/2)));
   curbs.instanceMatrix.needsUpdate=true;curbs.computeBoundingSphere();curbs.receiveShadow=true;root.add(curbs);
  }
  // Side alleys, drain grilles and street tiles visibly connect the courtyard façades.
  const drain=material('#514e44',{metalness:.35,roughness:.65});
  for(let i=0;i<7;i++){const z=-49+i*16;box(side*6.55,.151,z,.39,.035,.74,drain);for(let b=0;b<5;b++)box(side*6.55,.176,z-.29+b*.145,.035,.022,.09,curbDark)}
  mesh(new T.PlaneGeometry(3.2,110),sidewalkMat,side*21.5,.012,0,0,-Math.PI/2);
 }
 // Thin faded road seam and pedestrian crossing, not obstructing the landing pad.
 for(let j=0;j<15;j++){const z=-54+j*7.7;if(Math.abs(z)>8)box(0,.016,z,.072,.005,2.3,paintMat)}
 for(const z of [-42,42])for(let i=-5;i<=5;i++)box(i*1.12,.015,z,.65,.006,2.3,paintMat);
 // Compact curbside parking is separate from the marked zebra and travel lane.
 // Three fading strokes per bay share one draw call, no new model/texture.
 const parked=OLD_BAZAAR_LAYOUT.props.filter(p=>p.parking),parkGeo=new T.BoxGeometry(1,.004,1);ownGeo.add(parkGeo);
 const parkMarks=new T.InstancedMesh(parkGeo,paintMat,parked.length*3),parkMatrix=new T.Matrix4();let pm=0;
 for(const p of parked){const b=bazaarPropEnvelope(p),side=Math.sign(p.x),x=side*BAZAAR_PARK_BAND.inner,z0=b.minZ-.12,z1=b.maxZ+.12;
  parkMarks.setMatrixAt(pm++,parkMatrix.makeScale(.045,1,z1-z0).setPosition(x,.013,(z0+z1)/2));
  for(const z of [z0,z1])parkMarks.setMatrixAt(pm++,parkMatrix.makeScale(.52,1,.045).setPosition(x+side*.26,.013,z));
 }parkMarks.name='Old Bazaar curb parking markings';parkMarks.instanceMatrix.needsUpdate=true;parkMarks.computeBoundingSphere();root.add(parkMarks);
 // Weather-driven irregular puddles with restrained Fresnel shine. No expensive cube reflection pass.
 const puddles=[],water=material('#938b7b',{roughness:.14,metalness:0,transparent:true,opacity:.18,depthWrite:false});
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
 const items=districtProjects.food||[];
 for(const p of BAZAAR_CAMPAIGN_MOUNTS){
  const item=items.find(x=>x.id===p.id);if(!item)continue;
  // Entire native artwork is now in front of balcony grilles, planters and
  // sill trim. Cantilevers reach the brick wall without obstructing the road.
  const board=buildStreetCampaign(item,textures?.get(item.id),p.w,p.h,{supportDepth:1.70,frameMaterial:frame,upperAnchorDrop:p.upperAnchorDrop||0});
  const holder=board.root;holder.position.set(p.x,p.y,p.z);holder.rotation.y=p.yaw;root.add(holder);
  holder.traverse(o=>{if(o.geometry)ownGeo.add(o.geometry)});ownMats.add(board.face.material);
  if(item.image){
   new T.TextureLoader().load(item.image,tex=>{if(disposed){tex.dispose();return}tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=8;addTexture(tex);ownGeo.delete(board.face.geometry);board.replaceTexture(tex);ownGeo.add(board.face.geometry)},undefined,()=>{/* native-fit streamed art stays visible */});
  }
  const headTex=addTexture(textureCanvas(768,96,(c,w,h)=>{c.fillStyle='#38433d';c.fillRect(0,0,w,h);c.fillStyle='#f4e3c1';c.font='bold 38px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(item.name.toUpperCase(),w/2,h/2,w-36)}));
  if(headTex){const mat=new T.MeshBasicMaterial({map:headTex,toneMapped:false,fog:false});ownMats.add(mat);const geo=new T.PlaneGeometry(board.w,.39);ownGeo.add(geo);const tag=new T.Mesh(geo,mat);tag.position.set(0,board.h/2+.26,.10);holder.add(tag)}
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
 // Crossing decorative strings now use the gaps between creative panels,
 // not the image planes or the camera corridor in front of them.
 for(const z of [-43,-32,7,16,39]){cable(z,8.55,1.05,false);cable(z+1.8,8.9,.78,true)}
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
  setBazaarFacadeTier(quality);const wet=weather==='rain'||weather==='storm'||weather===true;
  const dark=time==='night'||time==='midnight'||(typeof time==='number'&&(time<.18||time>.82));
  // Original asphalt is dielectric, even wet. Live surface uniforms control
  // damp aggregate/film; only Low needs the legacy extra puddle visual.
  wetSurface.value=wet?1:0;wetSurface.detail.value=quality==='high'?2:quality==='medium'?1:0;wetSurface.clock.value=t;
  if(rain!==wet||puddleQuality!==quality){rain=wet;puddleQuality=quality;for(const p of puddles)p.visible=wet&&quality==='low'}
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
