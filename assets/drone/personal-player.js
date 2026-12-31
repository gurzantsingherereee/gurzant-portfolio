// Owner-approved original playable AIR designer. Licensed Rocketbox body,
// original cloth and geometry; not a portrait scan or photo-derived texture.
import * as T from 'three';
import {clone} from 'three/addons/utils/SkeletonUtils.js';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {buildBodyPoses} from './player-body-pose.js';
import {fitHumanGait,soleOffset} from './human-gait.js';
import {buildPlayerRunGait,RUN_SPEED,RUN_NOMINAL_SPEED,runFlightHeight} from './player-run-gait.js';
import {buildExplorerGarments,refinePersonalHead,groomExplorerHead} from './explorer-outfit.js';
import shoeProfiles from './humans/sole-contacts.json' with {type:'json'};
const p=(x,y,z)=>new T.Vector3(x,y,z),standard=(c,r=.78)=>new T.MeshStandardMaterial({color:c,roughness:r});
export const WARDROBE_OUTFITS=Object.freeze({explorer:'Tan leather / charcoal hoodie',olive:'Olive knit',red:'Red jacket',black:'Charcoal jacket'});
export const WARDROBE_PAGGS=Object.freeze({cream:'Cream pagg',black:'Black pagg'});
export const DEFAULT_WARDROBE=Object.freeze({outfit:'explorer',paggColor:'black'});
export function normalizeWardrobe(value){
 return {outfit:Object.hasOwn(WARDROBE_OUTFITS,value?.outfit)?value.outfit:DEFAULT_WARDROBE.outfit,paggColor:Object.hasOwn(WARDROBE_PAGGS,value?.paggColor)?value.paggColor:DEFAULT_WARDROBE.paggColor};
}
const same=(a,b)=>a?.outfit===b?.outfit&&a?.paggColor===b?.paggColor;
const textile=(color,detail)=>new T.MeshStandardMaterial({color,roughness:.91,metalness:0,flatShading:false,vertexColors:!!detail});
function tube(coords,r=.003){return new T.TubeGeometry(new T.CatmullRomCurve3(coords.map(q=>p(...q))),Math.max(8,coords.length-1),r,6,false)}
function merged(list,mat,name){const a=list.map(g=>g.index?g.toNonIndexed():g),geo=mergeGeometries(a,false);for(const g of new Set([...a,...list]))g.dispose();const o=new T.Mesh(geo,mat);o.name=name;return o}
function attach(root,bone,object){root.add(object);root.updateMatrixWorld(true);bone.attach(object);return object}
// Original profiled shell designed from the supplied front / profile views:
// compact oval crown, cloth down around temples and nape, peaked forehead.
// Each surface is rebuilt analytically; no downloaded or copied 3D mesh.
const WRAP_TOP=1.880;
const WRAP_PROFILE=[[1.577,.052,.092],[1.590,.066,.105],[1.603,.078,.113],[1.623,.101,.125],[1.660,.116,.137],[1.700,.124,.146],[1.744,.124,.147],[1.779,.121,.141],[1.811,.107,.126],[1.838,.089,.107],[1.856,.064,.080],[1.870,.037,.050],[1.878,.011,.017],[WRAP_TOP,.001,.002]];
const wrapAngle=a=>Math.atan2(Math.sin(a),Math.cos(a));
function wrapCut(a,compact=false){
 const angle=wrapAngle(a),rear=Math.max(0,-Math.cos(angle));
 return compact?1.628-.027*rear+.164*Math.max(0,1-Math.abs(angle-.012)/1.51):1.611-.028*rear+.154*Math.max(0,1-Math.abs(angle-.012)/1.04)
}
function wrapPoint(y,a,lift=0,plain=false,compact=false){
 const angle=wrapAngle(a),abs=Math.abs(angle);let i=1;while(i<WRAP_PROFILE.length-1&&y>WRAP_PROFILE[i][0])i++;
 const l=WRAP_PROFILE[i-1],r=WRAP_PROFILE[i],t=T.MathUtils.clamp((y-l[0])/(r[0]-l[0]),0,1);
 const seam=.012+.46*T.MathUtils.clamp((y-1.76)/.12,0,1);
 // Opposed wrap sets have a common rear arc instead of intersecting
 // independent ripples at the sides. Long cloth lines descend to the nape.
 const arc=abs-.12*T.MathUtils.smoothstep(abs,2.60,Math.PI),
       left=(y+.110*arc-.015*Math.sin(arc))/.024,
       right=(y+.110*arc-.015*Math.sin(arc)+.007*(1-T.MathUtils.smoothstep(abs,2.40,Math.PI)))/.024;
 const mixed=T.MathUtils.smoothstep(angle,seam-.045,seam+.075);
 const crease=q=>{const f=q-Math.floor(q),raised=T.MathUtils.smoothstep(f,.025,.60)*(1-T.MathUtils.smoothstep(f,.78,.97));return{raise:raised,crease:Math.exp(-Math.pow((f-.97)/.075,2))}};
 const A=crease(left),B=crease(right),ridge=T.MathUtils.lerp(A.raise,B.raise,mixed),edge=T.MathUtils.lerp(A.crease,B.crease,mixed);
 const fade=(1-T.MathUtils.smoothstep(y,1.842,WRAP_TOP))*T.MathUtils.smoothstep(y,wrapCut(a,compact),wrapCut(a,compact)+.008)*(1-.35*T.MathUtils.smoothstep(abs,2.8,Math.PI));
 const delta=plain?lift:lift+.0032*ridge*fade;
 const rx=T.MathUtils.lerp(l[1],r[1],t)+delta,rz=T.MathUtils.lerp(l[2],r[2],t)+delta;
 return {point:[Math.sin(a)*rx+.004*T.MathUtils.smoothstep(y,1.758,WRAP_TOP),y,.008+Math.cos(a)*rz],ridge:ridge*fade,edge:edge*fade}
}
function pagg(root,black=false,compact=false){
 const head=root.getObjectByName('Bip01_Head'),g=new T.Group();g.name='Personal Sikh pagg / dark rectangular frames';
 const vs=[],ix=[],cs=[],base=new T.Color(black?(compact?'#201e1d':'#222528'):'#cfbd9b'),shade=new T.Color(black?'#111317':'#ab9877'),highlight=new T.Color(black?(compact?'#403b39':'#4e5254'):'#ecdcba');
 function vertex(coords,ridge=.0,edge=.0){vs.push(...coords);const c=base.clone().lerp(shade,.045+edge*.27).lerp(highlight,ridge*.21);cs.push(...c.toArray())}
 function grid(rows,sides,point){const start=vs.length/3;for(let j=0;j<=rows;j++)for(let k=0;k<=sides;k++){const q=point(j/rows,k/sides);vertex(q.point,q.ridge,q.edge);if(j&&k){const n=start+j*(sides+1)+k;ix.push(n-sides-2,n-sides-1,n,n-sides-2,n,n-1)}}}
 // Rounded self-supporting cloth under the two winding band sets. Fine
 // continuous cross-sections retain the same silhouette from side/back.
 grid(compact?46:66,compact?56:76,(v,u)=>{const a=-Math.PI+u*2*Math.PI,low=wrapCut(a,compact),y=low+(WRAP_TOP-low)*v;return wrapPoint(y,a,0,false,compact)});
 // The left-front dominant cloth crosses over the other set; broad, curved
 // strip follows the actual crown and forms the visible asymmetric V.
 grid(12,38,(w,u)=>{
   const a=-1.46+2.10*u,cut=wrapCut(a,compact),center=1.762+.120*a-.003*Math.sin(a*2),
   y0=Math.max(cut+.001,center),maxWidth=.031*Math.sin(Math.PI*Math.max(.008,Math.min(.992,u)))+.009,
   width=Math.min(maxWidth,WRAP_TOP-.003-y0),y=y0+Math.max(.002,width)*w,
   height=.0044+.0028*Math.sin(Math.PI*w)*Math.sin(Math.PI*Math.max(.005,Math.min(.995,u)));
   const q=wrapPoint(Math.min(WRAP_TOP-.001,y),a,height,true,compact);q.ridge=.75*Math.sin(Math.PI*w)+.22;q.edge=1-T.MathUtils.smoothstep(w,0,.12);return q
 });
 if(compact)for(let i=0;i<vs.length;i+=3){vs[i]*=.858;vs[i+1]=1.607+(vs[i+1]-1.607)*.817;vs[i+2]=.008+(vs[i+2]-.008)*.902}
 const shell=new T.BufferGeometry();shell.setAttribute('position',new T.Float32BufferAttribute(vs,3));shell.setAttribute('color',new T.Float32BufferAttribute(cs,3));shell.setIndex(ix);shell.computeVertexNormals();const cloth=new T.Mesh(shell,textile('#ffffff',true));cloth.name='Original layered diagonal wrapped cloth';g.add(cloth);
 // Tiny triangular undercloth at the peaked forehead opening, understated
 // burgundy (the supplied model's small red patka cue), not a broad fake cap.
 const under=new T.BufferGeometry();under.setAttribute('position',new T.Float32BufferAttribute(compact?[-.010,1.778,.143,.010,1.778,.143,.0015,1.793,.142]:[-.018,1.744,.141,.018,1.744,.141,.0015,1.769,.149],3));if(compact){const a=under.attributes.position;for(let i=0;i<a.count;i++)a.setXYZ(i,a.getX(i)*.858,1.607+(a.getY(i)-1.607)*.817,.008+(a.getZ(i)-.008)*.902)}under.computeVertexNormals();
 const patka=new T.Mesh(under,new T.MeshStandardMaterial({color:compact?'#412624':'#712d2d',roughness:.96,side:T.DoubleSide}));patka.name='Small triangular undercloth';g.add(patka);
 const frame=[],metal=standard(compact?'#222023':'#1f2120',.38),z=.132;
 if(compact){
  // Thin, softened square spectacles matching the owner's glasses. The
  // curved lens rim sits near the cheekbones and bridge, not a flat cage.
  const zz=x=>.143-.018*Math.pow(Math.abs(x)/.069,1.45);
  for(const s of [-1,1]){
   const cx=s*.034,cy=1.685,w=.029,h=.0195,r=.0095,coords=[];
   const corners=[[cx+w-r,cy+h-r,0],[cx-w+r,cy+h-r,90],[cx-w+r,cy-h+r,180],[cx+w-r,cy-h+r,270]];
   for(const [xx,yy,a] of corners)for(let t=0;t<=6;t++){const q=(a+t*15)*Math.PI/180,x=xx+r*Math.cos(q),y=yy+r*Math.sin(q);coords.push([x,y,zz(x)])}
   coords.push(coords[0]);frame.push(tube(coords,.00185));frame.push(tube([[s*.063,1.692,zz(s*.063)],[s*.081,1.694,.091],[s*.099,1.685,.040]],.0018))
  }
  frame.push(tube([[-.007,1.690,.142],[0,1.694,.146],[.007,1.690,.142]],.0018));
 }else{
 for(const s of [-1,1]){
  const cx=s*.034,cy=1.685,w=.028,h=.020,r=.006,coords=[];
  for(const [xx,yy,a] of [[cx+w-r,cy+h-r,0],[cx-w+r,cy+h-r,90],[cx-w+r,cy-h+r,180],[cx+w-r,cy-h+r,270]])for(let t=0;t<=4;t++){const q=(a+t*22.5)*Math.PI/180;coords.push([xx+r*Math.cos(q),yy+r*Math.sin(q),z])}
  coords.push(coords[0]);frame.push(tube(coords,.0025));frame.push(tube([[s*.063,1.692,z],[s*.082,1.694,.089],[s*.107,1.685,.003]],.0024));
 }
 frame.push(tube([[-.007,1.69,z],[0,1.694,z+.004],[.007,1.69,z]],.0025)); }
 g.add(merged(frame,metal,'Dark rectangular spectacle frame'));
 attach(root,head,g);
 const hand=root.getObjectByName('Bip01_R_Hand'),arm=root.getObjectByName('Bip01_R_Forearm');
 if(hand&&arm){const h=hand.getWorldPosition(p(0,0,0)),d=arm.getWorldPosition(p(0,0,0)).sub(h).normalize(),ring=new T.Mesh(new T.TorusGeometry(.034,.0032,7,30),new T.MeshStandardMaterial({color:'#abb0b1',roughness:.34,metalness:.8}));ring.name='Steel kara';ring.position.copy(h).addScaledVector(d,.040);ring.quaternion.setFromUnitVectors(p(0,0,1),d);attach(root,hand,ring)}
}
function highNeck(root){
 const spine=root.getObjectByName('Bip01_Spine2');if(!spine)return;
 const vertices=[],indices=[],colors=[],rows=8,sides=40,dark=new T.Color('#141619'),edge=new T.Color('#232529');
 for(let j=0;j<=rows;j++)for(let k=0;k<=sides;k++){
  const t=j/rows,a=k/sides*2*Math.PI,y=1.475+.057*t-.009*Math.max(0,Math.cos(a)),rx=.072-.005*t,rz=.077-.003*t,rib=.0009*Math.sin(k*Math.PI*.75);
  vertices.push(Math.sin(a)*(rx+rib),y,.007+Math.cos(a)*(rz+rib));colors.push(...dark.clone().lerp(edge,.15+.17*Math.sin(k*Math.PI*.75)).toArray());
  if(j&&k){const n=j*(sides+1)+k;indices.push(n-sides-2,n-sides-1,n,n-sides-2,n,n-1)}
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setIndex(indices);geo.computeVertexNormals();
 const collar=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness:.97,side:T.DoubleSide}));collar.name='Original black high-neck inner knit';attach(root,spine,collar);
}
function knitBody(model,bodySource){
 // Replace only the player wardrobe using the original crew-neck knit body
 // from the licensed Male_Adult_02. Rebind its real body skin to the bearded
 // player's existing, compatible Rocketbox bone names. No posed photo or
 // geometry approximation; real topology and original sweater normals.
 if(!bodySource?.scene)throw Error('The original licensed knit body is required');
 model.updateMatrixWorld(true);bodySource.scene.updateMatrixWorld(true);
 let old,source;model.traverse(o=>{if(o.isSkinnedMesh&&/body/.test(o.material.name))old=o});bodySource.scene.traverse(o=>{if(o.isSkinnedMesh&&/body/.test(o.material.name))source=o});
 if(!old||!source)throw Error('Compatible Rocketbox body missing');
 const raw=source.geometry,geo=raw.clone(),names=new Map(old.skeleton.bones.map((b,i)=>[b.name,i])),pos=new Float32Array(raw.attributes.position.count*3),joint=new Uint16Array(raw.attributes.position.count*4),weights=raw.attributes.skinWeight,uv=raw.attributes.uv;
 for(let i=0;i<raw.attributes.position.count;i++){
  source.getVertexPosition(i,p(0,0,0)).applyMatrix4(source.matrixWorld).toArray(pos,3*i);
  for(let j=0;j<4;j++){const bone=source.skeleton.bones[raw.attributes.skinIndex.getComponent(i,j)],id=names.get(bone?.name);if(id===undefined&&weights.getComponent(i,j)>.0001)throw Error('Incompatible sweater joint '+bone?.name);joint[i*4+j]=id??0}
 }
 geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(joint,4));geo.computeBoundingBox();geo.computeBoundingSphere();
 const sweater=new T.SkinnedMesh(geo,source.material);sweater.name='Real licensed crew-neck knit body';model.add(sweater);model.updateMatrixWorld(true);sweater.bind(new T.Skeleton(old.skeleton.bones),new T.Matrix4());old.removeFromParent();sweater.frustumCulled=false;return sweater;
}
// Build from the approved wardrobe using one real skin, original accessories
// and a single animation mixer. In a seated mode the mixer is stopped and
// the bind pose is restored before the existing contact IK is applied.
export async function buildPersonalPlayer(gltf,animations,{textureLoad,bodySource=null,wardrobe=DEFAULT_WARDROBE,lite=true}={}){
 const selection=normalizeWardrobe(wardrobe),{outfit,paggColor}=selection,knit=outfit==='olive',explorer=outfit==='explorer';
 if(!textureLoad||!gltf?.scene)throw Error('Player wardrobe assets unavailable');
 const model=clone(gltf.scene),sourceGeometry=new Set(),skeletons=new Set(),ownedTextures=new Set(),materials=new Set();
 model.name='AIR-approved-Gurzant-player';
 model.traverse(o=>{if(o.isMesh)sourceGeometry.add(o.geometry);if(o.isSkinnedMesh)skeletons.add(o.skeleton)});
 const mixer=new T.AnimationMixer(model),actions=new Map();let current=null,blend=null,active='idle',disposed=false,last=null;
 function dispose(){
  if(disposed)return;disposed=true;mixer.stopAllAction();mixer.uncacheRoot(model);
  const geometries=new Set();model.traverse(o=>{if(o.isMesh){if(!sourceGeometry.has(o.geometry))geometries.add(o.geometry);materials.add(o.material)}if(o.isSkinnedMesh)skeletons.add(o.skeleton)});
  // Each customized material is owned; original textures and mesh geometry
  // remain with the source cache. Only bespoke wardrobe maps are released here.
  geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());skeletons.forEach(s=>s.dispose());
  ownedTextures.forEach(t=>t.dispose());model.removeFromParent()
 }
 try{
  // Clone source materials before rebinding or any async work, so cancellation
  // never disposes an original shared material.
  model.traverse(o=>{if(o.isMesh){o.material=o.material.clone();materials.add(o.material)}});
  if(knit){const sweater=knitBody(model,bodySource);sweater.material=sweater.material.clone();materials.add(sweater.material);skeletons.add(sweater.skeleton)}
  if(explorer){const head=refinePersonalHead(model);groomExplorerHead(model,head);buildExplorerGarments(model)}
  const mapName=knit?'m003_body_color':'m112_body_color',newMap=knit?'olive-knit.webp':explorer?'explorer-leather.webp':outfit+'-jacket.webp',edits=[];let body=null;
  model.traverse(o=>{
   if(!o.isMesh)return;
   o.castShadow=!lite;o.receiveShadow=!lite;
   function replace(prop,name,space){edits.push(Promise.resolve().then(()=>textureLoad(name)).then(tex=>{ownedTextures.add(tex);tex.flipY=false;tex.colorSpace=space;o.material[prop]=tex;o.material.needsUpdate=true}))}
   if(o.material.map?.name===mapName)replace('map',newMap,T.SRGBColorSpace);
   if(explorer&&o.material.map?.name==='m112_head_color')replace('map','explorer-face.webp',T.SRGBColorSpace);
   if(explorer&&o.material.normalMap?.name==='m112_head_normal')replace('normalMap','explorer-face-normal.webp',T.NoColorSpace);
   if(!knit&&o.material.normalMap?.name==='m112_body_normal')replace('normalMap',explorer?'explorer-normal.webp':'jacket-normal.webp',T.NoColorSpace);
   if(explorer&&o.material.roughnessMap?.name==='m112_body_roughness')replace('roughnessMap','explorer-roughness.webp',T.NoColorSpace);
   if(o.isSkinnedMesh&&/body/i.test(o.material.name))body=o;
   if(o.material.transparent){o.material.alphaTest=Math.max(.06,o.material.alphaTest||0);o.material.depthWrite=true}
  });
  const results=await Promise.allSettled(edits);if(results.some(r=>r.status==='rejected'))throw Error('Wardrobe texture unavailable');if(!body)throw Error('Licensed body rig missing');
  pagg(model,paggColor==='black',explorer);if(outfit==='red')highNeck(model);
  if(outfit==='black'){const spine=model.getObjectByName('Bip01_Spine2');if(spine){const pts=[];for(let j=0;j<=22;j++){const t=j/22*Math.PI;pts.push([Math.cos(t)*.077,1.466-.065*Math.sin(t),.053+.087*Math.sin(t)])}const chain=new T.Mesh(tube(pts,.0023),new T.MeshStandardMaterial({color:'#bfc2be',roughness:.41,metalness:.72}));chain.name='Original silver chain';attach(model,spine,chain)}}
  model.rotation.y=Math.PI;model.updateMatrixWorld(true);model.traverse(o=>{if(o.isMesh){o.castShadow=!lite;o.receiveShadow=!lite}});
  const rest=[];model.traverse(o=>{if(o.isBone)rest.push([o,o.position.clone(),o.quaternion.clone(),o.scale.clone()])});
  const basePosition=model.position.clone(),baseRotation=model.quaternion.clone(),sole=shoeProfiles[knit?'Male_Adult_02':'Delivery_Male_01'];
  function resetPose(){
   mixer.stopAllAction();current=null;blend=null;last=null;model.position.copy(basePosition);model.quaternion.copy(baseRotation);
   for(const [o,p,q,s] of rest){o.position.copy(p);o.quaternion.copy(q);o.scale.copy(s)}model.updateMatrixWorld(true)
  }
  let runGait=null;
  function action(name){if(!actions.has(name)){if(name==='run'){if(!runGait)runGait=buildPlayerRunGait(model);actions.set(name,mixer.clipAction(runGait.clip));return actions.get(name)}const clip=animations.find(c=>c.name===name);if(!clip)throw Error('Required motion '+name+' unavailable');actions.set(name,mixer.clipAction(fitHumanGait(clip,gltf.scene)))}return actions.get(name)}
  function ground(contactTransition=false){
   let offset=0,weight=0;for(const [name,a] of actions){const w=a.isScheduled()&&a.enabled?a.getEffectiveWeight():0;if(!w)continue;offset+=w*soleOffset(name==='run'?runGait?.soles:sole?.[name],a.time/a.getClip().duration);weight+=w}
   model.position.y=basePosition.y-.025+(weight?offset/weight:0);
   if(contactTransition&&runGait){const run=actions.get('run'),w=run?.isScheduled()&&run.enabled?run.getEffectiveWeight():0;const support=runGait.floor+(w?runFlightHeight(run.time/run.getClip().duration)*w:0);const parentY=model.parent?.getWorldPosition(p(0,0,0)).y||0,lowest=runGait.lowestShoe();if(Number.isFinite(lowest))model.position.y+=parentY+support-lowest}
  }
  function moveTo(name){
   const next=action(name);if(next===current)return;const previous=new Map();for(const a of actions.values())previous.set(a,a.isScheduled()&&a.enabled?a.getEffectiveWeight():0);
   if(!next.isScheduled())next.reset().play();next.enabled=true;next.setEffectiveWeight(current?(previous.get(next)||0):1);
   blend=current?{from:previous,elapsed:0}:null;current=next;active=name;
  }
  let bodyPoses=null;
  function perform(action){
   if(!bodyPoses){stand();bodyPoses=buildBodyPoses(model)}
   if(active!==action.kind)resetPose();bodyPoses.apply(action.kind,action.progress,action.physical===true);active=action.kind;
  }
  function walk(time,speed=0){
   if(['sit','crouch','jump'].includes(active))stand();
   const delta=last===null?0:T.MathUtils.clamp(time-last,0,.25);last=time;
   const moving=speed>.15,running=speed>=(active==='run'?RUN_SPEED-.20:RUN_SPEED);
   moveTo(running?'run':moving?'walk':'idle');current.timeScale=running?T.MathUtils.clamp(speed/RUN_NOMINAL_SPEED,.68,1.45):moving?T.MathUtils.clamp(speed/.95,.16,1.8):1;
   const contactTransition=!!blend&&(active==='run'||(blend.from.get(actions.get('run'))||0)>0);
   if(blend){blend.elapsed+=delta;const u=Math.min(1,blend.elapsed/.20),w=u*u*(3-2*u);for(const [a,v] of blend.from){a.setEffectiveWeight(v+(Number(a===current)-v)*w);if(u===1&&a!==current)a.stop()}if(u===1)blend=null}
   mixer.update(delta);ground(contactTransition)
  }
  function stand(){resetPose();moveTo('idle');current.time=.34;mixer.update(0);ground();active='idle';model.updateMatrixWorld(true)}
  function seat(pose){resetPose();const contact=pose(model);active='riding';return contact}
  stand();runGait=buildPlayerRunGait(model);
  return {root:model,selection,walk,stand,seat,perform,get pose(){return active},dispose}
 }catch(e){dispose();throw e}
}
const modelUrls={
 Delivery_Male_01:new URL('./humans/Delivery_Male_01.glb',import.meta.url).href,
 Male_Adult_02:new URL('./humans/Male_Adult_02.glb',import.meta.url).href,
 'rocketbox-anims-male':new URL('./humans/rocketbox-anims-male.glb',import.meta.url).href,
};
const mapUrls={
 'explorer-face.webp':new URL('./player-wardrobe/explorer-face.webp',import.meta.url).href,
 'explorer-face-normal.webp':new URL('./player-wardrobe/explorer-face-normal.webp',import.meta.url).href,
 'explorer-leather.webp':new URL('./player-wardrobe/explorer-leather.webp',import.meta.url).href,
 'explorer-normal.webp':new URL('./player-wardrobe/explorer-normal.webp',import.meta.url).href,
 'explorer-roughness.webp':new URL('./player-wardrobe/explorer-roughness.webp',import.meta.url).href,
 'red-jacket.webp':new URL('./player-wardrobe/red-jacket.webp',import.meta.url).href,
 'black-jacket.webp':new URL('./player-wardrobe/black-jacket.webp',import.meta.url).href,
 'jacket-normal.webp':new URL('./player-wardrobe/jacket-normal.webp',import.meta.url).href,
 'olive-knit.webp':new URL('./player-wardrobe/olive-knit.webp',import.meta.url).href,
};
function releaseSource(gltf){
 const geometries=new Set(),materials=new Set(),textures=new Set(),bones=new Set();
 gltf?.scene?.traverse(o=>{if(o.isMesh){geometries.add(o.geometry);for(const m of [].concat(o.material)){materials.add(m);for(const t of Object.values(m))if(t?.isTexture)textures.add(t)}}if(o.isSkinnedMesh)bones.add(o.skeleton)});
 geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());textures.forEach(t=>{t.source?.data?.close?.();t.dispose()});bones.forEach(b=>b.dispose())
}
// One source cache and one visible controlled player across all rides. Nothing
// fetched on the portfolio, at AIR entry, during flight or hidden first person.
// An old outfit stays visible until a complete new selection has loaded.
export function createPersonalPlayer({lite=true,initial=DEFAULT_WARDROBE,loadModel=null,loadTexture=null,onStatus=()=>{},enabled=typeof globalThis.WebGL2RenderingContext==='function'||typeof window!=='undefined'&&typeof window.WebGL2RenderingContext==='function'}={}){
 const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder),textures=new T.TextureLoader();
 loadModel??=name=>loader.loadAsync(modelUrls[name]);loadTexture??=name=>textures.loadAsync(mapUrls[name]);
 const sources=new Map();let wanted=normalizeWardrobe(initial),rig=null,slot=null,attached=null,loading=false,failed=null,closed=false,lastPoseTime=-Infinity;
 function source(id){
  if(!sources.has(id)){const entry={datum:null,promise:null};entry.promise=Promise.resolve().then(()=>loadModel(id)).then(g=>{entry.datum=g;if(closed){releaseSource(g);sources.delete(id);return null}return g}).catch(e=>{sources.delete(id);throw e});sources.set(id,entry)}return sources.get(id).promise
 }
 function fallback(s,show){if(s?.fallback)s.fallback.visible=show;if(s?.group?.userData?.character){const ch=s.group.userData.character;if(show){delete ch.realMesh;delete ch.realPose;delete ch.riderContact}else if(rig){ch.realMesh=rig.root;ch.realPose=rig.pose}}}
 function detach(){
  if(attached){fallback(attached,true);rig?.root.removeFromParent();attached=null}
 }
 function mount(){
  if(!rig||!slot||attached===slot)return;
  detach();slot.group.add(rig.root);
  if(slot.seat){
   const contact=rig.seat(slot.seat);
   if(!contact||contact.errors.some(e=>e.handError>.04||e.footError>.04||e.gripError>.035||e.pegError>.035)){
    rig.root.removeFromParent();fallback(slot,true);onStatus('Seated character fit unavailable; temporary ride model.');return
   }
   if(slot.group.userData.character)slot.group.userData.character.riderContact=contact;
  }else rig.stand();
  attached=slot;fallback(slot,false);lastPoseTime=-Infinity;
 }
 function ensure(){
  if(closed||!enabled||!slot||loading||same(rig?.selection,wanted)||same(failed,wanted))return;
  loading=true;const expected={...wanted};onStatus('Preparing '+WARDROBE_OUTFITS[expected.outfit]+' / '+WARDROBE_PAGGS[expected.paggColor]+'…');
  Promise.all([source('Delivery_Male_01'),source('rocketbox-anims-male'),expected.outfit==='olive'?source('Male_Adult_02'):Promise.resolve(null)]).then(([body,motion,knit])=>{
   if(closed||!same(wanted,expected))return null;
   return buildPersonalPlayer(body,motion.animations,{wardrobe:expected,bodySource:knit,textureLoad:loadTexture,lite});
  }).then(next=>{
   if(!next)return;if(closed||!same(wanted,expected)){next.dispose();return}
   detach();rig?.dispose();rig=next;failed=null;mount();onStatus('Wardrobe ready');
  }).catch(e=>{if(!closed&&same(wanted,expected)){failed=expected;onStatus('Wardrobe could not load. Select again to retry.');console.warn('Optional player wardrobe:',e?.message)}}).finally(()=>{
   loading=false;
   if(closed){for(const v of sources.values())if(v.datum)releaseSource(v.datum);sources.clear()}
   else ensure()
  });
 }
 return {
  choose(value){const next=normalizeWardrobe(value);if(!same(wanted,next)||failed){wanted=next;failed=null;ensure()}return wanted},
  update(next,time,speed=0,bodyAction=null){if(closed)return;
   if(next!==slot){detach();slot=next;if(slot){failed=null;mount()}else if(rig)rig.root.removeFromParent()}
   if(!slot)return;ensure();
   if(rig&&attached===slot&&!slot.seat&&(time-lastPoseTime>=1/(lite?24:30)||time<lastPoseTime)){lastPoseTime=time;if(bodyAction)rig.perform(bodyAction);else rig.walk(time,speed);if(slot.group.userData.character)slot.group.userData.character.realPose=rig.pose}
  },
  get selection(){return {...wanted}},get active(){return attached?.group??null},get pending(){return loading},
  get status(){return failed?'unavailable':loading?'loading':rig?'ready':'deferred'},
  dispose(){if(closed)return;closed=true;detach();rig?.dispose();rig=null;slot=null;if(!loading){for(const v of sources.values())if(v.datum)releaseSource(v.datum);sources.clear()}}
 }
}
