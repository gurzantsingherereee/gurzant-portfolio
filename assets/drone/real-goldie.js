// Grab3D original provider, CC0 (AI-assisted source, optimized for the web).
// The companion represents the breed rather than being an exact pet scan.
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {clone as cloneSkeleton} from 'three/addons/utils/SkeletonUtils.js';
export const GOLDIE_CREDIT=Object.freeze({name:'Golden Retriever · Grab3D',source:'https://grab3d.com/models/animals/golden-retriever/',license:'CC0 1.0 · AI-assisted source, optimized web rig',licenseUrl:'https://grab3d.com/dl/golden-retriever/LICENSE.txt'});
const url=new URL('./character-assets/golden-retriever-grab3d-web.glb',import.meta.url).href;
let modelRequest=null;
function getTemplate(){if(!modelRequest)modelRequest=new GLTFLoader().loadAsync(url).catch(e=>{modelRequest=null;throw e});return modelRequest;}
export function buildRealGoldieInstance(gltf,{stationary=false}={}){
 const model=cloneSkeleton(gltf.scene);let skin=null;
 model.traverse(o=>{if(o.isMesh){o.geometry=o.geometry.clone();o.material=Array.isArray(o.material)?o.material.map(m=>m.clone()):o.material.clone();o.castShadow=false;o.receiveShadow=true;o.frustumCulled=false;if(o.isSkinnedMesh)skin=o}});
 if(!skin)throw Error('Golden Retriever rig missing');
 // Source skeleton faces +Z; AIR player/companion heading uses -Z.
 model.rotation.y=Math.PI;model.updateMatrixWorld(true);
 const bound=new T.Box3().setFromObject(model,true),size=bound.getSize(new T.Vector3());
 if(!Number.isFinite(size.y)||size.y<.25||size.y>2)throw Error('Golden Retriever physical size invalid');
 model.scale.multiplyScalar(.68/size.y);model.updateMatrixWorld(true);
 const fitted=new T.Box3().setFromObject(model,true),center=fitted.getCenter(new T.Vector3());
 model.position.set(-center.x,-fitted.min.y,-center.z);model.updateMatrixWorld(true);const baseY=model.position.y;
 const parent=new T.Group();parent.name='Realistic Golden Retriever · Grab3D CC0';parent.add(model);
 const mixer=new T.AnimationMixer(model),actions={};
 for(const name of ['idle','walk','run','sit']){const clip=gltf.animations.find(c=>c.name.toLowerCase()===name);if(clip)actions[name]=mixer.clipAction(name==='sit'?T.AnimationUtils.subclip(clip,'sit-hold',0,61,24):clip)}
 if(!actions.idle||!actions.walk||!actions.run)throw Error('Golden Retriever movement clips missing');
 // Contact samples come from actual paw geometry (four rest-pose low quadrants)
 // and their real skin weights. A few dozen samples per paw, never a full-mesh
 // bounding box on every frame. The single character wrapper owns world motion.
 const position=skin.geometry.attributes.position,groups=[[],[],[],[]];
 for(let i=0;i<position.count;i++){const x=position.getX(i),y=position.getY(i),z=position.getZ(i);if(y<.105)groups[(x>=0?1:0)+(z>=0?2:0)].push({i,x,y,z})}
 const pawIndices=groups.flatMap(g=>{g.sort((a,b)=>a.y-b.y);const seen=new Set(),ids=[];for(const p of g){const key=[p.x,p.y,p.z].map(v=>Math.round(v*1000)).join(',');if(seen.has(key))continue;seen.add(key);ids.push(p.i);if(ids.length===42)break;}return ids});
 const sample=new T.Vector3(),inverse=new T.Matrix4(),tails=['tail2','tail3','tail4'].map(n=>model.getObjectByName(n)).filter(Boolean),rawTail=tails.map(b=>b.quaternion.clone());let greetFor=0;
 function restoreTail(){tails.forEach((b,i)=>b.quaternion.copy(rawTail[i]))}
 function lowerTail(){tails.forEach((b,i)=>{rawTail[i].copy(b.quaternion);b.rotateX(i===0?-.38:i===1?-.18:-.09);if(greetFor>0&&i===0)b.rotateY(Math.sin(greetFor*11)*.12)})}
 function groundFeet(active){model.position.y=baseY;parent.updateMatrixWorld(true);inverse.copy(parent.matrixWorld).invert();let low=Infinity;
  for(const i of pawIndices){skin.getVertexPosition(i,sample).applyMatrix4(skin.matrixWorld).applyMatrix4(inverse);low=Math.min(low,sample.y)}
  if(Number.isFinite(low)){const target=active==='run'&&low>.015?Math.min(low,.05):active==='sit'?.018:.003;model.position.y+=target-low;parent.updateMatrixWorld(true)}}
 let last=null,active='idle',stoppedFor=0;actions.idle.play();if(actions.sit){actions.sit.setLoop(T.LoopOnce,1);actions.sit.clampWhenFinished=true}mixer.update(0);lowerTail();groundFeet('idle');
 function animate(t,speed=0){const dt=last===null?0:Math.max(0,Math.min(.20,t-last));last=t;stoppedFor=speed>.13?0:stoppedFor+dt;const next=!stationary&&speed>2.1?'run':!stationary&&speed>.13?'walk':actions.sit&&stoppedFor>3?'sit':'idle';
  if(next!==active){const prev=actions[active],a=actions[next];a.reset().play();a.crossFadeFrom(prev,.20,false);active=next;}
  const action=actions[active];action.setEffectiveTimeScale(active==='walk'?T.MathUtils.clamp(speed/1.2,.7,1.6):active==='run'?T.MathUtils.clamp(speed/3.1,.75,1.4):1);restoreTail();greetFor=Math.max(0,greetFor-dt);mixer.update(dt);lowerTail();groundFeet(active);
 }
 function greet(){stoppedFor=0;greetFor=2;if(active==='sit'){const prev=actions[active];actions.idle.reset().play().crossFadeFrom(prev,.2,false);active='idle'}}
 function dispose(){mixer.stopAllAction();mixer.uncacheRoot(model);model.traverse(o=>{if(o.isMesh){o.geometry.dispose();for(const m of [].concat(o.material))m.dispose()}});parent.removeFromParent()}
 return {root:parent,model,skin,animate,greet,dispose,get clip(){return active},size:new T.Box3().setFromObject(parent,true).getSize(new T.Vector3())};
}
// Synchronous fallback exists for entry and failure, but normal launch never
// decodes the model until the companion is actually near or a home is opened.
export function attachRealGoldie(group,fallback,animateFallback,{stationary=false,load=getTemplate}={}){
 const character=group.userData.character;let pending=null,instance=null,disposed=false,failed=false;
 fallback.visible=false;character.status='not-requested';
 function ensure(){if(disposed||failed)return pending;if(!pending){character.status='loading';pending=Promise.resolve().then(load).then(gltf=>{
   if(disposed)return null;instance=buildRealGoldieInstance(gltf,{stationary});if(disposed){instance.dispose();return null}group.add(instance.root);fallback.visible=false;character.mesh=instance.skin;character.status='realistic';return instance;
 }).catch(e=>{if(!disposed){failed=true;character.status='fallback';fallback.visible=true;group.name='Goldie · fallback preview (licensed model unavailable)';console.warn('Goldie model unavailable:',e?.message||e)}return null});}return pending;}
 character.animate=(t,speed=0,phase=0)=>{if(disposed)return;ensure();if(instance)instance.animate(t,speed);else animateFallback(t,speed,phase)};
 character.load=ensure;character.greet=()=>{ensure();instance?.greet()};character.dispose=()=>{if(disposed)return;disposed=true;instance?.dispose();fallback.geometry.dispose();if(stationary)fallback.material.dispose();group.removeFromParent()};
 return group;
}
