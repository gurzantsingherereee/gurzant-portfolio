// Original in-place jogging gait for the licensed Rocketbox human body.
// The supplied motion archive contains idle/walk/talk/sit only; this is
// authored joint animation, not a downloaded run asset. IK preserves the
// existing proportions; shoes are sampled once per wardrobe, never per frame.
import * as T from 'three';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const axis=V(1),tau=2*Math.PI;
const smooth=t=>t*t*(3-2*t);
export const RUN_SPEED=2.15;
export const RUN_NOMINAL_SPEED=3.4;
const STANCE=.415;
export function runFlightHeight(phase){const u=(phase*2)%1;return u>=2*STANCE?.052*Math.sin(Math.PI*(u-2*STANCE)/(1-2*STANCE)):0}
export function buildPlayerRunGait(model){
 const parent=model.parent;model.removeFromParent();model.updateMatrixWorld(true);
 const get=n=>model.getObjectByName('Bip01_'+n),pos=b=>b.getWorldPosition(V()),rot=b=>b.getWorldQuaternion(new T.Quaternion()),bones=[];
 model.traverse(b=>{if(b.isBone)bones.push(b)});
 const rest=bones.map(b=>[b.position.clone(),b.quaternion.clone()]),pelvis=get('Pelvis'),spine=get('Spine'),head=get('Head'),shoulder=get('Spine2');
 const floor=new T.Box3().setFromObject(model,true).min.y;
 // Only the real neutral shoe/low-ankle vertices are needed for transition
 // grounding; avoid scanning the entire character mesh during a blend.
 const shoeVertices=[];model.traverse(o=>{if(!o.isSkinnedMesh)return;const ids=[],v=V();for(let i=0;i<o.geometry.attributes.position.count;i++){o.getVertexPosition(i,v).applyMatrix4(o.matrixWorld);if(v.y<floor+.20)ids.push(i)}if(ids.length)shoeVertices.push({mesh:o,ids})});
 function lowestShoe(){model.updateMatrixWorld(true);let min=Infinity;const v=V();for(const {mesh,ids} of shoeVertices)for(const i of ids){mesh.getVertexPosition(i,v).applyMatrix4(mesh.matrixWorld);min=Math.min(min,v.y)}return min}
 const limbs=['L','R'].map((s,i)=>{const f=n=>get(s+'_'+n);return {i,side:i?1:-1,thigh:f('Thigh'),calf:f('Calf'),foot:f('Foot'),footQ:rot(f('Foot')),arm:f('UpperArm'),forearm:f('Forearm'),hand:f('Hand'),handQ:rot(f('Hand'))}});
 function restore(){for(let i=0;i<bones.length;i++){bones[i].position.copy(rest[i][0]);bones[i].quaternion.copy(rest[i][1])}model.updateMatrixWorld(true)}
 function orient(b,q){b.quaternion.copy(rot(b.parent).invert().multiply(q));b.updateWorldMatrix(true,true)}
 function aim(b,c,target){orient(b,new T.Quaternion().setFromUnitVectors(pos(c).sub(pos(b)).normalize(),target.clone().sub(pos(b)).normalize()).multiply(rot(b)))}
 function solve(a,b,c,target,bend){
  const start=pos(a),l=pos(a).distanceTo(pos(b)),m=pos(b).distanceTo(pos(c)),dir=target.clone().sub(start),d=T.MathUtils.clamp(dir.length(),Math.abs(l-m)+.001,l+m-.001);dir.normalize();
  const x=(l*l-m*m+d*d)/(2*d),h=Math.sqrt(Math.max(0,l*l-x*x));bend.addScaledVector(dir,-dir.dot(bend)).normalize();
  aim(a,b,start.clone().addScaledVector(dir,x).addScaledVector(bend,h));aim(b,c,start.clone().addScaledVector(dir,d));
 }
 const count=40,duration=.60,times=[],translations=[],quaternions=bones.map(()=>[]),soles=[];
 const stance=STANCE,reach=.42;
 for(let j=0;j<=count;j++){
  const t=j/count,p=t%1,cycle=p*tau;
  restore();
  // Compress on contact; rising airborne arc occurs between alternating feet.
  const hipY=-.112-.018*Math.cos(2*cycle),hip=pos(pelvis).add(V(.014*Math.sin(cycle),hipY,0));pelvis.position.copy(pelvis.parent.worldToLocal(hip));pelvis.updateWorldMatrix(true,true);
  orient(spine,new T.Quaternion().setFromAxisAngle(axis,-.19).multiply(rot(spine)));
  orient(shoulder,new T.Quaternion().setFromAxisAngle(V(0,1,0),.10*Math.sin(cycle)).multiply(rot(shoulder)));
  orient(head,new T.Quaternion().setFromAxisAngle(axis,.12).multiply(rot(head)));
  for(const c of limbs){
   const phase=(p+c.i*.5)%1,contact=phase<stance,u=contact?phase/stance:(phase-stance)/(1-stance);
   // Contact path travels rearward at constant speed; swing folds the knee,
   // then extends ahead. Corrected soles remain on ground through stance.
   const z=contact?-reach+2*reach*u:reach-2*reach*smooth(u);
   const lift=contact?0:.34*Math.pow(Math.sin(Math.PI*u),1.35);
   const x=c.side*(.11+.018*Math.sin(Math.PI*u));
   solve(c.thigh,c.calf,c.foot,V(x,.080+floor+.025+lift,z),V(c.side*.045,0,-1));
   const pitch=contact?-.08+.52*Math.pow(u,2):.43*Math.cos(Math.PI*u);
   orient(c.foot,new T.Quaternion().setFromAxisAngle(axis,pitch).multiply(c.footQ.clone()));
   const upper=pos(c.arm),armSwing=Math.cos(tau*phase);
   // Bend the elbows substantially and counter-swing opposite the stance leg.
   const wrist=upper.clone().add(V(c.side*.09,-.28,.02+.24*armSwing));
   solve(c.arm,c.forearm,c.hand,wrist,V(c.side*.22,-.6,1));
   orient(c.hand,new T.Quaternion().setFromAxisAngle(axis,-.75).multiply(c.handQ.clone()));
  }
  model.updateMatrixWorld(true);
  const airborne=runFlightHeight(p);
  const min=new T.Box3().setFromObject(model,true).min.y;
  soles.push(Math.round((floor+airborne-min)*1000));
  times.push(t*duration);translations.push(...pelvis.position.toArray());
  for(let k=0;k<bones.length;k++)quaternions[k].push(...bones[k].quaternion.toArray());
 }
 restore();if(parent)parent.add(model);
 const tracks=[new T.VectorKeyframeTrack(pelvis.name+'.position',times,translations),...bones.map((b,i)=>new T.QuaternionKeyframeTrack(b.name+'.quaternion',times,quaternions[i]))];
 return {clip:new T.AnimationClip('run',duration,tracks),soles,floor,lowestShoe};
}
