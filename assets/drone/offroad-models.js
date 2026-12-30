// Original civilian off-road ride models for Gurzant's portfolio. Hand-authored
// dimensions/mesh geometry, no manufacturer CAD, photographs, logos or scans.
// Metres, Y up, -Z forward, tyre contact at local Y=0.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
export const JEEP_DIMENSIONS=Object.freeze({length:4.45,width:2.18,height:2.10,axleX:.82,front:1.37,rear:1.37,wheelRadius:.43,clearance:.34});
export const DIRTBIKE_DIMENSIONS=Object.freeze({length:2.24,width:.84,height:1.30,wheelbase:1.47,front:.735,rear:.735,frontRadius:.355,rearRadius:.34,clearance:.26,seatHeight:.91});
export const JEEP_DRIVER=Object.freeze({seat:[.27,.83,.14],foot:[[.15,.675,-.62],[.39,.675,-.62]],wheel:[.27,1.165,-.36],radius:.15,recline:.12});
export const DIRTBIKE_RIDER=Object.freeze({seat:[0,.995,.20],peg:[.214,.44,.14],grip:[.375,1.18,-.39],lean:.46});
const TAU=2*Math.PI,clamp=(x,a,b)=>Math.max(a,Math.min(b,x)),V=a=>new T.Vector3(...a),Y=new T.Vector3(0,1,0);
const colours={
 olive:['#819080',.40,.26],ivory:['#e2d7b8',.37,.20],orange:['#e76b22',.34,.16],light:['#e7e5d7',.42,.11],
 panel:['#273137',.48,.26],rubber:['#202323',.91,0],knobs:['#15191a',.96,0],alloy:['#3e474b',.40,.55],steel:['#9aa2a5',.32,.65],gold:['#c3a05d',.28,.63],
 black:['#151a1e',.73,.08],seat:['#242b2d',.91,0],detail:['#a2abae',.65,.2],copper:['#a56036',.48,.38],
 glass:['#adc6ce',.18,.06],led:['#e9f5ff',.24,0],tail:['#a41e1d',.30,.08],amber:['#d48a29',.30,.04]
};
function builder(lite,prefix){
 const owned=new Set(),materials=new Map(),detail=lite?18:28;
 function material(k){
  if(!materials.has(k)){
   const [color,roughness,metalness]=colours[k],spec={name:k==='led'||k==='tail'||k==='amber'?'personal-bike-'+k:prefix+'-'+k,color,roughness,metalness};
   if(k==='glass')Object.assign(spec,{transparent:true,opacity:.28,depthWrite:false,side:T.DoubleSide});
   if(k==='led'||k==='tail')Object.assign(spec,{emissive:k==='led'?'#dcecf8':'#630807',emissiveIntensity:k==='led'?.25:.16});
   const m=!lite&&['olive','ivory','orange','light'].includes(k)?new T.MeshPhysicalMaterial({...spec,clearcoat:.40,clearcoatRoughness:.25}):new T.MeshStandardMaterial(spec);
   materials.set(k,m);
  }return materials.get(k);
 }
 function bucket(){return new Map()}
 function add(b,k,g){if(g.index){const a=g;g=g.toNonIndexed();a.dispose()}if(!g.attributes.normal)g.computeVertexNormals();if(!g.attributes.uv)g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(g.attributes.position.count*2),2));if(!b.has(k))b.set(k,[]);b.get(k).push(g);}
 function emit(b,parent){for(const [k,list] of b){const g=mergeGeometries(list,false);list.forEach(x=>x.dispose());if(!g)continue;g.computeBoundingBox();g.computeBoundingSphere();owned.add(g);const m=new T.Mesh(g,material(k));m.name=prefix+'-'+k;m.castShadow=!lite&&k!=='glass';m.receiveShadow=!lite;parent.add(m)}}
 function box(b,k,c,size,rotation=[0,0,0]){const g=new T.BoxGeometry(...size);g.rotateX(rotation[0]);g.rotateY(rotation[1]);g.rotateZ(rotation[2]);g.translate(...c);add(b,k,g);}
 function tube(b,k,a,d,r0,r1=r0,n=lite?8:12){const p=V(a),q=V(d),v=q.clone().sub(p),l=v.length();if(l<.0002)return;const g=new T.CylinderGeometry(r1,r0,l,n);g.applyQuaternion(new T.Quaternion().setFromUnitVectors(Y,v.normalize()));g.translate(...p.lerp(q,.5).toArray());add(b,k,g);}
 function chain(b,k,pts,r,n=lite?6:9){const g=new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(V),false,'centripetal'),Math.max(6,(pts.length-1)*(lite?3:4)),r,n,false);add(b,k,g);}
 function ellipsoid(b,k,c,size){const g=new T.SphereGeometry(1,lite?12:18,lite?8:12);g.scale(...size);g.translate(...c);add(b,k,g);}
 function polygon(b,k,pts,back=false){
  const g=new T.BufferGeometry(),p=[],uv=[];for(let i=1;i<pts.length-1;i++){for(const j of back?[0,i+1,i]:[0,i,i+1]){p.push(...pts[j]);uv.push(pts[j][0],pts[j][1])}}
  g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();add(b,k,g);
 }
 // Four-sided angular loft with beveled corners. Different stations make
 // the hood, cabin roof, fender and bumper silhouettes rather than blocks.
 function loft(b,k,rows){
  const verts=[],idx=[],size=8;for(const [z,w,lo,hi] of rows){const a=Math.min(.13,w*.19,(hi-lo)*.21),r=[[-w+a,lo],[w-a,lo],[w,lo+a],[w,hi-a],[w-a,hi],[-w+a,hi],[-w,hi-a],[-w,lo+a]];for(const [x,y] of r)verts.push(x,y,z)}
  for(let i=0;i<rows.length-1;i++)for(let j=0;j<size;j++){const a=i*size+j,c=i*size+(j+1)%size,bb=a+size,d=c+size;idx.push(a,c,bb,c,d,bb)}
  for(let j=1;j<size-1;j++){const n=(rows.length-1)*size;idx.push(0,j+1,j,n,n+j,n+j+1)}
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setIndex(idx);g.computeVertexNormals();add(b,k,g);
 }
 function sidePanel(b,k,x,points,depth=.055,bevel=.015){
  const shape=new T.Shape();shape.moveTo(-points[0][0],points[0][1]);for(const [z,y] of points.slice(1))shape.lineTo(-z,y);shape.closePath();
  const g=new T.ExtrudeGeometry(shape,{depth,steps:1,bevelEnabled:bevel>0,bevelSegments:1,bevelSize:bevel,bevelThickness:bevel,curveSegments:1});
  g.rotateY(Math.PI/2);g.translate(x-depth/2,0,0);add(b,k,g);
 }
 function lens(b,k,c,r,depth=.035){tube(b,k,[c[0],c[1],c[2]-depth/2],[c[0],c[1],c[2]+depth/2],r,r,lite?18:26)}
 function ring(b,k,profile){const g=new T.LatheGeometry(profile.map(([ax,r])=>new T.Vector2(r,ax)),detail);g.rotateZ(-Math.PI/2);add(b,k,g)}
 function setQuality(root,t){root.traverse(o=>{if(o.isMesh){o.castShadow=t!=='low'&&o.material.name!==prefix+'-glass';o.receiveShadow=t!=='low'}})}
 return {bucket,add,emit,box,tube,chain,ellipsoid,polygon,loft,sidePanel,lens,ring,setQuality,dispose(){for(const g of owned)g.dispose();for(const m of materials.values())m.dispose();}};
}
function wheel(builder,parent,name,x,y,z,r,w,lite,bicycle=false){
 const p=new T.Group();p.name=name;p.position.set(x,y,z);p.userData={radius:r,width:w};parent.add(p);
 const b=builder.bucket(),h=w/2,base=r-(bicycle?.018:.025),inner=r*(bicycle?.68:.59),n=lite?(bicycle?20:18):(bicycle?30:26);
 builder.ring(b,'rubber',[[-h*.68,inner],[-h,inner+.02],[-h,base*.91],[-h*.79,base*.98],[-h*.40,base],[h*.40,base],[h*.79,base*.98],[h,base*.91],[h,inner+.02],[h*.68,inner],[-h*.68,inner]]);
 builder.ring(b,'alloy',[[-h*.50,inner*.92],[-h*.58,inner],[h*.58,inner],[h*.50,inner*.92],[-h*.50,inner*.92]]);
 builder.tube(b,'alloy',[-h*.65,0,0],[h*.65,0,0],inner*.22,inner*.22,14);
 const spokes=bicycle?(lite?12:20):6;
 for(let i=0;i<spokes;i++){
  const a=i*TAU/spokes,c=a+.11,ra=inner*.20,rb=inner*.93;
  for(const side of bicycle?[-1,1]:[1]){
   const xa=h*.45*side*(bicycle?-1:1),xb=h*.38*side;builder.tube(b,'steel',[xa,Math.sin(a)*ra,Math.cos(a)*ra],[xb,Math.sin(c)*rb,Math.cos(c)*rb],bicycle?.0038:.028,bicycle?.0038:.020,bicycle?5:8);
  }
 }
 for(const side of [-1,1]){
  builder.ring(b,'steel',[[side*h*.62,inner*.90],[side*h*.66,inner*.95],[side*h*.62,inner*.99],[side*h*.60,inner*.95],[side*h*.62,inner*.90]]);
  if(!bicycle)for(let i=0;i<6;i++){const a=i*TAU/6,y=Math.sin(a)*inner*.18,z=Math.cos(a)*inner*.18;builder.tube(b,'steel',[side*h*.70,y,z],[side*h*.85,y,z],.013,.013,5);}
 }
 if(bicycle){
  const disc=r*.39;builder.ring(b,'steel',[[h*.85,disc*.61],[h*.90,disc],[h*.98,disc],[h*.98,disc*.61],[h*.85,disc*.61]]);
  for(let i=0;i<5;i++){const a=i*TAU/5;builder.tube(b,'steel',[h*.91,Math.cos(a)*disc*.17,Math.sin(a)*disc*.17],[h*.91,Math.cos(a+.30)*disc*.65,Math.sin(a+.30)*disc*.65],.009,.006,6)}
 }
 // Staggered raised rubber lugs, formed around actual radial tyre profile.
 // The tire radius includes the knobs, so their bottom is the contact floor.
 const blockH=bicycle?.018:.025;
 for(let j=0;j<n;j++){const angle=j*TAU/n;for(const lane of [-1,0,1]){
  const a=angle+(lane===0?.50:0)*TAU/n,len=base*TAU/n*(lane===0?.41:.52),rad=Math.sqrt(r*r-len*len/4)-blockH/2,c=[lane*h*.60,Math.cos(a)*rad,Math.sin(a)*rad];
  builder.box(b,'knobs',c,[w*(lane===0?.32:.28),blockH,len],[a,0,0]);
 }}
 builder.emit(b,p);return p;
}
function motion(root,wheels,steerPivots,{turn=.36,sign=-1}={}){
 const rotations=wheels.map(()=>0);
 let steering=0;
 root.userData.wheels=wheels;root.userData.steeringPivots=steerPivots;
 root.userData.updateMotion=(state,dt=0,parked=false)=>{
  const step=clamp(Number(dt)||0,0,.14),v=parked?0:Number(state?.groundSpeed)||0,want=parked?0:clamp(Number(state?.rideSteer)||0,-1,1)*turn;
  steering+=(want-steering)*(step>0?1-Math.exp(-14*step):1);
  for(const pivot of steerPivots)pivot.rotation.y=steering;
  wheels.forEach((w,i)=>{rotations[i]=(rotations[i]+sign*v*step/w.userData.radius)%TAU;w.rotation.x=rotations[i]});root.userData.syncRiderSteering?.(steering);
 };
}
export function makeOffroadSUV(lite=true){
 const root=new T.Group();root.name='Original expedition civilian 4x4';const B=builder(lite,'expedition-4x4'),body=B.bucket(),cabin=B.bucket(),wheels=[],steer=[];
 const {axleX,front,rear,wheelRadius:r}=JEEP_DIMENSIONS;
 // An actual raised chassis with clear separate wheel wells and articulation.
 B.loft(body,'black',[[-1.83,.54,.34,.55],[-.95,.62,.33,.61],[.95,.62,.33,.61],[1.72,.53,.35,.58]]);
 const archR=.53,sideBase=.56,sideTop=1.18;
 const profile=[[-2.16,.65]];
 for(const zc of [-front,rear]){
  profile.push([zc-archR,sideBase]);
  for(let i=0;i<=12;i++){const a=Math.PI-i*Math.PI/12;profile.push([zc+Math.cos(a)*archR,Math.max(sideBase,r+Math.sin(a)*archR)])}
  profile.push([zc+archR,sideBase]);
 }
 profile.push([1.91,.65],[1.91,sideTop],[-2.16,sideTop]);
 for(const side of [-1,1]){
  B.sidePanel(body,'olive',side*.86,profile,.085,.018);
  // Sculpted plastic flare profiles outline real open cutouts; no tyre-body overlap.
  for(const zc of [-front,rear]){
   const vertices=[];for(let j=0;j<=16;j++){const a=.15+(Math.PI-.30)*j/16;vertices.push([side*.95,r+Math.sin(a)*archR,zc+Math.cos(a)*archR])}
   B.chain(body,'panel',vertices,.047);
  }
  B.box(body,'black',[side*.83,.51,0],[.16,.08,1.59]);
  B.box(body,'steel',[side*.904,.566,0],[.043,.018,1.50]);
  // Recessed door gaps plus distinct handles, hinges and fuel cap.
  for(const zz of [-.81,.31,1.39])B.chain(body,'panel',[[side*.924,.61,zz],[side*.924,.91,zz],[side*.924,1.15,zz]],.006);
  for(const zz of [.03,1.09])B.box(body,'black',[side*.936,1.075,zz],[.045,.042,.142]);
  if(side>0)B.box(body,'panel',[side*.933,.98,1.70],[.02,.15,.18]);
  // A-pillar, B-pillar, C-pillar glass frame; full cabin is hollow.
  for(const [a,d] of [[[-.87,1.17],[-.52,1.85]],[[.30,1.17],[.27,1.87]],[[1.40,1.17],[1.43,1.85]],[[1.89,1.18],[1.80,1.83]]])
   B.tube(body,'olive',[side*.86,a[1],a[0]],[side*.75,d[1],d[0]],.043,.049);
  const windows=[[-.83,-.53,.25,.26],[.36,.33,1.37,1.39],[1.45,1.47,1.85,1.76]];
  for(const [z0,t0,z1,t1] of windows){const a=[side*.862,1.205,z0],b=[side*.775,1.815,t0],c=[side*.775,1.815,t1],d=[side*.862,1.205,z1];B.polygon(body,'glass',[a,b,c,d],side<0)}
  // Near-field mirror housing and actual reflective-looking mirror surface.
  B.tube(body,'black',[side*.89,1.29,-.75],[side*1.02,1.31,-.72],.025);
  B.box(body,'panel',[side*1.04,1.32,-.72],[.10,.145,.24]);
  B.box(body,'steel',[side*1.04,1.32,-.594],[.085,.115,.009]);
 }
 // Raised hood with a centre ridge, front approach bumper and rear cargo deck.
 B.loft(body,'olive',[[-2.17,.78,.97,1.06],[-2.04,.89,1.01,1.15],[-1.47,.90,1.01,1.21],[-.91,.85,1.01,1.20],[-.80,.79,1.00,1.15]]);
 B.loft(body,'olive',[[1.45,.85,.57,1.19],[1.83,.88,.62,1.18],[1.96,.78,.69,1.13]]);
 B.loft(body,'panel',[[-2.23,.73,.62,.84],[-2.13,.91,.60,.88],[-2.00,.88,.64,.90]]);
 B.loft(body,'panel',[[1.84,.87,.61,.83],[1.98,.87,.59,.83],[2.04,.73,.66,.82]]);
 B.loft(body,'ivory',[[-.58,.70,1.81,1.86],[-.43,.77,1.865,1.93],[1.72,.77,1.865,1.93],[1.83,.69,1.81,1.86]]);
 B.polygon(body,'glass',[[-.81,1.22,-.865],[ .81,1.22,-.865],[.72,1.80,-.55],[-.72,1.80,-.55]]);
 B.tube(body,'olive',[-.75,1.817,-.55],[.75,1.817,-.55],.031);B.tube(body,'olive',[-.75,1.817,1.78],[.75,1.817,1.78],.032);
 B.polygon(body,'glass',[[.81,1.22,1.82],[-.81,1.22,1.82],[-.72,1.79,1.78],[.72,1.79,1.78]]);
 // Neutral grille signature (horizontal rails, no copied manufacturer mark),
 // paired circular head optics, separate driving lamps, signal and rear lenses.
 B.box(body,'black',[0,1.00,-2.186],[1.03,.28,.046]);
 for(let i=0;i<5;i++)B.box(body,'alloy',[0,.899+i*.046,-2.216],[.99,.015,.012]);
 for(const side of [-1,1]){
  B.lens(body,'panel',[side*.686,1.035,-2.149],.148,.045);
  B.lens(body,'steel',[side*.686,1.035,-2.177],.122,.025);
  B.lens(body,'led',[side*.686,1.035,-2.20],.105,.018);
  B.box(body,'amber',[side*.694,.844,-2.218],[.165,.050,.018]);
  B.lens(body,'led',[side*.50,.727,-2.231],.044,.014);
  B.box(body,'tail',[side*.758,1.0,1.980],[.128,.20,.026]);
  B.box(body,'amber',[side*.758,.870,1.978],[.126,.042,.019]);
  B.tube(body,'orange',[side*.47,.62,-2.20],[side*.47,.60,-2.24],.026,.020);
  // roof rack with real bars, integrated into the roof rails
  B.tube(body,'black',[side*.60,1.93,-.39],[side*.60,1.99,-.39],.024);
  B.tube(body,'black',[side*.60,1.93,1.56],[side*.60,1.99,1.56],.024);
  B.tube(body,'black',[side*.60,1.99,-.39],[side*.60,1.99,1.56],.028);
 }
 for(let i=0;i<5;i++)B.tube(body,'alloy',[-.60,2.025,-.36+i*.47],[.60,2.025,-.36+i*.47],.022);
 // Functional geometry around the driver, including steering wheel and
 // seat upholstery, remains isolated from the vehicle-damage deformation.
 const cockpit=new T.Group();cockpit.name='driver-cabin-protected';root.add(cockpit);
 B.box(cabin,'black',[0,.575,.26],[1.53,.07,2.39]);
 for(const side of [-1,1]){
  B.box(cabin,'seat',[side*.27,.745,.19],[.45,.15,.44]);B.box(cabin,'seat',[side*.27,1.07,.44],[.45,.62,.12],[.18,0,0]);B.box(cabin,'seat',[side*.27,1.40,.47],[.25,.20,.17]);
  B.box(cabin,'detail',[side*.47,.755,.19],[.045,.11,.40]);B.box(cabin,'detail',[side*.07,.755,.19],[.045,.11,.40]);
 }
 B.box(cabin,'seat',[0,.80,1.06],[1.48,.14,.47]);B.box(cabin,'seat',[0,1.10,1.31],[1.48,.58,.12],[.13,0,0]);
 B.loft(cabin,'panel',[[-.77,.74,1.08,1.20],[-.45,.73,1.02,1.16]]);
 const w=JEEP_DRIVER.wheel,steeringRim=new T.TorusGeometry(JEEP_DRIVER.radius,.017,lite?6:8,lite?20:28);steeringRim.translate(...w);B.add(cabin,'seat',steeringRim);
 B.tube(cabin,'steel',[w[0]-.125,w[1],w[2]],[w[0]+.125,w[1],w[2]],.013);B.tube(cabin,'steel',[w[0],w[1]-.11,w[2]],[w[0],w[1],w[2]],.015);
 B.tube(cabin,'black',[w[0],w[1],w[2]],[w[0],w[1]-.07,w[2]-.20],.032);
 for(const p of JEEP_DRIVER.foot)B.box(cabin,'alloy',[p[0],p[1]-.021,p[2]],[.12,.042,.125]);
 B.emit(body,root);B.emit(cabin,cockpit);
 for(const z of [-front,rear])for(const side of [-1,1]){
  const x=side*axleX,frontWheel=z<0;
  if(frontWheel){const pivot=new T.Group();pivot.name='front steering knuckle '+side;pivot.position.set(x,r,z);root.add(pivot);steer.push(pivot);
   wheels.push(wheel(B,pivot,'front_'+(side<0?'L':'R')+'_wheel spin axle',0,0,0,r,.278,lite));}
  else wheels.push(wheel(B,root,'rear_'+(side<0?'L':'R')+'_wheel spin axle',x,r,z,r,.278,lite));
 }
 // Tailgate spare is independently mounted, not a fifth rolling wheel.
 const spare=wheel(B,root,'tailgate spare wheel',0,1.08,2.055,.365,.205,lite);spare.rotation.y=Math.PI/2;spare.userData.fixed=true;
 motion(root,wheels,steer,{turn:.37});root.userData.driverConfig=JEEP_DRIVER;root.userData.specs=JEEP_DIMENSIONS;root.userData.dispose=B.dispose;root.userData.setQuality=t=>B.setQuality(root,t);return root;
}


// The approved live rig uses neutral two-link seated IK when mounted. On a
// changing steering angle, solve only its two arms against the actual bar
// pivot, not an accumulating torso pose. The rest of the existing bike/player
// animation remains unchanged. No work while no rider or unchanged steering.
function steeringHands(bike,pivot){
 let rig=null,contacts=null,last=null;
 const q=()=>new T.Quaternion(),pos=o=>o.getWorldPosition(new T.Vector3()),quat=o=>o.getWorldQuaternion(q());
 const setQ=(bone,value)=>{bone.quaternion.copy(quat(bone.parent).invert().multiply(value));bone.updateWorldMatrix(true,true)};
 function aim(bone,child,target){
  const a=pos(child).sub(pos(bone)).normalize(),b=target.clone().sub(pos(bone)).normalize();
  if(a.lengthSq()<.5||b.lengthSq()<.5)return;
  setQ(bone,q().setFromUnitVectors(a,b).multiply(quat(bone)));
 }
 return angle=>{
  const next=bike.getObjectByName('AIR-approved-Gurzant-player');
  if(!next){rig=null;contacts=null;last=null;return;}
  if(next===rig&&last!==null&&Math.abs(angle-last)<.007)return;
  bike.updateWorldMatrix(true,true);const bikeQ=quat(bike),inv=bikeQ.clone().invert(),pivotQ=q().setFromAxisAngle(Y,angle);
  if(next!==rig){
   rig=next;contacts=['L','R'].map((side,i)=>{
    const get=n=>rig.getObjectByName('Bip01_'+side+'_'+n),arm=get('UpperArm'),forearm=get('Forearm'),hand=get('Hand'),middle=get('Finger2');
    if(!arm||!forearm||!hand||!middle)return null;
    const start=pos(arm),joint=pos(forearm),wrist=pos(hand),palm=pos(middle).sub(wrist).applyQuaternion(inv),
      handQ=inv.clone().multiply(quat(hand)),pole=joint.clone().sub(start).applyQuaternion(inv);
    const [x,y,z]=DIRTBIKE_RIDER.grip,gripLocal=new T.Vector3((i===0?-1:1)*x,y,z);
    const neutralKnuckle=bike.worldToLocal(pos(middle).clone()),knuckleOffset=neutralKnuckle.sub(gripLocal);
    return{arm,forearm,hand,middle,palm,handQ,pole,gripLocal,knuckleOffset};
   }).filter(Boolean);last=null;
  }
  const errors=[];
  for(const c of contacts){
   const targetLocal=c.gripLocal.clone().add(c.knuckleOffset).sub(pivot.position).applyQuaternion(pivotQ).add(pivot.position),
     target=bike.localToWorld(targetLocal),palm=c.palm.clone().applyQuaternion(pivotQ).applyQuaternion(bikeQ),wrist=target.clone().sub(palm),
     start=pos(c.arm),elbow=pos(c.forearm),end=pos(c.hand),l1=start.distanceTo(elbow),l2=elbow.distanceTo(end),delta=wrist.clone().sub(start),d0=delta.length();
   if(d0<1e-4)continue;
   const dir=delta.normalize(),d=clamp(d0,Math.abs(l1-l2)+1e-5,l1+l2-1e-5),along=(l1*l1-l2*l2+d*d)/(2*d),h=Math.sqrt(Math.max(0,l1*l1-along*along));
   const pole=c.pole.clone().applyQuaternion(bikeQ).addScaledVector(dir,-c.pole.clone().applyQuaternion(bikeQ).dot(dir)).normalize();
   if(pole.lengthSq()<.5)pole.set(0,-1,0).addScaledVector(dir,dir.y).normalize();
   aim(c.arm,c.forearm,start.clone().addScaledVector(dir,along).addScaledVector(pole,h));
   aim(c.forearm,c.hand,start.clone().addScaledVector(dir,d));
   setQ(c.hand,bikeQ.clone().multiply(pivotQ).multiply(c.handQ));
   const actualGrip=pivot.localToWorld(c.gripLocal.clone().sub(pivot.position));
   errors.push(pos(c.middle).distanceTo(actualGrip));
  }
  bike.userData.steeredGripErrors=errors;last=angle;
 };
}
export function makeDirtBike(lite=true){
 const root=new T.Group();root.name='Original enduro trail motorcycle';const B=builder(lite,'trail-enduro'),b=B.bucket(),f=B.bucket(),{front,rear,frontRadius:fr,rearRadius:rr}=DIRTBIKE_DIMENSIONS;
 const head=[0,1.06,-.39],pivot=new T.Group();pivot.name='steering head · complete articulated fork';pivot.position.set(...head);root.add(pivot);
 const local=p=>p.map((v,i)=>v-head[i]);
 // Lightweight perimeter frame, separate rear swingarm, exposed cylinder
 // block, cooling fins, bash plate and raised narrow off-road saddle.
 for(const side of [-1,1]){
  const x=side*.103;
  B.chain(b,'alloy',[[x,1.00,-.42],[x,.78,-.28],[x,.40,-.20],[x,.30,.10],[x,.42,.28]],.020);
  B.tube(b,'alloy',[x,.76,-.23],[x,.90,.42],.022);B.tube(b,'alloy',[x,.42,.24],[x,.88,.62],.019);
  B.tube(b,'steel',[x,.43,.20],[x,rr,rear],.033,.024);
  B.tube(b,'black',[side*.057,.765,.32],[side*.075,.43,.53],.023,.019);
 }
 B.tube(b,'alloy',[0,.95,-.46],[0,.63,-.13],.045,.035);
 B.ellipsoid(b,'alloy',[0,.455,.035],[.133,.14,.187]);B.box(b,'alloy',[0,.62,-.065],[.187,.238,.245],[.19,0,0]);
 for(let j=0;j<6;j++)B.box(b,'steel',[0,.525+j*.031,-.045],[.235,.012,.255],[.19,0,0]);
 B.ellipsoid(b,'steel',[.127,.452,.064],[.030,.083,.095]);
 B.box(b,'panel',[0,.286,.035],[.25,.045,.28],[.08,0,0]);
 B.box(b,'black',[0,.72,-.25],[.16,.23,.11],[.18,0,0]);
 B.chain(b,'steel',[[.07,.61,-.19],[.15,.48,-.14],[.145,.41,.10],[.17,.68,.47],[.16,.79,.68]],.025);
 B.tube(b,'alloy',[.16,.79,.66],[.16,.84,.93],.042,.048,12);
 B.tube(b,'steel',[.16,.84,.93],[.16,.85,.975],.009,.013);
 // Authored side plastics and bold clean two-tone livery, not brand logos.
 for(const side of [-1,1]){
  B.sidePanel(b,'orange',side*.136,[[-.44,.88],[-.18,1.03],[.16,.93],[.03,.72],[-.31,.69]],.026,.009);
  B.sidePanel(b,'light',side*.145,[[-.035,.80],[.37,.92],[.73,.80],[.36,.65],[.10,.67]],.025,.008);
  B.sidePanel(b,'panel',side*.160,[[-.29,.83],[-.16,.93],[.04,.89],[-.09,.77]],.012,.003);
  B.tube(b,'steel',[side*.107,.44,.14],[side*.26,.44,.14],.018);
  B.box(b,'black',[side*.214,.44,.14],[.11,.030,.052]);
  for(let j=0;j<4;j++)B.box(b,'steel',[side*.178+j*side*.022,.458,.14],[.007,.012,.055]);
 }
 B.loft(b,'orange',[[-.43,.071,.82,.98],[-.24,.131,.83,1.055],[.025,.115,.81,.988],[.15,.078,.81,.925]]);
 B.loft(b,'seat',[[-.25,.075,.912,.984],[.03,.10,.888,.965],[.38,.087,.855,.942],[.61,.081,.836,.906],[.76,.065,.810,.875]]);
 // Rear fender arcs above actual suspension travel and narrow tail optic.
 B.loft(b,'orange',[[.47,.10,.816,.875],[.72,.099,.815,.871],[.93,.083,.796,.852],[1.065,.056,.76,.81]]);
 B.box(b,'tail',[0,.772,1.083],[.106,.041,.018]);
 B.tube(b,'steel',[0,.775,.33],[0,.423,.53],.022,.018);
 const spring=[];for(let i=0;i<=48;i++){const t=i/48,angle=t*TAU*6;spring.push([.036*Math.cos(angle),.75-.29*t,.34+.17*t+.034*Math.sin(angle)])}B.chain(b,'gold',spring,.006,6);
 // Rear drive chain and sprocket visible, but not part of wheel tread.
 B.chain(b,'black',[[-.13,.447,.18],[-.137,rr+.069,rear],[-.138,rr-.061,rear],[-.13,.365,.18],[-.13,.447,.18]],.008,6);
 B.emit(b,root);
 const rearWheel=wheel(B,root,'rear wheel spin axle',0,rr,rear,rr,.147,lite,true);
 // Steering pivot carries both real long-travel forks, front wheel, brake,
 // triple clamp, fender, head unit, raised bars and grips simultaneously.
 for(const side of [-1,1]){
  B.tube(f,'gold',local([side*.092,1.092,-.40]),local([side*.094,.70,-.580]),.027,.022);
  B.tube(f,'steel',local([side*.094,.76,-.55]),local([side*.094,fr,-front]),.019,.021);
  B.tube(f,'panel',local([side*.092,.59,-.63]),local([side*.094,.40,-.74]),.031,.025);
  B.tube(f,'steel',local([side*.092,fr,-front]),local([side*.067,fr,-front]),.016);
 }
 for(const y of [.94,1.068])B.tube(f,'alloy',local([-.133,y,-.427]),local([.133,y,-.427]),.024);
 for(const side of [-1,1]){
  B.chain(f,'steel',[local([0,1.102,-.40]),local([side*.135,1.11,-.405]),local([side*.265,1.175,-.39]),local([side*.388,1.18,-.39])],.013);
  B.tube(f,'black',local([side*.311,1.18,-.39]),local([side*.41,1.18,-.39]),.023,.023,12);
  B.tube(f,'steel',local([side*.316,1.17,-.42]),local([side*.397,1.155,-.468]),.009,.006);
 }
 const fender=B.bucket();
 B.loft(fender,'orange',[[-1.064,.045,.893,.942],[-.925,.077,.943,.981],[-.75,.095,.954,.993],[-.58,.089,.925,.968],[-.47,.06,.891,.94]]);
 B.emit(fender,pivot); // These loft vertices are world-local, translate the emitted part back onto the fork.
 for(const node of pivot.children)node.position.copy(V(head).negate());
 B.box(f,'light',local([0,1.065,-.538]),[.168,.23,.045],[.24,0,0]);B.box(f,'panel',local([0,1.02,-.57]),[.124,.095,.026]);B.box(f,'led',local([0,1.02,-.588]),[.105,.054,.018]);
 B.emit(f,pivot);
 const frontWheel=wheel(B,pivot,'front wheel spin axle',...local([0,fr,-front]),fr,.112,lite,true);
 motion(root,[frontWheel,rearWheel],[pivot],{turn:.26});root.userData.syncRiderSteering=steeringHands(root,pivot);root.userData.riderConfig=DIRTBIKE_RIDER;root.userData.specs=DIRTBIKE_DIMENSIONS;root.userData.dispose=B.dispose;root.userData.setQuality=t=>B.setQuality(root,t);return root;
}
