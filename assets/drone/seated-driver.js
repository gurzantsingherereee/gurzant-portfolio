// Fit the original approved player to an actual seated road/water cockpit.
// Contacts are evaluated once at mount; both pilot and ride inherit the same
// rigid transform while moving. Never place the walking mesh on the roof.
import * as T from 'three';
const v=(x,y,z)=>new T.Vector3(x,y,z);
const q=()=>new T.Quaternion();
export const CAR_DRIVER={seat:[.31,.205,-.06],foot:[[.18,.112,-.89],[.43,.112,-.86]],wheel:[.31,.65,-.505],radius:.135,recline:.45};
export const BOAT_DRIVER={seat:[.36,.565,.16],foot:[[.225,.143,-.055],[.495,.143,-.045]],wheel:[.34,.624,-.166],radius:.121,recline:-.11};
// Positive recline means tilt backwards relative to the cabin's local -Z bow.
export function fitVehicleDriver(model,vehicle,cfg){
 const get=n=>model.getObjectByName('Bip01_'+n),pelvis=get('Pelvis'),spine=get('Spine'),head=get('Head');if(!pelvis||!spine||!head)return null;
 model.updateWorldMatrix(true,true);vehicle.updateWorldMatrix(true,true);
 const world=a=>vehicle.localToWorld(v(...a)),vehicleQ=vehicle.getWorldQuaternion(q()),quat=o=>o.getWorldQuaternion(q()),pos=o=>o.getWorldPosition(v(0,0,0));
 const orient=(bone,rotation)=>{bone.quaternion.copy(quat(bone.parent).invert().multiply(rotation));bone.updateWorldMatrix(true,true);};
 const turn=(bone,child,to)=>{const from=pos(child).sub(pos(bone)).normalize(),dir=to.clone().sub(pos(bone)).normalize();if(from.lengthSq()<.5||dir.lengthSq()<.5)return;orient(bone,q().setFromUnitVectors(from,dir).multiply(quat(bone)));};
 function solve(a,b,c,target,bend){
  const start=pos(a),middle=pos(b),end=pos(c),l1=middle.distanceTo(start),l2=end.distanceTo(middle),delta=target.clone().sub(start),n=delta.length(),dir=delta.normalize();
  if(n<.0001)return Infinity;
  const d=Math.min(l1+l2-.0001,Math.max(Math.abs(l1-l2)+.0001,n)),along=(l1*l1-l2*l2+d*d)/(2*d),h=Math.sqrt(Math.max(0,l1*l1-along*along));
  bend.addScaledVector(dir,-bend.dot(dir)).normalize();turn(a,b,start.clone().addScaledVector(dir,along).addScaledVector(bend,h));turn(b,c,start.clone().addScaledVector(dir,d));return pos(c).distanceTo(target);
 }
 const limbs=['L','R'].map((s,i)=>{const bone=n=>get(s+'_'+n),hand=bone('Hand'),foot=bone('Foot'),middle=bone('Finger2');return{s,i,hand,foot,middle,thigh:bone('Thigh'),calf:bone('Calf'),arm:bone('UpperArm'),forearm:bone('Forearm'),footQ:foot&&quat(foot),handQ:hand&&quat(hand),palm:middle&&hand?pos(middle).sub(pos(hand)):v(0,-.04,-.04)}});if(limbs.some(c=>![c.hand,c.foot,c.thigh,c.calf,c.arm,c.forearm].every(Boolean)))return null;
 const target=world(cfg.seat);
 model.position.add(target.clone().sub(pos(pelvis)).applyQuaternion(quat(model.parent).invert()));model.updateWorldMatrix(true,true);
 const axis=v(1,0,0).applyQuaternion(vehicleQ);
 orient(spine,q().setFromAxisAngle(axis,cfg.recline).multiply(quat(spine)));orient(head,q().setFromAxisAngle(axis,-cfg.recline*.60).multiply(quat(head)));
 const errors=[];
 for(const c of limbs){
  const sign=c.i===0?-1:1;
  const footTarget=world(cfg.foot[c.i]),ankle=footTarget.clone().add(v(0,.102,.055).applyQuaternion(vehicleQ));
  const footError=solve(c.thigh,c.calf,c.foot,ankle,v(sign*.12,1,-.22).applyQuaternion(vehicleQ));orient(c.foot,c.footQ);
  const gripLocal=[cfg.wheel[0]+sign*cfg.radius,cfg.wheel[1]+.012,cfg.wheel[2]],grip=world(gripLocal);
  const palmDir=v(-sign*.12,-.20,-1).normalize().applyQuaternion(vehicleQ);
  const palmTarget=grip.clone().add(v(0,.004,.013).applyQuaternion(vehicleQ)),wrist=palmTarget.clone().addScaledVector(palmDir,-c.palm.length());
  const handError=solve(c.arm,c.forearm,c.hand,wrist,v(sign*.46,-.9,.22).applyQuaternion(vehicleQ));
  orient(c.hand,q().setFromUnitVectors(c.palm.clone().normalize(),palmDir).multiply(c.handQ));
  // Roll the palm to the vertical steering-wheel tangent; then flex the
  // actual fingers towards the rim rather than leaving a splayed T-pose.
  const b=n=>get(c.s+'_'+n),index=b('Finger1'),little=b('Finger4');
  if(index&&little){const cross=pos(little).sub(pos(index));cross.addScaledVector(palmDir,-cross.dot(palmDir)).normalize();const want=v(0,-1,0).applyQuaternion(vehicleQ);want.addScaledVector(palmDir,-want.dot(palmDir)).normalize();if(cross.lengthSq()>.5&&want.lengthSq()>.5){const a=Math.atan2(palmDir.dot(cross.clone().cross(want)),cross.dot(want));orient(c.hand,q().setFromAxisAngle(palmDir,a).multiply(quat(c.hand)));}
   const curlAxis=v(0,1,0).applyQuaternion(vehicleQ);
   const arc=(bone,child)=>{const local=vehicle.worldToLocal(pos(bone)),r=.024,len=pos(child).distanceTo(pos(bone)),theta=Math.atan2(local.z-gripLocal[2],local.x-gripLocal[0]);const delta=sign*Math.min(1.45,2*Math.asin(Math.min(.94,len/(2*r))));turn(bone,child,world([gripLocal[0]+r*Math.cos(theta+delta),local.y,gripLocal[2]+r*Math.sin(theta+delta)]));};
   for(let i=1;i<=4;i++){const a=b('Finger'+i),middle=b('Finger'+i+'1'),end=b('Finger'+i+'2');if(!a||!middle||!end)continue;arc(a,middle);arc(middle,end);orient(end,q().setFromAxisAngle(curlAxis,-sign*.28).multiply(quat(end)));}
   const thumb=b('Finger0'),thumbMid=b('Finger01');if(thumb&&thumbMid)turn(thumb,thumbMid,world([gripLocal[0]-sign*.012,gripLocal[1]+.024,gripLocal[2]-.006]));
  }
  errors.push({footError,handError,gripError:c.middle?pos(c.middle).distanceTo(grip):handError,pegError:pos(c.foot).add(v(0,-.102,-.055).applyQuaternion(vehicleQ)).distanceTo(footTarget)});
 }
 return{errors,pelvisError:pos(pelvis).distanceTo(target)};
}
