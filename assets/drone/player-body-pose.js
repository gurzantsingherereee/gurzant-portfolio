// Original procedural poses for the owner-approved licensed, skinned avatar.
// IK preserves anatomical bone lengths and the original shoe orientation.
// Build authored local snapshots once per wardrobe, then only blend bones.
import * as T from 'three';
const v=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
const smooth=t=>{t=T.MathUtils.clamp(t,0,1);return t*t*(3-2*t)};
export function buildBodyPoses(model){
 const parent=model.parent;model.removeFromParent();model.updateMatrixWorld(true);
 const get=n=>model.getObjectByName('Bip01_'+n),pos=b=>b.getWorldPosition(v()),q=b=>b.getWorldQuaternion(new T.Quaternion());
 const bones=[];model.traverse(b=>{if(b.isBone)bones.push(b)});
 function capture(){return {position:model.position.clone(),bones:bones.map(b=>[b.position.clone(),b.quaternion.clone()])}}
 function blend(a,b,t){model.position.lerpVectors(a.position,b.position,t);for(let i=0;i<bones.length;i++){bones[i].position.lerpVectors(a.bones[i][0],b.bones[i][0],t);bones[i].quaternion.slerpQuaternions(a.bones[i][1],b.bones[i][1],t)}model.updateMatrixWorld(true)}
 function setQ(b,rot){b.quaternion.copy(q(b.parent).invert().multiply(rot));b.updateWorldMatrix(true,true)}
 function aim(b,c,target){const from=pos(c).sub(pos(b)).normalize(),to=target.clone().sub(pos(b)).normalize();setQ(b,new T.Quaternion().setFromUnitVectors(from,to).multiply(q(b)))}
 function solve(a,b,c,target,bend){
  const start=pos(a),l=pos(b).distanceTo(start),m=pos(c).distanceTo(pos(b)),dir=target.clone().sub(start),dist=T.MathUtils.clamp(dir.length(),Math.abs(l-m)+.001,l+m-.001);dir.normalize();
  const x=(l*l-m*m+dist*dist)/(2*dist),h=Math.sqrt(Math.max(0,l*l-x*x));bend.addScaledVector(dir,-dir.dot(bend)).normalize();
  aim(a,b,start.clone().addScaledVector(dir,x).addScaledVector(bend,h));aim(b,c,start.clone().addScaledVector(dir,dist));
 }
 const idle=capture(),baseY=new T.Box3().setFromObject(model,true).min.y,pelvis=get('Pelvis');
 const limbs=[['L',-1],['R',1]].map(([name,s])=>{const find=n=>get(name+'_'+n),foot=find('Foot'),hand=find('Hand');return {s,thigh:find('Thigh'),calf:find('Calf'),foot,ankle:pos(foot),footQ:q(foot),arm:find('UpperArm'),forearm:find('Forearm'),hand,handQ:q(hand)}});
 function pose(kind){
  blend(idle,idle,0);const sit=kind==='sit',air=kind==='air',lower=sit?.86:air?.13:.30,back=sit?.05:air?.015:.12;
  model.position.add(v(0,-lower,back));model.updateMatrixWorld(true);
  const lean=sit?-.12:air?-.13:-.30,spine=get('Spine'),head=get('Head');
  setQ(spine,new T.Quaternion().setFromAxisAngle(v(1,0,0),lean).multiply(q(spine)));
  setQ(head,new T.Quaternion().setFromAxisAngle(v(1,0,0),-lean*.7).multiply(q(head)));
  for(const c of limbs){
   const {s,thigh,calf,foot,arm,forearm,hand}=c;
   const target=sit?v(s*.19,c.ankle.y,-.47):air?v(s*.15,c.ankle.y+.18,.13):v(s*.15,c.ankle.y,-.07);
   solve(thigh,calf,foot,target,sit?v(s*.23,1,-.3):v(s*.08,0,-1));setQ(foot,c.footQ);
   const knee=pos(calf),wrist=sit?v(knee.x+s*.025,knee.y+.105,knee.z+.035):air?v(s*.27,.99,-.28):v(s*.25,.65,-.26);
   solve(arm,forearm,hand,wrist,v(s*.8,-.45,.3));setQ(hand,new T.Quaternion().setFromAxisAngle(v(1,0,0),sit||!air?1.05:.45).multiply(c.handQ));
  }
  // Actual skinned shoe/butt surfaces are checked against the neutral sole.
  // Air snapshot is normalized to its real bottom before adding the hop arc.
  model.updateMatrixWorld(true);model.position.y+=baseY-new T.Box3().setFromObject(model,true).min.y;model.updateMatrixWorld(true);
  if(sit){
   // The hip settles first; replant both boots afterwards on the original
   // neutral sole height. This prevents hip contact lifting the shoes.
   for(const c of limbs){solve(c.thigh,c.calf,c.foot,v(c.s*.19,c.ankle.y,-.47),v(c.s*.23,1,-.3));setQ(c.foot,c.footQ)}
   model.updateMatrixWorld(true);model.position.y+=baseY-new T.Box3().setFromObject(model,true).min.y;model.updateMatrixWorld(true);
  }
  return capture();
 }
 const sit=pose('sit'),crouch=pose('crouch'),air=pose('air');
 // Quaternion blending alone can sink toes through the ground. Sample the
 // true skinned geometry offline, once, and use the small correction table
 // during playback (no per-frame vertex scans).
 const samples=16;
 function correction(a,b){const table=[];for(let i=0;i<=samples;i++){blend(a,b,i/samples);table.push(baseY-new T.Box3().setFromObject(model,true).min.y)}return table}
 const tables={sit:correction(idle,sit),crouch:correction(idle,crouch),air:correction(crouch,air)};
 function grounded(a,b,t,table){blend(a,b,t);const i=Math.min(samples-1,Math.floor(t*samples));model.position.y+=T.MathUtils.lerp(table[i],table[i+1],t*samples-i)}
 blend(idle,idle,0);if(parent)parent.add(model);
 return {apply(kind,progress,physical=false){
  if(kind==='jump'){
   if(progress<.20)grounded(idle,crouch,smooth(progress/.2),tables.crouch);
   else if(progress<.80){
    const flight=(progress-.20)/.60,a=smooth(Math.sin(flight*Math.PI));grounded(crouch,air,a,tables.air);if(!physical)model.position.y+=.32*4*flight*(1-flight);
   }else grounded(idle,crouch,1-smooth((progress-.8)/.2),tables.crouch);
  } else grounded(idle,kind==='sit'?sit:crouch,smooth(progress),tables[kind]);
  model.updateMatrixWorld(true);
 }};
}
