// Original AIR integration of Microsoft Rocketbox adult characters (MIT).
// Only nearby characters request assets; original character API and seated
// player rig stay intact, and no 3D resources are fetched on the normal site.
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {MeshoptDecoder} from 'three/addons/libs/meshopt_decoder.module.js';
import {clone as cloneRig} from 'three/addons/utils/SkeletonUtils.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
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
 './humans/rocketbox-anims-female.glb':new URL('./humans/rocketbox-anims-female.glb',import.meta.url).href,
 './humans/rocketbox-anims-male.glb':new URL('./humans/rocketbox-anims-male.glb',import.meta.url).href,
};
const metadata=new Map(manifest.files.map(x=>[x.id,x]));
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
 const ch=rec.group.userData.character;if(ch){ch.mesh.visible=true;ch.animate=rec.fallback;delete ch.realMesh}
}
function fittedClip(clip,root){
 const c=clip.clone(),pelvis=root.getObjectByName('Bip01_Pelvis')||root.getObjectByName('Bip01 Pelvis');
 // Source motion remains authentic, but world movement belongs to gameplay.
 // Preserve relative vertical hip movement; do not let original root travel
 // move a pedestrian off the accepted collision/road position.
 c.tracks=c.tracks.filter(track=>!/^(Bip01|Root)\.position$/i.test(track.name));
 for(const tr of c.tracks)if(pelvis&&/Bip01[_ ]Pelvis\.position$/i.test(tr.name)){
  const v=tr.values,y0=v[1];for(let i=0;i<v.length;i+=3){v[i]=pelvis.position.x;v[i+1]=pelvis.position.y+v[i+1]-y0;v[i+2]=pelvis.position.z}
 }return c
}
function defaultLoad(file){const url=modelUrls['./humans/'+file];if(!url)return Promise.reject(Error('Missing human asset '+file));const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);return loader.loadAsync(url)}
export function createHumanUpgrader({lite=true,limit=lite?3:4,load=defaultLoad,enabled=typeof globalThis.WebGL2RenderingContext==='function'||typeof window!=='undefined'&&typeof window.WebGL2RenderingContext==='function'}={}){
 const sources=new Map(),clips=new Map(),active=new Map();let stopped=false,serial=Promise.resolve(),generation=0;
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
  const rec=active.get(group);if(!rec)return;active.delete(group);rec.cancelled=true;releaseClone(rec);rec.source.refs=Math.max(0,rec.source.refs-1);
  if(!rec.source.refs&&!rec.source.scene&&sources.get(rec.id)===rec.source)sources.delete(rec.id);trim()
 }
 function mount(group){
  const ch=group?.userData?.character;if(!ch?.mesh||active.has(group))return;
  const variant=ch.variant,id=HUMAN_ROLES[variant]||HUMAN_ROLES.ambient,row=metadata.get(id);if(!row)return;
  const source=request(id),rec={group,id,source,fallback:ch.animate,model:null,cancelled:false,accessories:null,mixer:null};active.set(group,rec);
  Promise.all([source.ready,motion(row.gender)]).then(([src,anims])=>{
   if(!src||stopped||rec.cancelled||!active.has(group)||!anims.some(a=>a.name==='idle'))return;
   const model=rec.model=cloneRig(src);model.name='AIR-real-human-'+variant;model.updateMatrixWorld(true);
   rec.accessories=originalPagg(model,variant);model.rotation.y=Math.PI;model.traverse(o=>{if(o.isMesh){o.castShadow=!lite;o.receiveShadow=!lite;if(o.material?.transparent){o.material.alphaTest=Math.max(.02,o.material.alphaTest||0);o.renderOrder=2}}});
   group.add(model);const mixer=rec.mixer=new T.AnimationMixer(model),actions=new Map(anims.map(a=>[a.name,mixer.clipAction(fittedClip(a,model))]));let current=actions.get('idle'),last=null;
   current.play();mixer.update(0);ch.mesh.visible=false;ch.realMesh=model;ch.animate=(time,speed=0,phase=0)=>{
    const delta=last===null?0:T.MathUtils.clamp(time-last,0,.25);last=time;
    const target=actions.get(speed>.15?'walk':'idle')||current;
    if(target!==current){target.reset().fadeIn(.18).play();current.fadeOut(.18);current=target}
    current.timeScale=speed>.15?T.MathUtils.clamp(speed/.95,.4,1.5):1;mixer.update(delta)
   };
  }).catch(e=>{if(!stopped)console.warn('Optional posed human fallback:',e?.message)});
 }
 return{
  setActive(groups=[]){if(!enabled||stopped)return;const desired=new Set(groups.filter(Boolean).slice(0,limit));for(const g of active.keys())if(!desired.has(g))remove(g);for(const g of desired)mount(g);trim()},
  get activeCount(){return active.size},get cachedCount(){return sources.size},
  dispose(){stopped=true;for(const g of [...active.keys()])remove(g);for(const v of sources.values())if(v.scene)disposeOwned(v.scene);sources.clear();clips.clear()}
 };
}
