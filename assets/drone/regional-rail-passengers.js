// Seats inside the existing real 10 m scenic car, cosmetic only. No physics,
// track, timetable, doorway or station-access changes. Rocketbox assets and
// cloning lifecycle are reused; only nearest visible car gets two people.
import * as T from 'three';
import {createHumanUpgrader} from './rocketbox-human.js';
const v=(x,y,z)=>new T.Vector3(x,y,z);
export function seatRealRailPassenger(model){
 const slot=model.parent,get=n=>model.getObjectByName('Bip01_'+n),hip=get('Pelvis');if(!slot||!hip)return null;
 const world=(x,y,z)=>slot.localToWorld(v(x,y,z)),quat=o=>o.getWorldQuaternion(new T.Quaternion()),pos=o=>o.getWorldPosition(new T.Vector3()),sq=quat(slot);
 const setQ=(b,q)=>{b.quaternion.copy(quat(b.parent).invert().multiply(q));b.updateWorldMatrix(true,true)};
 model.updateWorldMatrix(true,true);const contacts=[];
 for(const [side,s] of [['L',-1],['R',1]]){const b=k=>get(side+'_'+k),foot=b('Foot'),hand=b('Hand');if(![foot,hand,b('Thigh'),b('Calf'),b('UpperArm'),b('Forearm')].every(Boolean))return null;contacts.push({s,foot,hand,thigh:b('Thigh'),calf:b('Calf'),arm:b('UpperArm'),forearm:b('Forearm'),footQ:quat(foot),handQ:quat(hand)})}
 const aim=(bone,child,target)=>{const a=pos(child).sub(pos(bone)).normalize(),b=target.clone().sub(pos(bone)).normalize();setQ(bone,new T.Quaternion().setFromUnitVectors(a,b).multiply(quat(bone)))};
 function solve(a,b,c,target,bend){const start=pos(a),l1=pos(b).distanceTo(start),l2=pos(c).distanceTo(pos(b)),dir=target.clone().sub(start),n=dir.length();dir.normalize();const d=Math.min(l1+l2-.0001,Math.max(Math.abs(l1-l2)+.0001,n)),along=(l1*l1-l2*l2+d*d)/(2*d),h=Math.sqrt(Math.max(0,l1*l1-along*along));bend.addScaledVector(dir,-bend.dot(dir)).normalize();aim(a,b,start.clone().addScaledVector(dir,along).addScaledVector(bend,h));aim(b,c,target);return pos(c).distanceTo(target)}
 model.position.add(world(0,1.49,0).sub(pos(hip)).applyQuaternion(sq.clone().invert()));model.updateWorldMatrix(true,true);
 return {errors:contacts.map(({s,foot,hand,thigh,calf,arm,forearm,footQ,handQ})=>{const footError=solve(thigh,calf,foot,world(s*.115,1.082,-.41),v(s*.03,0,-1).applyQuaternion(sq));setQ(foot,footQ);const handError=solve(arm,forearm,hand,world(s*.15,1.59,-.24),v(s*.8,-.1,.35).applyQuaternion(sq));setQ(hand,new T.Quaternion().setFromAxisAngle(v(1,0,0).applyQuaternion(sq),.7).multiply(handQ));return{footError,handError}})}
}
const SEATS=Object.freeze([{x:2.15,z:-.67,variant:'photographer'},{x:3.55,z:.67,variant:'curator'}]);
export function createRailPassengers(carriages,{upgraderFactory=createHumanUpgrader}={}){
 const upgrader=upgraderFactory({lite:true,limit:2}),records=[],tmp=new T.Vector3();let disposed=false;
 for(const car of carriages){const slots=SEATS.map(({x,z,variant})=>{const group=new T.Group(),empty=new T.Group();group.name='Licensed regional passenger seat';group.position.set(x,0,z);group.rotation.y=z<0?Math.PI:0;group.add(empty);group.userData.character={variant,mesh:empty,animate:()=>{},seatPose:seatRealRailPassenger};car.add(group);return group});records.push({car,slots})}
 function visible(o){for(let p=o;p;p=p.parent)if(!p.visible)return false;return true}
 return{update(state){if(disposed)return;if(!state||![state.x,state.y,state.z].every(Number.isFinite)){upgrader.setActive([]);return}let best=null,d=55*55;for(const r of records){if(!visible(r.car))continue;const p=r.car.getWorldPosition(tmp),q=(p.x-state.x)**2+(p.y-state.y)**2+(p.z-state.z)**2;if(q<d){d=q;best=r}}upgrader.setActive(best?.slots||[])},get activeCount(){return upgrader.activeCount},dispose(){if(disposed)return;disposed=true;upgrader.dispose();for(const r of records)for(const slot of r.slots)slot.removeFromParent()}}
}
