// Original non-musical timing exercise and skeletal choreography. No copied
// recording, song, choreography or external asset. Original Rocketbox avatar
// rigs & idle pose anchor remain under their existing MIT attribution.
import * as T from 'three';
import {createHumanUpgrader} from './rocketbox-human.js';
export const DANCE_BEAT_MS=480,DANCE_STEPS=31,DANCE_COUNT_IN=3,DANCE_MAX=DANCE_STEPS*100;
const PERFECT=120,GOOD=200;
const pattern=Object.freeze(['left','right','left','left','right','left','right','right']);
export const danceDirection=i=>pattern[((i%pattern.length)+pattern.length)%pattern.length];
export const FOLK_DANCE_PATTERN=Object.freeze(['left','left','right','right','left','right','right','left']);
export const HARVEST_DANCE_PATTERN=Object.freeze(['left','right','right','left','left','right','left','right']);
export function createDanceRound(start,{steps=pattern}={}){
 const directionAt=i=>steps[i%steps.length];
 if(!Number.isFinite(start))throw TypeError('dance clock required');const first=start+DANCE_COUNT_IN*DANCE_BEAT_MS,end=first+(DANCE_STEPS-1)*DANCE_BEAT_MS+GOOD+1,judged=new Map();let points=0,combo=0,bestCombo=0,last='Get ready',now=start,done=false;
 const at=i=>first+i*DANCE_BEAT_MS;
 function miss(i){judged.set(i,{points:0,result:'Miss'});combo=0;last='Miss';}
 function advance(t){if(!Number.isFinite(t)||done)return;now=Math.max(now,t);for(let i=0;i<DANCE_STEPS;i++)if(!judged.has(i)&&now>at(i)+GOOD)miss(i);if(now>=end)done=true;}
 function snapshot(t=now){advance(t);let i=Math.min(DANCE_STEPS-1,Math.max(0,Math.round((now-first)/DANCE_BEAT_MS)));if(judged.has(i)&&i<DANCE_STEPS-1)i++;const delta=now-at(i),count=Math.max(0,Math.ceil((first-now)/DANCE_BEAT_MS)),counting=now<first-GOOD;const cueIndex=Math.floor((now-start)/DANCE_BEAT_MS);return{done,points,combo,bestCombo,judged:judged.size,total:DANCE_STEPS,step:i+1,direction:directionAt(i),result:last,countdown:counting?Math.max(1,count):0,now:!done&&!counting&&!judged.has(i)&&Math.abs(delta)<=PERFECT,window:!done&&!counting&&!judged.has(i)&&Math.abs(delta)<=GOOD,phase:((now-first)/DANCE_BEAT_MS),cueIndex:cueIndex>=0&&cueIndex<DANCE_COUNT_IN+DANCE_STEPS?cueIndex:null,cueFresh:now-start-cueIndex*DANCE_BEAT_MS<GOOD,progress:Math.max(0,Math.min(1,(now-start)/(end-start)))};}
 function tap(direction,t=now){advance(t);if(done||!['left','right'].includes(direction))return{ok:false,reason:'inactive',...snapshot()};const i=Math.round((now-first)/DANCE_BEAT_MS);if(i<0||i>=DANCE_STEPS||Math.abs(now-at(i))>GOOD)return{ok:false,reason:'off-beat',...snapshot()};if(judged.has(i))return{ok:false,reason:'already-scored',...snapshot()};const right=direction===directionAt(i),award=right?(Math.abs(now-at(i))<=PERFECT?100:50):0;last=right?(award===100?'Perfect':'Good'):'Wrong step';points+=award;combo=right?combo+1:0;bestCombo=Math.max(bestCombo,combo);judged.set(i,{points:award,result:last});return{ok:true,award,...snapshot()};}
 return {snapshot,tap,get done(){return done}};
}
const BONES=['Pelvis','Spine','Spine1','Spine2','Head','L Clavicle','R Clavicle','L UpperArm','R UpperArm','L Forearm','R Forearm','L Thigh','R Thigh','L Calf','R Calf','L Foot','R Foot','L Toe0','R Toe0'];
const footNames=['L Foot','R Foot','L Toe0','R Toe0'];
function findBone(model,name){return model.getObjectByName('Bip01_'+name.replaceAll(' ','_'))||model.getObjectByName('Bip01 '+name);}
// Base idle pose is the existing fitted licensed animation. Authored joint
// rotations are evaluated in the avatar's body axes rather than arbitrary
// imported joint axes. The supporting foot/toe plane remains grounded.
export function createOriginalDancePose(model){
 const bones=new Map();for(const name of BONES){const bone=findBone(model,name);if(bone)bones.set(name,{bone,q:bone.quaternion.clone(),p:bone.position.clone()});}
 if(!bones.has('L Thigh')||!bones.has('R Thigh')||!bones.has('L UpperArm')||!bones.has('R UpperArm'))return null;
 const position=model.position.clone(),world=new T.Quaternion(),parent=new T.Quaternion(),axis=new T.Vector3(),v=new T.Vector3(),delta=new T.Quaternion();
 function feet(){let min=Infinity;for(const n of footNames){const bone=bones.get(n)?.bone;if(bone)min=Math.min(min,bone.getWorldPosition(v).y);}return min;}
 model.updateWorldMatrix(true,true);const floor=feet();
 function rotate(name,xyz,angle){const b=bones.get(name)?.bone;if(!b||!angle)return;model.getWorldQuaternion(world);b.parent?.getWorldQuaternion(parent);axis.set(...xyz).applyQuaternion(world).applyQuaternion(parent.invert()).normalize();delta.setFromAxisAngle(axis,angle);b.quaternion.premultiply(delta);b.updateWorldMatrix(true,false);}
 function reset(){model.position.copy(position);for(const b of bones.values()){b.bone.quaternion.copy(b.q);b.bone.position.copy(b.p);}model.updateWorldMatrix(true,true);}
 function apply(phase=0,direction='left',strength=.65,reduced=false){reset();if(reduced)return;const s=direction==='right'?1:-1,t=phase*2*Math.PI,weight=Math.max(0,Math.min(1,strength)),sway=Math.sin(t)*weight,lift=(1-Math.cos(t))*.5*weight;
  model.position.x+=s*sway*.055;rotate('Pelvis',[0,0,1],s*sway*.07);rotate('Pelvis',[0,1,0],s*sway*.12);rotate('Spine',[0,0,1],-s*sway*.085);rotate('Spine1',[0,1,0],-s*sway*.12);rotate('Spine2',[1,0,0],lift*.055);rotate('Head',[0,1,0],s*sway*.13);
  // Small side-step with opposing bent-arm swing, supporting-foot grounding.
  rotate('L Thigh',[0,0,1],-.07*weight-s*sway*.085);rotate('R Thigh',[0,0,1],.07*weight-s*sway*.085);rotate('L Thigh',[1,0,0],(s<0?-.11*lift:.055*sway));rotate('R Thigh',[1,0,0],(s>0?-.11*lift:.055*sway));rotate('L Calf',[1,0,0],(s<0?.22*lift:.07*lift));rotate('R Calf',[1,0,0],(s>0?.22*lift:.07*lift));rotate('L Foot',[1,0,0],(s<0?-.10*lift:-.035*lift));rotate('R Foot',[1,0,0],(s>0?-.10*lift:-.035*lift));
  rotate('L Clavicle',[0,0,1],-.06*sway);rotate('R Clavicle',[0,0,1],-.06*sway);rotate('L UpperArm',[0,0,1],-.26*weight-.10*sway);rotate('R UpperArm',[0,0,1],.26*weight-.10*sway);rotate('L UpperArm',[1,0,0],-.22*sway);rotate('R UpperArm',[1,0,0],.22*sway);rotate('L Forearm',[1,0,0],-.34*weight-.11*sway);rotate('R Forearm',[1,0,0],-.34*weight+.11*sway);
  model.updateWorldMatrix(true,true);const diff=floor-feet();if(Number.isFinite(diff))model.position.y+=Math.max(-.10,Math.min(.10,diff));model.updateWorldMatrix(true,true);
 }
 return {apply,reset,bones:bones.size,footError:()=>Math.abs(feet()-floor)};
}
export function createLicensedDanceCast(people,dancers,{upgraderFactory=createHumanUpgrader}={}){
 const upgrader=upgraderFactory({lite:true,limit:3});const poses=new Map();let last=-Infinity;
 // Optional assets load only inside disco. No parked block figures if the
 // licensed rig cannot load: the step session stays playable without dancers.
 for(const o of people){o.userData.character.mesh.visible=false;}
 if(people.length)upgrader.setActive(people);
 return{update(t,round,reduced=false){if(t<last+.075&&t>last-.1)return;last=t;for(const [i,o] of people.entries()){const ch=o.userData.character;if(!ch.realMesh)continue;if(!dancers.includes(o)){ch.animate(t,0,.13);continue;}let pose=poses.get(o);if(!pose){ch.animate(t,0,.23);pose=createOriginalDancePose(ch.realMesh);if(pose)poses.set(o,pose);}if(pose){const phase=round?round.phase+i*.13:t/1.12+i*.42,direction=round?.direction||(Math.floor(t/1.12+i)%2?'right':'left');pose.apply(phase,direction,(round&&!round.done)? .78 : .45,reduced);}}},stats(){return{licensed:people.filter(o=>o.userData.character.realMesh).length,licensedDancers:dancers.filter(o=>o.userData.character.realMesh).length,activeRig:upgrader.activeCount,poses:poses.size,footError:Math.max(0,...[...poses.values()].map(p=>p.footError()))}},dispose(){poses.clear();upgrader.dispose()}};
}
// Only a visitor physically standing on the existing dance floor can start.
export function danceFloorContext(camera){const p=camera?.position;if(!p||Math.abs(p.x)>3.25||p.z< -5.62||p.z>.82)return null;return{id:'disco-step-session',kind:'dance',label:'Start step session',distance:Math.hypot(p.x,p.z+2.3)};}
