// Original AIR integration of Microsoft Rocketbox adult characters (MIT).
// Only nearby characters request assets; original character API and seated
// player rig stay intact, and no 3D resources are fetched on the normal site.
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {clone as cloneRig} from 'three/addons/utils/SkeletonUtils.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {npcModelCandidates,chooseNPCModel,forestDutyKit} from './npc-appearance.js';
import {fitHumanGait,soleOffset} from './human-gait.js';
import shoeProfiles from './humans/sole-contacts.json' with {type:'json'};
import manifest from './humans/manifest.json' with {type:'json'};
const modelUrls={
 './humans/Business_Female_01.glb':new URL('./humans/Business_Female_01.glb',import.meta.url).href,
 './humans/Delivery_Male_01.glb':new URL('./humans/Delivery_Male_01.glb',import.meta.url).href,
 './humans/Female_Adult_05.glb':new URL('./humans/Female_Adult_05.glb',import.meta.url).href,
 './humans/Female_Adult_08.glb':new URL('./humans/Female_Adult_08.glb',import.meta.url).href,
 './humans/Female_Adult_14.glb':new URL('./humans/Female_Adult_14.glb',import.meta.url).href,
 './humans/Male_Adult_02.glb':new URL('./humans/Male_Adult_02.glb',import.meta.url).href,
 './humans/Male_Adult_08.glb':new URL('./humans/Male_Adult_08.glb',import.meta.url).href,
 './humans/Male_Adult_15.glb':new URL('./humans/Male_Adult_15.glb',import.meta.url).href,
 './humans/Medical_Male_03.glb':new URL('./humans/Medical_Male_03.glb',import.meta.url).href,
 './humans/Medical_Female_02.glb':new URL('./humans/Medical_Female_02.glb',import.meta.url).href,
 './humans/Wood_Male_01.glb':new URL('./humans/Wood_Male_01.glb',import.meta.url).href,
 './humans/rocketbox-anims-female.glb':new URL('./humans/rocketbox-anims-female.glb',import.meta.url).href,
 './humans/rocketbox-anims-male.glb':new URL('./humans/rocketbox-anims-male.glb',import.meta.url).href,
};
const metadata=new Map(manifest.files.map(x=>[x.id,x]));
// Managers for rural towns, nearby railway cars and the capital may overlap.
// A scene-local weak registry also avoids duplicating a visible nearby face
// when a second manager mounts, without ever swapping an already visible face.
const sceneFaces=new WeakMap();
function faceRegistry(group){let root=group;while(root.parent)root=root.parent;if(!sceneFaces.has(root))sceneFaces.set(root,new Map());return sceneFaces.get(root);}
// Reserve across the scene's bounded active pools, not only their initial
// 65m radius. Two groups approaching each other must not introduce a clone.
// A pending load also owns its identity; release on unload or failed decode.
function reservedFaces(group,registry){const out=new Set();for(const [g,id] of registry){if(g!==group&&g.parent&&id!==HUMAN_ROLES.player)out.add(id);}return out;}
export const HUMAN_ROLES=Object.freeze(manifest.roles);
const geometryOf=g=>g.index?g.toNonIndexed():g;
function merged(parts,material,name){const all=parts.map(geometryOf),geo=mergeGeometries(all,false);for(const g of all)g.dispose();for(const g of parts)if(!all.includes(g))g.dispose();const o=new T.Mesh(geo,material);o.name=name;return o}
function line(points,r=.003){const curve=new T.CatmullRomCurve3(points.map(p=>new T.Vector3(...p)));return new T.TubeGeometry(curve,Math.max(8,points.length*2),r,5,false)}
const TURBAN_PROFILE=[[1.705,.103,.111],[1.721,.119,.127],[1.75,.137,.143],[1.786,.132,.136],[1.821,.118,.118],[1.849,.082,.083],[1.876,.041,.045],[1.888,.003,.003]];
function clothPoint(y,a,extra=0){
 let i=1;while(i<TURBAN_PROFILE.length-1&&y>TURBAN_PROFILE[i][0])i++;
 const l=TURBAN_PROFILE[i-1],r=TURBAN_PROFILE[i],f=T.MathUtils.clamp((y-l[0])/(r[0]-l[0]),0,1),rx=T.MathUtils.lerp(l[1],r[1],f)+extra,rz=T.MathUtils.lerp(l[2],r[2],f)+extra;
 return [Math.sin(a)*rx,y+.006*Math.cos(a)*Math.sin((y-1.705)/.183*Math.PI),.013+Math.cos(a)*rz];
}
function originalPagg(avatar,variant){
 // Precise rest-pose joint coordinates measured on Delivery_Male_01 (metres):
 // head y=1.587, hair top=1.815; left/right eye x=+/-0.0319,y=1.686,z=.094.
 // This is a cloth accessory around an original fictional model, not a photo likeness.
 const head=avatar.getObjectByName('Bip01_Head')||avatar.getObjectByName('Bip01 Head');
 if(!head||variant!=='player')return null;
 const group=new T.Group();group.name='Original AIR Sikh pagg and glasses';avatar.add(group);avatar.updateMatrixWorld(true);
 const sides=36,rows=16,verts=[],idx=[];
 for(let j=0;j<=rows;j++)for(let k=0;k<=sides;k++){const y=1.705+.183*j/rows,a=k/sides*Math.PI*2;verts.push(...clothPoint(y,a));if(j&&k){const i=j*(sides+1)+k;idx.push(i-sides-2,i-sides-1,i,i-sides-2,i,i-1)}}
 const crown=new T.BufferGeometry();crown.setAttribute('position',new T.Float32BufferAttribute(verts,3));crown.setIndex(idx);crown.computeVertexNormals();
 const cmat=new T.MeshStandardMaterial({color:'#24262c',roughness:.91});group.add(new T.Mesh(crown,cmat));
 const ridge=[];
 for(let k=0;k<5;k++){const p=[];for(let i=0;i<=40;i++){const a=-Math.PI+i/40*Math.PI*2,y=1.728+k*.022+.014*Math.sin(a+(k%2?1.1:-.9));p.push(clothPoint(y,a,.0026));}ridge.push(line(p,.0041))}
 // Two converging forehead folds distinguish wrapped cloth from a flat cap.
 for(const sign of [-1,1]){const p=[];for(let i=0;i<=20;i++){const t=i/20,a=sign*(1.34*(1-t)),y=1.755-.035*t;p.push(clothPoint(y,a,.005));}ridge.push(line(p,.0051))}
 const rmat=new T.MeshStandardMaterial({color:'#393b43',roughness:.90});group.add(merged(ridge,rmat,'Pagg fabric folds'));
 const parts=[],metal=new T.MeshStandardMaterial({color:'#b6b8b7',metalness:.36,roughness:.34});
 for(const sign of [-1,1]){const g=new T.TorusGeometry(.026,.0019,6,28);g.translate(sign*.035,1.686,.132);parts.push(g);parts.push(line([[sign*.060,1.693,.13],[sign*.083,1.695,.080],[sign*.10,1.686,.005]],.0018))}
 parts.push(line([[-.009,1.69,.133],[0,1.695,.139],[.009,1.69,.133]],.0017));group.add(merged(parts,metal,'Round spectacles'));
 // Source model already contains natural beard; preserve its head texture.
 head.attach(group);return group
}
function disposeOwned(root){
 const gs=new Set(),ms=new Set(),ts=new Set();root?.traverse(o=>{if(o.isMesh){gs.add(o.geometry);for(const m of [].concat(o.material||[])){ms.add(m);for(const v of Object.values(m))if(v?.isTexture)ts.add(v)}}});gs.forEach(g=>g.dispose());ms.forEach(m=>m.dispose());ts.forEach(t=>{t.source?.data?.close?.();t.dispose()});
}
function releaseClone(rec){
 if(!rec)return;rec.mixer?.stopAllAction();rec.mixer?.uncacheRoot(rec.model);if(rec.accessories)disposeOwned(rec.accessories);
 const bones=new Set();rec.model?.traverse(o=>{if(o.isSkinnedMesh)bones.add(o.skeleton)});bones.forEach(s=>s.dispose());rec.model?.removeFromParent();
 const ch=rec.group.userData.character;if(ch){ch.mesh.visible=true;ch.animate=rec.fallback;delete ch.realMesh;delete ch.speak;delete ch.realPose;delete ch.realModelId;delete ch.riderContact}
}
function defaultLoad(file){const url=modelUrls['./humans/'+file];if(!url)return Promise.reject(Error('Missing human asset '+file));const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);return loader.loadAsync(url)}
export function createHumanUpgrader({lite=true,limit=lite?3:4,floorClearance=0,load=defaultLoad,enabled=typeof globalThis.WebGL2RenderingContext==='function'||typeof window!=='undefined'&&typeof window.WebGL2RenderingContext==='function'}={}){
 const sources=new Map(),clips=new Map(),active=new Map(),remembered=new WeakMap();let stopped=false,serial=Promise.resolve(),generation=0;
 function trim(){
  // Every active clone shares geometry/materials with its original, so only
  // release an idle source. Keep at most one warm decoded extra model.
  for(const [id,v] of sources)if(!v.refs&&v.scene&&(stopped||sources.size>limit+1)){disposeOwned(v.scene);sources.delete(id)}
 }
 function request(id){
  let v=sources.get(id);if(v){v.refs++;return v}
  v={refs:1,scene:null};sources.set(id,v);
  // Serialise decode: multiple pedestrians entering at once do not allocate
  // many skin/texture decodes on the same mobile frame.
  v.ready=serial.then(()=>{if(stopped||v.refs===0)return null;return load(id+'.glb')}).then(a=>{
   if(a){const sc=a.scene||a;if(stopped||v.refs===0){disposeOwned(sc);return null}v.scene=sc;}return v.scene;
  }).catch(e=>{if(!stopped)console.warn('Optional human asset unavailable:',id,e?.message);return null});
  serial=v.ready.then(()=>{});return v;
 }
 function motion(gender){
  if(!clips.has(gender)){// no geometry/skin in these little original shared motion files
   const p=load('rocketbox-anims-'+gender+'.glb').then(g=>g.animations||[]).catch(()=>[]);clips.set(gender,p)
  }return clips.get(gender)
 }
 function remove(group){
  const rec=active.get(group);if(!rec)return;active.delete(group);rec.registry?.delete(group);rec.cancelled=true;releaseClone(rec);rec.source.refs=Math.max(0,rec.source.refs-1);
  if(!rec.source.refs&&!rec.source.scene&&sources.get(rec.id)===rec.source)sources.delete(rec.id);trim()
 }
 function mount(group){
  const ch=group?.userData?.character;if(!ch?.mesh||active.has(group))return;
  const variant=ch.variant,role=ch.roleKey||variant;
  const identity=ch.appearanceKey||group.userData.residentId||group.name+'@'+group.position.x.toFixed(1)+','+group.position.z.toFixed(1);
  const candidates=npcModelCandidates(variant,role,identity,HUMAN_ROLES[variant]||HUMAN_ROLES.ambient);
  const registry=faceRegistry(group),id=variant==='player'?HUMAN_ROLES.player:chooseNPCModel(candidates,{used:new Set([...active.values()].map(r=>r.id)),nearby:reservedFaces(group,registry),remembered:remembered.get(group)});
  const row=metadata.get(id);if(!row)return;remembered.set(group,id);registry.set(group,id);
  const source=request(id),rec={group,id,registry,source,fallback:ch.animate,model:null,cancelled:false,accessories:null,mixer:null};active.set(group,rec);
  Promise.all([source.ready,ch.seatPose?Promise.resolve([]):motion(row.gender)]).then(([src,anims])=>{
   if(!src||stopped||rec.cancelled||!active.has(group)||(!ch.seatPose&&!anims.some(a=>a.name==='idle'))){if(active.get(group)===rec)registry.delete(group);return;}
   const model=rec.model=cloneRig(src);model.name='AIR-real-human-'+variant;model.updateMatrixWorld(true);
   rec.accessories=variant==='player'?originalPagg(model,variant):role==='forest-guard'||variant==='ranger'?forestDutyKit(model):null;model.rotation.y=Math.PI;model.traverse(o=>{if(o.isMesh){o.castShadow=!lite;o.receiveShadow=!lite;if(o.material?.transparent){o.material.alphaTest=Math.max(.02,o.material.alphaTest||0);o.renderOrder=2}}});
   group.add(model);
   if(ch.seatPose){const result=ch.seatPose(model);if(!result||result.errors.some(e=>e.handError>.04||e.footError>.04)){releaseClone(rec);registry.delete(group);rec.model=null;rec.accessories=null;return}ch.riderContact=result;ch.mesh.visible=false;ch.realMesh=model;ch.realModelId=id;ch.realPose='riding';ch.animate=()=>{};return}
   const mixer=rec.mixer=new T.AnimationMixer(model),actions=new Map(),rows=shoeProfiles[id],trackMap=new Map(anims.map(a=>[a.name,a]));
   source.fits??=new Map();function action(name){
    if(actions.has(name))return actions.get(name);if(!trackMap.has(name))return null;
    if(!source.fits.has(name))source.fits.set(name,fitHumanGait(trackMap.get(name),src));
    const a=mixer.clipAction(source.fits.get(name));actions.set(name,a);return a;
   }
   const baseY=model.position.y-(ch.floorClearance??floorClearance);let current=action('idle'),last=null,speakingFor=0;
   function ground(){let y=0,weight=0;for(const [name,a] of actions){const w=a.getEffectiveWeight();if(!w||!a.enabled)continue;y+=w*soleOffset(rows?.[name],a.time/a.getClip().duration);weight+=w}model.position.y=baseY+(weight?y/weight:0)}
   current.play();mixer.update(0);ground();ch.mesh.visible=false;ch.realMesh=model;ch.realModelId=id;ch.realPose='idle';
   let blend=null;
   function moveTo(name){
    const next=action(name)||current;if(next===current)return;
    const from=new Map();for(const a of actions.values())from.set(a,a.isScheduled()&&a.enabled?a.getEffectiveWeight():0);
    if(!next.isScheduled())next.reset().play();next.enabled=true;next.setEffectiveWeight(from.get(next)||0);current=next;ch.realPose=next.getClip().name;blend={from,elapsed:0}
   }
   function blendPose(dt){if(!blend)return;blend.elapsed+=dt;const u=Math.min(1,blend.elapsed/.20),w=u*u*(3-2*u);
    for(const [a,v] of blend.from){a.setEffectiveWeight(v+(Number(a===current)-v)*w);if(u===1&&a!==current)a.stop()}if(u===1)blend=null
   }
   ch.speak=()=>{if(!trackMap.has('talk'))return;speakingFor=Math.min(3,trackMap.get('talk').duration);moveTo('talk')};
   ch.animate=(time,speed=0,phase=0)=>{
    const delta=last===null?0:T.MathUtils.clamp(time-last,0,.25);if(last===null&&phase&&current.getClip().name==='idle')current.time=((phase%1)+1)%1*current.getClip().duration;last=time;
    if(speed>.15)speakingFor=0;else speakingFor=Math.max(0,speakingFor-delta);
    moveTo(speed>.15?'walk':speakingFor>0?'talk':'idle');
    current.timeScale=speed>.15?T.MathUtils.clamp(speed/.95,.16,1.6):1;blendPose(delta);mixer.update(delta);ground()
   };
  }).catch(e=>{if(active.get(group)===rec&&!ch.realMesh){registry.delete(group);releaseClone(rec);rec.model=null;rec.accessories=null;}if(!stopped)console.warn('Optional posed human fallback:',e?.message)});
 }
 return{
  setActive(groups=[]){if(!enabled||stopped)return;if(groups.length===active.size&&groups.length<=limit&&groups.every(g=>active.has(g)))return;const desired=new Set(groups.filter(Boolean).slice(0,limit));for(const g of active.keys())if(!desired.has(g))remove(g);for(const g of desired)mount(g);trim()},
  get activeCount(){return active.size},get cachedCount(){return sources.size},
  dispose(){stopped=true;for(const g of [...active.keys()])remove(g);for(const v of sources.values())if(v.scene)disposeOwned(v.scene);sources.clear();clips.clear()}
 };
}
