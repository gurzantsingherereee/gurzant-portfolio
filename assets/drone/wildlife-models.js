// Original AIR fauna meshes. No external models, weapons, or captured animals.
// A skinned, anatomically proportioned chital-inspired deer and shared winged
// bird silhouette, for the fictional local woodland. Units are game metres.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
const V=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),UP=V(0,1,0),tmpColor=new T.Color(),PI=Math.PI;
export const DEER_DIMENSIONS=Object.freeze({shoulder:.98,head:1.48,length:1.52,width:.42,stagHeight:1.82});
const bodyRings=[[-.565,.055,.10,-.018],[-.48,.145,.17,.01],[-.32,.216,.206,.01],[-.12,.211,.197,0],[.09,.191,.176,.005],[.26,.196,.192,.006],[.43,.207,.194,.013],[.54,.139,.14,.01],[.605,.035,.055,.009]];
function ringAt(z){let i=1;while(i<bodyRings.length-1&&z>bodyRings[i][0])i++;const a=bodyRings[i-1],b=bodyRings[i],t=Math.max(0,Math.min(1,(z-a[0])/(b[0]-a[0])));return a.map((v,k)=>v+(b[k]-v)*t);}
function torsoSurface(tan,cream){const pos=[],colors=[],ind=[],n=12,a=new T.Color(tan),b=new T.Color(cream);
 for(let j=0;j<bodyRings.length;j++){const [z,rx,ry,cy]=bodyRings[j];for(let k=0;k<n;k++){const t=k/n*PI*2,sy=Math.sin(t),c=a.clone().lerp(b,Math.max(0,Math.min(1,(-sy-.58)*2.3))*.92);pos.push(Math.cos(t)*rx,cy+sy*ry,z);colors.push(c.r,c.g,c.b);if(j){const i=(j-1)*n+k,u=(j-1)*n+(k+1)%n;ind.push(i,u,i+n,u,u+n,i+n)}}}
 for(const j of [0,bodyRings.length-1]){const c=pos.length/3;pos.push(0,bodyRings[j][3],bodyRings[j][0]);colors.push(a.r,a.g,a.b);for(let k=0;k<n;k++){const u=j*n+k,v=j*n+(k+1)%n;if(j===0)ind.push(c,v,u);else ind.push(c,u,v);}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(colors,3));g.setIndex(ind);g.computeVertexNormals();return g;}
function deerRig(variant,sharedGeo){
 const root=new T.Bone();root.name='ground';const bones=[root],parts=[];
 const bone=(name,parent,pos)=>{const b=new T.Bone();b.name=name;b.position.copy(pos);parent.add(b);bones.push(b);return b};
 const torso=bone('body',root,V(0,.96,0)),neck=bone('neck',torso,V(0,.07,-.48)),head=bone('head',neck,V(0,.31,-.18)),tail=bone('tail',torso,V(0,.12,.55));
 const legBones=[];
 function add(g,b,color,pos,scale=V(1,1,1),rotation=null){
  if(sharedGeo){g.dispose();return}const gg=g.index?g.toNonIndexed():g;if(gg!==g)g.dispose();gg.deleteAttribute('uv');gg.deleteAttribute('uv1');gg.scale(scale.x,scale.y,scale.z);if(rotation)gg.applyMatrix4(new T.Matrix4().makeRotationFromQuaternion(rotation));gg.translate(pos.x,pos.y,pos.z);
  root.updateMatrixWorld(true);gg.applyMatrix4(b.matrixWorld);const count=gg.attributes.position.count,indices=new Uint16Array(count*4),weights=new Float32Array(count*4),colors=new Float32Array(count*3),j=bones.indexOf(b);
  tmpColor.set(color);for(let i=0;i<count;i++){indices[i*4]=j;weights[i*4]=1;colors.set([tmpColor.r,tmpColor.g,tmpColor.b],i*3)}
  gg.setAttribute('skinIndex',new T.BufferAttribute(indices,4));gg.setAttribute('skinWeight',new T.BufferAttribute(weights,4));if(!gg.hasAttribute('color'))gg.setAttribute('color',new T.BufferAttribute(colors,3));parts.push(gg);
 }
 function ell(b,color,x,y,z,sx,sy,sz,rot=0){if(sharedGeo)return;const size=Math.max(sx,sy,sz),sides=size<.055?6:size<.12?8:10,rows=size<.055?4:size<.12?5:7;add(new T.SphereGeometry(1,sides,rows),b,color,V(x,y,z),V(sx,sy,sz),new T.Quaternion().setFromAxisAngle(V(1,0,0),rot))}
 function taper(b,color,a,c,r0,r1,n=7){if(sharedGeo)return;const d=c.clone().sub(a),len=d.length();if(len<.001)return;add(new T.CylinderGeometry(r1,r0,len,n,1),b,color,a.clone().lerp(c,.5),V(1,1,1),new T.Quaternion().setFromUnitVectors(UP,d.normalize()))}
 const tan=variant==='stag'?'#966138':'#ad7440',deep='#764b32',cream='#e9d7aa',hoof='#39332a',antler='#b6a286';
 if(!sharedGeo)add(torsoSurface(tan,cream),torso,tan,V());
 // A tapered chest and angled neck, not separate cubic shapes.
 taper(neck,tan,V(0,-.075,.10),V(0,.34,-.18),.184,.093,10);ell(neck,cream,0,.075,-.088,.097,.191,.076,-.52);
 ell(head,tan,0,.026,-.07,.104,.107,.176);ell(head,tan,0,-.025,-.194,.079,.064,.13);ell(head,cream,0,-.036,-.20,.057,.052,.099);ell(head,hoof,0,.001,-.299,.065,.039,.041);
 for(const side of [-1,1]){
  ell(head,'#2e281f',side*.09,.047,-.103,.019,.025,.019);ell(head,'#a18b6a',side*.057,.065,-.07,.040,.023,.056);
  const ear=bone(side<0?'left ear':'right ear',head,V(side*.083,.082,.025)),a=V(0,0,0),c=V(side*.116,.135,.019);taper(ear,tan,a,c,.053,.006,6);ell(ear,'#dec3a1',side*.056,.075,-.012,.040,.075,.015,0);
  if(variant==='stag'){
   const base=V(side*.07,.095,.005),fork=V(side*.12,.27,.04),top=V(side*.145,.44,.06);
   taper(head,antler,base,fork,.022,.012,5);taper(head,antler,fork,top,.012,.003,5);taper(head,antler,fork,V(side*.21,.36,-.02),.011,.002,5);
   taper(head,antler,V(side*.10,.205,.032),V(side*.105,.32,-.10),.012,.002,5);
  }
 }
 // Narrow cloven legs: upper mass to tapered shin and articulated ankle.
 for(const side of [-1,1])for(const rear of [false,true]){
  const fore=!rear,upper=bone((rear?'rear':'front')+' shoulder '+side,torso,V(side*.136,-.085,rear?.38:-.37)),joint=bone('knee',upper,V(0,-.433,rear?.095:-.006)),ankle=bone('ankle',joint,V(0,-.36,rear?-.045:.025));
  ell(upper,tan,0,-.078,0,fore?.064:.096,.165,fore?.072:.108);
  taper(upper,tan,V(0,-.075,0),V(0,-.421,rear?.095:-.006),fore?.048:.062,.027,6);ell(joint,deep,0,.008,0,.036,.042,.036);
  taper(joint,tan,V(0,-.014,0),V(0,-.352,rear?-.045:.025),.027,.020,6);
  taper(ankle,deep,V(0,.015,0),V(0,-.039,-.018),.023,.029,6);ell(ankle,hoof,0,-.034,-.024,.035,.033,.057);legBones.push({upper,joint,ankle,side,rear});
 }
 // A small tail and rump markings rather than a dog-shaped plume.
 taper(tail,deep,V(0,0,0),V(0,-.07,.21),.05,.015,6);ell(torso,cream,0,-.01,.534,.12,.105,.046);
 // Species-inspired scattered pale spots conformed to the body ellipse.
 for(const side of [-1,1])for(let i=0;i<10;i++){const z=-.31+(i%5)*.148,yy=.036+Math.floor(i/5)*.083+(i%2)*.016,[,rx,ry,cy]=ringAt(z),xx=side*(rx*Math.sqrt(Math.max(.1,1-((yy-cy)/ry)**2))+.004);if(!sharedGeo){const n=V(side,(yy-cy)/ry,0).normalize(),rotation=new T.Quaternion().setFromUnitVectors(V(0,0,1),n);add(new T.CircleGeometry(.020,6),torso,cream,V(xx,yy,z),V(1,.82,1),rotation);}}
 const geo=sharedGeo||mergeGeometries(parts,false);parts.forEach(g=>g.dispose());if(!geo)throw Error('Unable to merge deer');
 return{geo,bones,root,torso,neck,head,tail,legBones};
}
export function createDeerAssets(){
 const material=new T.MeshStandardMaterial({vertexColors:true,roughness:.94}),geometries=new Map(),rigs=new Set();
 function mount(variant='doe'){
  variant=variant==='stag'?'stag':'doe';const a=deerRig(variant,geometries.get(variant));geometries.set(variant,a.geo);
  const mesh=new T.SkinnedMesh(a.geo,material);mesh.name='Original AIR spotted deer '+variant;mesh.add(a.root);mesh.bind(new T.Skeleton(a.bones));mesh.frustumCulled=false;mesh.castShadow=false;mesh.receiveShadow=true;const root=new T.Group();root.name='Woodland deer '+variant;root.add(mesh);
  const animate=(time,speed=0,alert=false,phase=0)=>{
   const amplitude=Math.min(.55,speed*.135),stride=Math.sin(time*(speed>2.5?7.4:5.1)+phase),breath=Math.sin(time*1.55+phase);
   a.torso.position.y=.96+Math.abs(stride)*amplitude*.035+breath*.003;a.neck.rotation.x=(alert?-.08:.055)+(speed>.15?stride*.035:Math.sin(time*.32+phase)*.09);a.head.rotation.y=alert?.12:Math.sin(time*.47+phase)*.12;
   for(const {upper,joint,ankle,side,rear} of a.legBones){const k=side*(rear?-1:1),s=k*stride;upper.rotation.x=s*amplitude;joint.rotation.x=Math.max(0,-s)*amplitude*(rear?.72:1.1);ankle.rotation.x=-Math.max(0,-s)*amplitude*.22;}
   a.tail.rotation.y=Math.sin(time*2.4+phase)*.12+(alert?.18:0);
  };
  const out={root,mesh,animate,dispose(){rigs.delete(out);mesh.skeleton.dispose();root.removeFromParent();}};rigs.add(out);animate(0);return out;
 }
 return{mount,stats(){return{sourceGeometries:geometries.size,triangles:[...geometries.values()].reduce((n,g)=>n+(g.index?.count||g.attributes.position.count)/3,0),rigs:rigs.size}},dispose(){for(const r of [...rigs])r.dispose();geometries.forEach(g=>g.dispose());material.dispose();geometries.clear();}};
}
// Bird body and swept tapered wings share three instanced draw calls. The
// silhouette includes a pointed beak, tail fan and separate wing feathers.
function birdPart(parts,c,g,x,y,z,sx=1,sy=1,sz=1){const q=g.index?g.toNonIndexed():g;if(q!==g)g.dispose();q.scale(sx,sy,sz);q.translate(x,y,z);const color=new T.Color(c),a=new Float32Array(q.attributes.position.count*3);for(let i=0;i<a.length;i+=3)a.set([color.r,color.g,color.b],i);q.setAttribute('color',new T.BufferAttribute(a,3));q.deleteAttribute('uv');parts.push(q);}
function finish(parts){const geo=mergeGeometries(parts,false);parts.forEach(g=>g.dispose());return geo;}
function wing(side){const outline=[[0,0,.035],[.115,.018,-.027],[.29,.018,-.065],[.42,.005,.035],[.34,-.01,.10],[.25,-.013,.14],[.20,-.018,.115],[.13,-.012,.12],[.07,-.003,.08]],p=[],c=[],ind=[];const color=new T.Color('#58636b');for(const [x,y,z] of outline){p.push(x*side,y,z);c.push(color.r,color.g,color.b)}for(let i=1;i<outline.length-1;i++)ind.push(0,i,i+1);const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setIndex(ind);g.computeVertexNormals();return g;}
export function createBirdBatch(parent,capacity=18){
 const parts=[];birdPart(parts,'#616970',new T.SphereGeometry(1,8,5),0,0,0,.061,.066,.126);birdPart(parts,'#92928a',new T.SphereGeometry(1,7,5),0,.032,-.10,.047,.047,.052);
 const beak=new T.ConeGeometry(.018,.07,5);beak.rotateX(-PI/2);birdPart(parts,'#8a7653',beak,0,.029,-.15);const tail=new T.ConeGeometry(.064,.15,5);tail.rotateX(PI/2);birdPart(parts,'#464e55',tail,0,-.007,.16,.82,.38,1);const body=finish(parts);
 const geos=[body,wing(-1),wing(1)],mat=new T.MeshStandardMaterial({vertexColors:true,roughness:.94,side:T.DoubleSide}),meshes=geos.map((g,i)=>{const m=new T.InstancedMesh(g,mat,capacity);m.name='Woodland bird '+['body','left wing','right wing'][i];m.count=0;m.frustumCulled=false;m.castShadow=false;parent.add(m);return m;});
 const q=new T.Quaternion(),m=new T.Matrix4(),p=new T.Matrix4(),r=new T.Matrix4(),unit=V(1,1,1),pos=V();
 function update(rows,time){const n=Math.min(rows.length,capacity);for(let i=0;i<n;i++){const a=rows[i],scale=a.scale??1;q.setFromAxisAngle(UP,a.yaw||0);m.compose(pos.set(a.x,a.y,a.z),q,unit.setScalar(scale));meshes[0].setMatrixAt(i,m);
  for(let j=1;j<=2;j++){const s=j===1?-1:1,flap=a.mode==='perch'?.98:(Math.sin(time*13+a.phase)*.72);p.makeTranslation(s*.043,.015,0);r.makeRotationZ(s*flap);p.multiply(r);meshes[j].setMatrixAt(i,new T.Matrix4().multiplyMatrices(m,p));}}
  for(const mesh of meshes){mesh.count=n;mesh.instanceMatrix.needsUpdate=true;}return n;
 }
 return{meshes,update,dispose(){for(const m of meshes)m.removeFromParent();geos.forEach(g=>g.dispose());mat.dispose();}};
}
