// Pose the already licensed player skin onto the existing motorcycle geometry.
// Analytic contact IK runs only once on mounting, not on the driving frame.
import * as T from 'three';
import {PERSONAL_BIKE_DIMENSIONS} from './ronin-inspired-bike.js';
const v=(x,y,z)=>new T.Vector3(x,y,z);
export function seatRealPlayer(model,bike,{seat=[0,PERSONAL_BIKE_DIMENSIONS.seatHeight+.085,.34],peg=[.214,.397,.16],grip=[.345,1.04,-.392],lean=.54}={}){
 const get=n=>model.getObjectByName('Bip01_'+n),pelvis=get('Pelvis');if(!pelvis)return null;
 model.updateWorldMatrix(true,true);bike.updateWorldMatrix(true,true);
 const world=(x,y,z)=>bike.localToWorld(v(x,y,z));
 const bikeQ=bike.getWorldQuaternion(new T.Quaternion()),quat=o=>o.getWorldQuaternion(new T.Quaternion());
 const setQ=(b,q)=>{b.quaternion.copy(quat(b.parent).invert().multiply(q));b.updateWorldMatrix(true,true)};
 const pos=b=>b.getWorldPosition(new T.Vector3());
 // Rest sole/palm axes from the same real skin; preserved independently of
 // thigh/calf twists so boots do not point into the ground or the motor.
 const contacts=[['L',-1],['R',1]].map(([side,s])=>{
  const b=k=>get(side+'_'+k),foot=b('Foot'),hand=b('Hand'),middle=b('Finger2')||b('Finger1');
  return {s,side,thigh:b('Thigh'),calf:b('Calf'),foot,hand,arm:b('UpperArm'),forearm:b('Forearm'),toe:b('Toe0'),middle,footQ:quat(foot),handQ:quat(hand),palm:middle?pos(middle).sub(pos(hand)):v(0,-.04,-.04)};
 });
 function aim(bone,child,target){
  const a=pos(child).sub(pos(bone)).normalize(),b=target.clone().sub(pos(bone)).normalize();if(a.lengthSq()<.5||b.lengthSq()<.5)return;
  const turn=new T.Quaternion().setFromUnitVectors(a,b);setQ(bone,turn.multiply(quat(bone)))
 }
 function solve(a,b,c,target,bend){
  const start=pos(a),l1=pos(b).distanceTo(start),l2=pos(c).distanceTo(pos(b)),delta=target.clone().sub(start),n=delta.length(),dir=delta.normalize();
  const d=Math.min(l1+l2-.0001,Math.max(Math.abs(l1-l2)+.0001,n)),along=(l1*l1-l2*l2+d*d)/(2*d),h=Math.sqrt(Math.max(0,l1*l1-along*along));
  bend.addScaledVector(dir,-bend.dot(dir)).normalize();const joint=start.clone().addScaledVector(dir,along).addScaledVector(bend,h),tip=start.clone().addScaledVector(dir,d);
  aim(a,b,joint);aim(b,c,tip);return pos(c).distanceTo(target)
 }
 // Lean the torso a little into the existing real handlebar. Bike and rider
 // share a parent, so banking/road pitch moves the finished pose together.
 const pelvisTarget=world(...seat);
 const shift=pelvisTarget.clone().sub(pos(pelvis));const parentInverse=quat(model.parent).invert();model.position.add(shift.applyQuaternion(parentInverse));model.updateWorldMatrix(true,true);
 const leanAxis=v(1,0,0).applyQuaternion(bikeQ),spine=get('Spine');if(spine)setQ(spine,new T.Quaternion().setFromAxisAngle(leanAxis,-lean).multiply(quat(spine)));
 const head=get('Head');if(head)setQ(head,new T.Quaternion().setFromAxisAngle(leanAxis,lean).multiply(quat(head)));
 const errors=[];
 for(const c of contacts){
  const {s,thigh,calf,foot,hand,arm,forearm,palm}=c;
  if(![thigh,calf,foot,hand,arm,forearm].every(Boolean))return null;
  const pegTarget=world(s*peg[0],peg[1],peg[2]),ankle=world(s*peg[0],peg[1]+.102,peg[2]+.055);
  const footError=solve(thigh,calf,foot,ankle,v(s*.72,.06,-.90).applyQuaternion(bikeQ));setQ(foot,c.footQ);
  const palmDirection=v(-s*.25,-.26,-1).normalize().applyQuaternion(bikeQ),palmLength=palm.length()||.06,gripTarget=world(s*grip[0],grip[1],grip[2]);
  // Actual bar center stays fixed. A middle knuckle rests just above the
  // rubber instead of occupying its center. Palm contact remains within the
  // existing conservative 35 mm tolerance.
  const palmTarget=gripTarget.clone().add(v(0,.014,.004).applyQuaternion(bikeQ)),wrist=palmTarget.clone().addScaledVector(palmDirection,-palmLength);
  const handError=solve(arm,forearm,hand,wrist,v(s*.6,-.60,.42).applyQuaternion(bikeQ));
  const rotatePalm=new T.Quaternion().setFromUnitVectors(palm.clone().normalize(),palmDirection);setQ(hand,rotatePalm.multiply(c.handQ));
  const index=get(c.side+'_Finger1'),little=get(c.side+'_Finger4'),fingerCurl=[];
  // Roll the knuckle line along the grip axis (pinky outermost) while
  // retaining the middle-finger palm center. This is real wrist pronation.
  if(index&&little){
   const cross=pos(little).sub(pos(index));cross.addScaledVector(palmDirection,-cross.dot(palmDirection)).normalize();
   const desired=v(s,0,0).applyQuaternion(bikeQ);desired.addScaledVector(palmDirection,-desired.dot(palmDirection)).normalize();
   if(cross.lengthSq()>.5&&desired.lengthSq()>.5){
    const angle=Math.atan2(palmDirection.dot(cross.clone().cross(desired)),cross.dot(desired));
    setQ(hand,new T.Quaternion().setFromAxisAngle(palmDirection,angle).multiply(quat(hand)));
   }
   // Existing three phalanx chains follow the bar cross-section. Fingers
   // bend towards the front then curl beneath; the thumb opposes them.
   const xAxis=v(1,0,0).applyQuaternion(bikeQ),radius=.024;
   const arc=(bone,child)=>{
    const local=bike.worldToLocal(pos(bone)),len=pos(child).distanceTo(pos(bone)),theta=Math.atan2(local.z-grip[2],local.y-grip[1]),step=Math.min(1.70,2*Math.asin(Math.min(.96,len/(2*radius))));
    const a=theta-step;aim(bone,child,world(local.x,grip[1]+radius*Math.cos(a),grip[2]+radius*Math.sin(a)));
   };
   for(let i=1;i<=4;i++){
    const a=get(c.side+'_Finger'+i),b=get(c.side+'_Finger'+i+'1'),d=get(c.side+'_Finger'+i+'2');if(!(a&&b&&d))continue;
    const open=pos(a).distanceTo(pos(d));arc(a,b);arc(b,d);
    // Terminal phalanx has no child endpoint; curl its own orientation as
    // well, so its actual tip skin points back towards the palm.
    setQ(d,new T.Quaternion().setFromAxisAngle(xAxis,-.40).multiply(quat(d)));fingerCurl.push({digit:i,open,closed:pos(a).distanceTo(pos(d))});
   }
   const a=get(c.side+'_Finger0'),b=get(c.side+'_Finger01'),d=get(c.side+'_Finger02');
   if(a&&b&&d){
    aim(a,b,world(s*(grip[0]-.022),grip[1]-.012,grip[2]+.025));
    aim(b,d,world(s*(grip[0]-.019),grip[1]-.020,grip[2]-.002));
    setQ(d,new T.Quaternion().setFromAxisAngle(xAxis,-.18).multiply(quat(d)));
   }
  }
  errors.push({handError,footError,fingerCurl,gripError:c.middle?pos(c.middle).distanceTo(gripTarget):handError,pegError:pos(foot).add(v(0,-.102,-.055).applyQuaternion(bikeQ)).distanceTo(pegTarget)});
 }
 return {errors,pelvisError:pos(pelvis).distanceTo(pelvisTarget)};
}
