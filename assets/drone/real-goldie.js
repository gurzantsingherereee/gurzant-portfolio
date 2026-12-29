// Grab3D original provider, CC0 (AI-assisted source, optimized for the web).
// The companion represents the breed rather than being an exact pet scan.
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone as cloneSkeleton} from 'three/addons/utils/SkeletonUtils.js';
export const GOLDIE_CREDIT=Object.freeze({name:'Golden Retriever · Grab3D',source:'https://grab3d.com/models/animals/golden-retriever/',license:'CC0 1.0 · AI-assisted source, optimized web rig',licenseUrl:'https://grab3d.com/dl/golden-retriever/LICENSE.txt'});
const url=new URL('./character-assets/golden-retriever-grab3d-web.glb',import.meta.url).href;
let modelRequest=null;
function getTemplate(){if(!modelRequest)modelRequest=new GLTFLoader().loadAsync(url).catch(e=>{modelRequest=null;throw e});return modelRequest;}
// Calculated from the shipped 51,974-vertex skin by scripts/bake-goldie-paws.mjs:
// each of the four actual paw soles stays within 0.9 mm of its full contact
// envelope across 440 sampled gait, sit and transition poses.
const PAW_CONTACTS=[50719,50889,50502,50548,50933,50849,50526,50929,38222,38244,38185,37879,37883,37854,38196,37803,38184,38212,37839,26196,26208,19305,26192,26223,19384,17546,13482,17550,15347,17531];
const geometryUsers=new WeakMap(),otherContacts=new WeakMap(),sitClips=new WeakMap();
export const GOLDIE_ACTIONS=Object.freeze(['hop','bow','bark','sit','follow']);
const saturate=x=>Math.max(0,Math.min(1,x));
const smooth=x=>{x=saturate(x);return x*x*(3-2*x)};
const envelope=(t,a,b)=>smooth(t/a)*smooth((1-t)/b);
const durations={hop:1.20,bow:1.8,bark:1.15};
// Procedural offsets are relative to the source rig's idle, never baked into
// its gait. Positive X pitches the +Z source's chest/head toward the floor.
function actionPose(name,t) {
 const a={},put=(bone,angle)=>{a[bone]=angle},leg=(prefix,angles)=>{for(const side of ['L','R'])for(const [part,x] of Object.entries(angles))put(prefix+part+'.'+side,x)};
 let lift=0;
 if(name==='bow'){
  const k=envelope(t,.22,.28);
  put('spine1',.44*k);put('spine2',.40*k);put('spine_04',.12*k);put('chest',.08*k);put('neck1',-.38*k);put('head',-.31*k);
  for(const side of ['L','R'])put('clavicle.'+side,-.34*k);leg('front',{Upr:-2.03*k,Lwr:.68*k,Horselink:.08*k,Foot:.23*k});put('tail2',-.18*k);
 }else if(name==='hop'){
  // Brief anticipation, spring from the ground, bounded airborne arc, land.
  const bend=t<.23?Math.sin(Math.PI*t/.23):t>.79?Math.sin(Math.PI*(t-.79)/.21):0;
  const airborne=t>.23&&t<.79?Math.sin(Math.PI*(t-.23)/.56):0;
  lift=.19*airborne;
  put('spine2',.06*bend);put('spine_04',.06*bend);put('chest',-.06*airborne);
  leg('front',{Upr:-.20*bend-.33*airborne,Lwr:.37*bend+.41*airborne,Horselink:-.20*bend-.10*airborne});
  for(const side of ['L','R']){put('rearLeg.'+side+'_01',.20*bend+.23*airborne);put('rearLwr.'+side,-.30*bend-.35*airborne);put('rearHorselink.'+side,.18*bend+.11*airborne)}
  put('neck1',-.10*airborne);put('head',.06*airborne);put('tail2',-.14*airborne);
 }else if(name==='bark'){
  const b1=Math.max(0,1-Math.abs(t-.26)/.20),b2=Math.max(0,1-Math.abs(t-.65)/.20),k=smooth(Math.max(b1,b2));
  put('chest',-.05*k);put('neck1',-.12*k);put('head',-.13*k);put('jaw',.24*k);
 }
 return {angles:a,lift};
}
function borrowGeometry(g){geometryUsers.set(g,(geometryUsers.get(g)||0)+1)}
function releaseGeometry(g){const n=(geometryUsers.get(g)||1)-1;if(n)geometryUsers.set(g,n);else{geometryUsers.delete(g);g.dispose()}}
function pawContacts(g){
 const a=g.attributes.position;
 if(a.count===51974&&g.index?.count===144000&&Math.abs(g.boundingBox.max.y-.67802435)<1e-5)return PAW_CONTACTS;
 // A different user-supplied rig still gets geometry-derived contacts; never
 // use stale vertex IDs. The fallback is cached on the source geometry.
 if(otherContacts.has(g))return otherContacts.get(g);
 const feet=[[],[],[],[]];for(let i=0;i<a.count;i++){const x=a.getX(i),y=a.getY(i),z=a.getZ(i);if(y<.105)feet[(x>=0?1:0)+(z>=0?2:0)].push({i,x,y,z})}
 const ids=feet.flatMap(f=>f.sort((a,b)=>a.y-b.y).slice(0,42).map(p=>p.i));otherContacts.set(g,ids);return ids
}
function coatMaterial(src){
 const m=src.clone();if(!m.normalMap||!m.map)return m;
 // The CC0 asset already supplies colour, individual coat normals and local
 // roughness. Let golden fibres catch soft grazing light, not the dark eyes or
 // nose. No shells, extra texture samples, transparency or extra draw calls.
 m.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
   float airCoatGrazing = 1.0 - saturate(dot(normal, geometryViewDir));
   float airCoatMask = smoothstep(0.035, 0.22, diffuseColor.r - diffuseColor.b);
   float airCoatNear = 1.0 - smoothstep(3.0, 9.0, vViewPosition.z);
   reflectedLight.indirectSpecular += (reflectedLight.indirectDiffuse + 0.22 * reflectedLight.directDiffuse)
      * vec3(0.16,0.12,0.085) * (airCoatGrazing * airCoatGrazing * airCoatMask * airCoatNear);`)};
 m.customProgramCacheKey=()=>'air-goldie-coat-v1';return m
}
export function buildRealGoldieInstance(gltf,{stationary=false}={}){
 const model=cloneSkeleton(gltf.scene);let skin=null;
 model.traverse(o=>{if(o.isMesh){borrowGeometry(o.geometry);o.material=Array.isArray(o.material)?o.material.map(coatMaterial):coatMaterial(o.material);o.castShadow=false;o.receiveShadow=true;o.frustumCulled=false;if(o.isSkinnedMesh)skin=o}});
 if(!skin)throw Error('Golden Retriever rig missing');
 // Source skeleton faces +Z; AIR player/companion heading uses -Z.
 model.rotation.y=Math.PI;model.updateMatrixWorld(true);
 // The source GLB stores exact rest-pose POSITION min/max. The bind pose
 // equals this surface: use its eight corners, not three 52k-vertex CPU passes.
 const geometry=skin.geometry;if(!geometry.boundingBox)geometry.computeBoundingBox();
 const bound=new T.Box3().copy(geometry.boundingBox).applyMatrix4(skin.matrixWorld),size=bound.getSize(new T.Vector3());
 if(!Number.isFinite(size.y)||size.y<.25||size.y>2)throw Error('Golden Retriever physical size invalid');
 model.scale.multiplyScalar(.68/size.y);model.updateMatrixWorld(true);
 const fitted=bound.copy(geometry.boundingBox).applyMatrix4(skin.matrixWorld),center=fitted.getCenter(new T.Vector3());fitted.getSize(size);
 model.position.set(-center.x,-fitted.min.y,-center.z);model.updateMatrixWorld(true);
 const parent=new T.Group();parent.name='Realistic Golden Retriever · Grab3D CC0';parent.add(model);
 const mixer=new T.AnimationMixer(model),clips=new Map(gltf.animations.map(c=>[c.name.toLowerCase(),c])),actions={};
 if(!clips.has('idle')||!clips.has('walk')||!clips.has('run'))throw Error('Golden Retriever movement clips missing');
 // Binding hundreds of unused animation tracks on entry stalls the first view.
 // The decoded source is cached; bind each gait only on its first use.
 function actionFor(name){if(actions[name])return actions[name];let clip=clips.get(name);if(name==='sit'){if(!sitClips.has(clip))sitClips.set(clip,T.AnimationUtils.subclip(clip,'sit-hold',0,61,24));clip=sitClips.get(clip)}
  const a=actions[name]=mixer.clipAction(clip);if(name==='sit'){a.setLoop(T.LoopOnce,1);a.clampWhenFinished=true}return a}
 const pawIndices=pawContacts(geometry);
 const sample=new T.Vector3(),inverse=new T.Matrix4(),tails=['tail2','tail3','tail4'].map(n=>model.getObjectByName(n)).filter(Boolean),rawTail=tails.map(b=>b.quaternion.clone());let greetFor=0,gestureName=null,gestureTime=0,forcedSit=false;
 function restoreTail(){tails.forEach((b,i)=>b.quaternion.copy(rawTail[i]))}
 function lowerTail(){tails.forEach((b,i)=>{rawTail[i].copy(b.quaternion);b.rotateX(i===0?-.38:i===1?-.18:-.09);if(greetFor>0&&i===0)b.rotateY(Math.sin(greetFor*11)*.12)})}
 const baseY=model.position.y;
 // Restore the pre-action bones before advancing the real clip, even on
 // cancellation or when a different gesture interrupts it.
 let gestureContacts=null;
 const savedPose=new Map(),poseBones=new Map(skin.skeleton.bones.map(b=>[b.name,b]));
 function restorePose(){for(const [bone,q] of savedPose)bone.quaternion.copy(q);savedPose.clear()}
 function applyPose(name,t){if(!name)return 0;const {angles,lift}=actionPose(name,t);for(const [n,x] of Object.entries(angles)){const b=poseBones.get(n)||poseBones.get(n.replaceAll('.',''));if(!b||Math.abs(x)<1e-8)continue;savedPose.set(b,b.quaternion.clone());b.rotateX(x)}return lift}
 function groundFeet(clip,lift=0){parent.updateWorldMatrix(true,false);parent.updateMatrixWorld(true);inverse.copy(parent.matrixWorld).invert().multiply(skin.matrixWorld);let low=Infinity;
  // A new gesture can plant the side of a paw instead of its usual
  // sole. Build a slightly wider contact envelope once, only on opt-in.
  if(gestureName&&!gestureContacts){const a=geometry.attributes.position,bins=[[],[],[],[]];
   for(let i=0;i<a.count;i++)if(a.getY(i)<.12)bins[(a.getX(i)>=0?1:0)+(a.getZ(i)>=0?2:0)].push(i);
   gestureContacts=[...new Set([...pawIndices,...bins.flatMap(ids=>ids.sort((x,y)=>a.getY(x)-a.getY(y)).slice(0,72))])];
  }
  for(const i of gestureName&&gestureContacts?gestureContacts:pawIndices){skin.getVertexPosition(i,sample).applyMatrix4(inverse);low=Math.min(low,sample.y)}
  if(Number.isFinite(low)){const uncorrected=low-(model.position.y-baseY),target=clip==='run'&&uncorrected>.015?Math.min(uncorrected,.05):clip==='sit'?(forcedSit?.012:.018):gestureName==='hop'?.012:.003;model.position.y+=target+lift-low}
 }
 let last=null,active='idle',stoppedFor=0;actionFor('idle').play();mixer.update(0);lowerTail();groundFeet('idle');
 function change(next){const prev=actions[active],a=actionFor(next);a.reset();if(['walk','run'].includes(active)&&['walk','run'].includes(next))a.time=prev.time/prev.getClip().duration*a.getClip().duration;
  a.play().crossFadeFrom(prev,.20,false);active=next}
 function animate(t,speed=0){const dt=last===null?0:Math.max(0,Math.min(.20,t-last));last=t;
  if(!stationary&&speed>.13&&(gestureName||forcedSit)){gestureName=null;gestureTime=0;forcedSit=false;stoppedFor=0}
  stoppedFor=speed>.13?0:stoppedFor+dt;
  if(gestureName){gestureTime+=dt;if(gestureTime>=durations[gestureName]){gestureName=null;gestureTime=0;stoppedFor=0}}
  const next=gestureName?'idle':!stationary&&speed>2.1?'run':!stationary&&speed>.13?'walk':clips.has('sit')&&(forcedSit||stoppedFor>3)?'sit':'idle';
  if(next!==active)change(next);else if(!savedPose.size&&!gestureName&&(dt===0||(active==='sit'&&actions.sit.paused&&greetFor<=0)))return;
  const action=actions[active];action.setEffectiveTimeScale(active==='walk'?T.MathUtils.clamp(speed/1.2,.7,1.6):active==='run'?T.MathUtils.clamp(speed/3.1,.75,1.4):1);
  restorePose();restoreTail();greetFor=Math.max(0,greetFor-dt);mixer.update(dt);lowerTail();
  const lift=applyPose(gestureName,gestureName?gestureTime/durations[gestureName]:0);groundFeet(active,lift);
 }
 function command(name){
  if(!GOLDIE_ACTIONS.includes(name))return false;
  // No floor teleport or persistent bone change. Follow cancels a command;
  // movement interrupts it on the next animation step.
  gestureName=durations[name]?name:null;gestureTime=0;forcedSit=name==='sit'&&clips.has('sit');stoppedFor=0;greetFor=name==='follow'?0:2;
  if(active==='sit'&&!forcedSit)change('idle');return true
 }
 function greet(){command('follow');greetFor=2}
 let disposed=false;function dispose(){if(disposed)return;disposed=true;mixer.stopAllAction();mixer.uncacheRoot(model);const skeletons=new Set();model.traverse(o=>{if(o.isMesh){releaseGeometry(o.geometry);if(o.skeleton)skeletons.add(o.skeleton);for(const m of [].concat(o.material))m.dispose()}});skeletons.forEach(s=>s.dispose());parent.removeFromParent()}
 return {root:parent,model,skin,animate,greet,command,dispose,get clip(){return active},get action(){return gestureName||(forcedSit?'sit':null)},size};
}
// Synchronous fallback exists for entry and failure, but normal launch never
// decodes the model until the companion is actually near or a home is opened.
export function attachRealGoldie(group,fallback,animateFallback,{stationary=false,load=getTemplate,createFallback}={}){
 const character=group.userData.character;let pending=null,instance=null,disposed=false,failed=false,pendingGreeting=false,pendingCommand=null;
 if(fallback)fallback.visible=false;character.status='not-requested';
 function ensure(){if(disposed||failed)return pending;if(!pending){character.status='loading';pending=Promise.resolve().then(load).then(gltf=>{
   if(disposed)return null;instance=buildRealGoldieInstance(gltf,{stationary});if(disposed){instance.dispose();return null}group.add(instance.root);if(fallback)fallback.visible=false;character.mesh=instance.skin;character.status='realistic';if(pendingGreeting){pendingGreeting=false;instance.greet()}if(pendingCommand){instance.command(pendingCommand);pendingCommand=null}return instance;
 }).catch(e=>{if(!disposed){failed=true;character.status='fallback';if(!fallback&&createFallback){const f=createFallback();fallback=f.mesh;animateFallback=f.animate;character.mesh=fallback}if(fallback)fallback.visible=true;group.name='Goldie · fallback preview (licensed model unavailable)';console.warn('Goldie model unavailable:',e?.message||e)}return null});}return pending;}
 character.animate=(t,speed=0,phase=0)=>{if(disposed)return;ensure();if(instance)instance.animate(t,speed);else animateFallback?.(t,speed,phase)};
 character.load=ensure;character.greet=()=>{if(disposed)return;ensure();if(instance)instance.greet();else pendingGreeting=true};
 character.command=name=>{if(disposed||failed||!GOLDIE_ACTIONS.includes(name))return false;ensure();if(instance)return instance.command(name);pendingCommand=name;return true};
 Object.defineProperty(character,'action',{get:()=>instance?.action||((pendingCommand&&pendingCommand!=='follow')?pendingCommand:null)});character.dispose=()=>{if(disposed)return;disposed=true;instance?.dispose();if(fallback){fallback.skeleton?.dispose();fallback.geometry.dispose();if(stationary)fallback.material.dispose()}group.removeFromParent()};
 return group;
}
