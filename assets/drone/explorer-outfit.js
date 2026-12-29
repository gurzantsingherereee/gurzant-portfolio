// Original reference-guided apparel: sculpted layered leather, folded hoodie,
// sewn cargo pockets, hiker lacing and pack harness. Same licensed skeletal
// topology and exact wheel/foot IK anchors. No personal photo texture.
import * as T from 'three';
const P=(x=0,y=0,z=0)=>new T.Vector3(x,y,z),smooth=T.MathUtils.smoothstep;
const col=c=>new T.Color(c);
const clamp=T.MathUtils.clamp;
const bodyName='m112_hipoly_81_bones_static';
function smoothNormals(geo){
 geo.computeVertexNormals();const p=geo.attributes.position,n=geo.attributes.normal,groups=new Map(),v=P();
 for(let i=0;i<p.count;i++){v.fromBufferAttribute(p,i);const key=v.toArray().map(a=>Math.round(a*100000)).join(',');if(!groups.has(key))groups.set(key,[]);groups.get(key).push(i)}
 for(const ids of groups.values())if(ids.length>1){const v=P();for(const i of ids)v.add(P().fromBufferAttribute(n,i));v.normalize();for(const i of ids)n.setXYZ(i,v.x,v.y,v.z)}
}
function rebind(root,old,name,shape,subdivide=false){
 // Read actual bind-pose surface and rest joint weights before replacing
 // quantized positions. Midpoint refinement keeps UVs and transfers full
 // normalized influences, allowing genuine fabric sculpting between joints.
 const raw=old.geometry,a=raw.attributes,v=P(),p=[],uv=[],j=[],w=[],ix=Array.from(raw.index.array);
 for(let i=0;i<a.position.count;i++){old.getVertexPosition(i,v).applyMatrix4(old.matrixWorld);p.push(v.clone());uv.push([a.uv.getX(i),a.uv.getY(i)]);j.push(Array.from({length:4},(_,k)=>a.skinIndex.getComponent(i,k)));w.push(Array.from({length:4},(_,k)=>a.skinWeight.getComponent(i,k)))}
 let faces=ix;
 if(subdivide){
  const midpoint=new Map();function mid(A,B){const key=A<B?A+':'+B:B+':'+A;if(midpoint.has(key))return midpoint.get(key);const id=p.length;midpoint.set(key,id);p.push(p[A].clone().lerp(p[B],.5));uv.push([.5*(uv[A][0]+uv[B][0]),.5*(uv[A][1]+uv[B][1])]);const b=new Map();for(const a of [A,B])for(let k=0;k<4;k++)b.set(j[a][k],(b.get(j[a][k])||0)+w[a][k]*.5);const best=[...b].sort((a,b)=>b[1]-a[1]).slice(0,4),sum=best.reduce((s,x)=>s+x[1],0);while(best.length<4)best.push([0,0]);j.push(best.map(x=>x[0]));w.push(best.map(x=>x[1]/sum));return id}
  faces=[];for(let k=0;k<ix.length;k+=3){const [A,B,C]=ix.slice(k,k+3),D=mid(A,B),E=mid(B,C),F=mid(C,A);faces.push(A,D,F,D,B,E,F,E,C,D,E,F)}
 }
 for(let i=0;i<p.length;i++)shape(p[i],uv[i]);
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p.flatMap(v=>v.toArray()),3));g.setAttribute('uv',new T.Float32BufferAttribute(uv.flat(),2));g.setAttribute('skinIndex',new T.Uint16BufferAttribute(j.flat(),4));g.setAttribute('skinWeight',new T.Float32BufferAttribute(w.flat(),4));g.setIndex(faces);smoothNormals(g);g.computeBoundingBox();g.computeBoundingSphere();
 const mesh=new T.SkinnedMesh(g,old.material);mesh.name=name;root.add(mesh);root.updateMatrixWorld(true);
 mesh.bind(new T.Skeleton(old.skeleton.bones),new T.Matrix4());mesh.frustumCulled=false;old.removeFromParent();return mesh;
}
export function refinePersonalHead(root){
 root.updateMatrixWorld(true);const old=root.getObjectByName('m112_hipoly_81_bones');if(!old?.isSkinnedMesh)return;
 return rebind(root,old,'m112_hipoly_81_bones',(v,uv)=>{
  // Younger rounded cheek profile and strong, broad natural beard rather
  // than the old narrow pointed jaw. Maintain lips, iris and facial anchors.
  const a=Math.abs(v.x),lower=Math.exp(-Math.pow((v.y-1.567)/.044,2)),front=smooth(v.z,.018,.070),centre=1-smooth(a,.045,.084),
        cheek=Math.exp(-Math.pow((v.y-1.641)/.026,2))*smooth(a,.032,.062)*front;
  v.y-=.014*lower*front*(.65+.35*centre);v.z+=.023*lower*front*(.75+.25*centre)+.006*cheek;
  v.x*=1+.168*lower*front+.115*cheek;
  const [u,bv]=uv,ba=Math.abs(u-.5),beard=(bv>.421&&bv<.58&&ba<.19)||(ba>.135&&ba<.215&&bv>.345&&bv<.52),lip=(bv>.354&&bv<.385&&ba<.095);
  if(beard||lip){const f=(.0022+.0014*Math.sin(u*139+bv*43))*front;v.z+=f;v.x+=Math.sign(v.x)*f*.35}
  // The cloth is a separate custom wrap. Keep the original stock crown
  // hidden within the more compact, rounded owner-guided shape.
  const cap=smooth(v.y,1.695,1.755)*(.55+.45*(1-smooth(v.z,.062,.121)));
  v.x*=1-.100*cap;v.z*=1-.067*cap;v.y=1.67+(v.y-1.67)*(1-.095*cap);
 },true);
}
// Original sculptural groom: dense, overlapping beard clumps and a carefully
// tapered moustache, sampled on the actual refined head surface. This is a
// lightweight game groom, not extracted or baked from a photo of the owner.
export function groomExplorerHead(root,mesh){
 if(!mesh)return;
 const p=mesh.geometry.attributes.position,uv=mesh.geometry.attributes.uv,idx=mesh.geometry.index.array,verts=Array.from({length:p.count},(_,i)=>P().fromBufferAttribute(p,i)),positions=[],colors=[],indices=[];
 function face(x,y){
  let hit=null;
  for(let i=0;i<idx.length;i+=3){
   const [ia,ib,ic]=[idx[i],idx[i+1],idx[i+2]],[a,b,c]=[verts[ia],verts[ib],verts[ic]];
   if(x<Math.min(a.x,b.x,c.x)||x>Math.max(a.x,b.x,c.x)||y<Math.min(a.y,b.y,c.y)||y>Math.max(a.y,b.y,c.y))continue;
   const dx=b.x-a.x,dy=b.y-a.y,ex=c.x-a.x,ey=c.y-a.y,det=dx*ey-dy*ex;if(Math.abs(det)<1e-9)continue;
   const l=((x-a.x)*ey-(y-a.y)*ex)/det,m=(dx*(y-a.y)-dy*(x-a.x))/det;if(l<0||m<0||l+m>1)continue;
   const t=1-l-m,z=a.z*t+b.z*l+c.z*m;
   if(!hit||z>hit.pos.z){
    const n=b.clone().sub(a).cross(c.clone().sub(a)).normalize();if(n.z<0)n.negate();
    hit={pos:P(x,y,z),n,u:uv.getX(ia)*t+uv.getX(ib)*l+uv.getX(ic)*m,v:uv.getY(ia)*t+uv.getY(ib)*l+uv.getY(ic)*m}
   }
  }return hit;
 }
 function add(v,c){positions.push(...v.toArray());colors.push(...c.toArray());return positions.length/3-1}
 function inBeard(u,v){
  const a=Math.abs(u-.5);
  // Strictly inside the licensed groomed region, never on the exposed cheek
  // or lips. Fine flush directional clumps are a subtle physical accent to
  // the contiguous sculpted beard volume, rather than protruding wires.
  return v>.444&&v<.563&&a<.169*Math.sqrt(Math.max(0,1-Math.pow((v-.497)/.097,2)));
 }
 const seed=(a,b)=>{const n=Math.sin(a*127.1+b*311.7+2.13)*43758.5453;return n-Math.floor(n)};
 const dark=col('#292520'),light=col('#443b32');
 for(let iy=0;iy<32;iy++)for(let ix=0;ix<39;ix++){
  const h=seed(ix,iy),h2=seed(iy+4,ix+3),x=(ix-19)*.0040+(h-.5)*.0018,y=1.515+iy*.0048+(h2-.5)*.0018,o=face(x,y);
  if(!o||o.pos.z<.021||!inBeard(o.u,o.v)||h<.28)continue;
  const len=.003+h2*.0032,width=.00032+h*.00040,c=dark.clone().lerp(light,.19+.38*h),samples=[];
  for(let j=0;j<=2;j++){
   const t=j/2,Y=y-len*t,X=x+Math.sign(x)*len*.12*t+.0005*Math.sin(t*Math.PI+h*5),f=face(X,Y);
   if(!f||!inBeard(f.u,f.v))break;
   const w=width*(1-.72*t),depth=.00040+.00050*Math.sin(t*Math.PI),centre=f.pos.clone().addScaledVector(f.n,depth),side=P(1,0,0).addScaledVector(f.n,-f.n.x).normalize();
   samples.push([centre.clone().addScaledVector(side,-w),centre.clone().addScaledVector(side,w),t])
  }
  if(samples.length!==3)continue;
  const start=positions.length/3;
  for(const [a,b,t] of samples){add(a,c.clone().multiplyScalar(.90+.06*t));add(b,c.clone().multiplyScalar(1.01+.08*Math.sin(t*Math.PI)))}
  indices.push(start,start+1,start+3,start,start+3,start+2,start+2,start+3,start+5,start+2,start+5,start+4)
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setIndex(indices);geo.computeVertexNormals();
 const beard=new T.Mesh(geo,new T.MeshStandardMaterial({color:'#fff',vertexColors:true,roughness:.95,side:T.DoubleSide}));beard.name='Original sculptural Sikh beard and moustache groom';root.add(beard);root.updateMatrixWorld(true);root.getObjectByName('Bip01_Head').attach(beard);
}
function garmentShape(v,uv){
 const a=Math.abs(v.x),torso=(1-smooth(a,.205,.244))*smooth(v.y,.965,1.05)*(1-smooth(v.y,1.43,1.52));
 const shoulder=smooth(a,.12,.20)*(1-smooth(a,.27,.33))*Math.exp(-Math.pow((v.y-1.395)/.095,2)),cheast=Math.exp(-Math.pow((v.y-1.245)/.13,2))*torso;
 const foldLine=1.260+.45*(a-.12)+.008*Math.sign(v.x),
       diagonal=(.007*Math.exp(-Math.pow((v.y-foldLine)/.021,2))-.0035*Math.exp(-Math.pow((v.y-foldLine-.025)/.014,2))+.005*Math.exp(-Math.pow((v.y-1.184-.22*a)/.028,2)))*smooth(a,.075,.16);
 const pleat=(.007*Math.sin(v.y*77+a*26)+.0044*Math.sin(v.y*143-a*77)+.006*Math.exp(-Math.pow((v.y-1.12-.16*a)/.035,2))+diagonal)*torso*(.24+.76*smooth(a,.065,.17));
 v.x+=Math.sign(v.x)*.013*shoulder;v.z+=Math.sign(v.z+.006)*(.008*shoulder+.006*cheast);
 v.x*=1+.113*torso;v.z*=1+.092*torso;v.z+=Math.sign(v.z+.005)*pleat;
 // Relaxed thigh and sculpted lower-leg fabric, tapered ribbed cuff around
 // the ankle. Floor, toe and grip geometry remain unchanged.
 if(v.y>.125&&v.y<.89&&a<.25){
  const centre=Math.sign(v.x)*(.108+.012*(1-v.y)),cuff=Math.exp(-Math.pow((v.y-.166)/.041,2)),calf=Math.exp(-Math.pow((v.y-.315)/.13,2)),thigh=Math.exp(-Math.pow((v.y-.68)/.16,2));
  const fold=1+.10*calf+.06*thigh-.14*cuff+.035*Math.sin((v.y+.013*Math.cos(a*26))*123)*calf;
  v.x=centre+(v.x-centre)*fold;v.z*=1+.065*calf-.10*cuff+.04*Math.sin(v.y*107+a*43)*calf;v.y-=.027*Math.exp(-Math.pow((v.y-.223)/.066,2))
 }
 if(v.y<.132&&v.y>.018&&a<.24){const toe=smooth(v.z,.055,.14);v.z+=.004*toe*(1-smooth(v.y,.06,.13));const centre=Math.sign(v.x)*.126;v.x=centre+(v.x-centre)*(1+.035*toe)}
 // Pressed shirt collar is replaced visually by the larger folded hoodie.
 if(v.y>1.405&&a<.113){const [u,k]=uv,isStockCollar=(k<.108||k>.414&&k<.524)&&u>.34&&u<.66;
  if(isStockCollar&&v.y>1.469){const f=smooth(v.y,1.469,1.514)*(1-smooth(a,.093,.119));v.y-=Math.max(0,v.y-1.472)*f*.90;v.z*=1-.10*f}
  else if(v.z>.045){const collar=smooth(v.y,1.425,1.525)*(1-smooth(a,.072,.106));v.y-=.020*collar;v.z-=.016*collar}
 }
 if(a>.27&&v.y>.98&&v.y<1.45){
  const s=Math.sign(v.x),A=P(s*.416,1.230,-.019),D=P(s*.172,-.184,.100),t=v.clone().sub(A).dot(D)/D.lengthSq(),C=A.clone().addScaledVector(D,t),r=v.clone().sub(C);
  if(t>-.45&&t<1.01&&r.length()<.132){
   // Real bunched leather sleeve above the roll, then bare tapered forearm.
   const exposed=smooth(t,.48,.64)*(1-smooth(t,.98,1.06)),roll=Math.exp(-Math.pow((t-.48)/.07,2));
   const fold=.075*Math.exp(-Math.pow((t-.14-.72*r.z)/.071,2))-.052*Math.exp(-Math.pow((t-.24-.72*r.z)/.053,2))+.065*Math.exp(-Math.pow((t-.34+.48*r.z)/.080,2));
   const wrinkle=(.12*Math.sin(t*75+r.z*82)*Math.exp(-Math.pow((t-.21)/.36,2))+fold)*(1-exposed);
   v.copy(C.addScaledVector(r,1-.24*exposed+.09*roll+wrinkle))
  }
 }
}
export function buildExplorerGarments(root){
 root.updateMatrixWorld(true);const original=root.getObjectByName(bodyName);if(!original?.isSkinnedMesh)throw Error('Explorer requires the licensed adult body');
 const body=rebind(root,original,bodyName,garmentShape,true),g=body.geometry,a=g.attributes,n=a.position.count,vertices=Array.from({length:n},(_,i)=>P().fromBufferAttribute(a.position,i)),idx=g.index.array;
 const pos=[],colors=[],joint=[],weight=[],index=[],buckets=new Map(),cell=.075;
 const coord=v=>[Math.floor(v.x/cell),Math.floor(v.y/cell),Math.floor(v.z/cell)];
 for(let i=0;i<n;i++){const key=coord(vertices[i]).join(',');if(!buckets.has(key))buckets.set(key,[]);buckets.get(key).push(i)}
 // World-space panels ride precisely on the skinned licensed body. Weights
 // are transferred by four nearby surface vertices (not rigid boxes).
 function addVertex(v,color){
  pos.push(...v.toArray());colors.push(...color.toArray());const near=[];
  const cc=coord(v),visit=i=>{const d=vertices[i].distanceToSquared(v);if(near.length<4||d<near[3][0]){near.push([d,i]);near.sort((a,b)=>a[0]-b[0]);if(near.length>4)near.pop()}};for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)for(let k=-1;k<=1;k++)for(const id of buckets.get([cc[0]+i,cc[1]+j,cc[2]+k].join(','))||[])visit(id);if(near.length<4)for(let i=0;i<n;i++)visit(i);
  const accum=new Map();for(const [d,i] of near){const w=1/Math.max(.000009,d);for(let b=0;b<4;b++){const j=a.skinIndex.getComponent(i,b),f=a.skinWeight.getComponent(i,b)*w;accum.set(j,(accum.get(j)||0)+f)}}
  let top=[...accum].sort((a,b)=>b[1]-a[1]).slice(0,4);const sum=top.reduce((s,x)=>s+x[1],0);while(top.length<4)top.push([0,0]);for(const [j,w] of top){joint.push(j);weight.push(w/sum)}return pos.length/3-1;
 }
 // A ray along the requested surface normal finds the exact surface at bind
 // pose. All stitch/edge/pocket geometry follows this fitted three-dimensional
 // contour rather than lying on a constant-Z plane in front of the body.
 function surface(axis,u,v,sign=1,lift=.004){
  const k=axis===2?'x':'z',q=axis===2?'z':'x';let best=-Infinity,hit=false;
  for(let i=0;i<idx.length;i+=3){
   const A=vertices[idx[i]],B=vertices[idx[i+1]],C=vertices[idx[i+2]];
   if(u<Math.min(A[k],B[k],C[k])-.0001||u>Math.max(A[k],B[k],C[k])+.0001||v<Math.min(A.y,B.y,C.y)-.0001||v>Math.max(A.y,B.y,C.y)+.0001)continue;
   const dx=B[k]-A[k],dy=B.y-A.y,ex=C[k]-A[k],ey=C.y-A.y,den=dx*ey-dy*ex;if(Math.abs(den)<1e-9)continue;
   const l=((u-A[k])*ey-(v-A.y)*ex)/den,m=(dx*(v-A.y)-dy*(u-A[k]))/den;
   if(l>=-.0001&&m>=-.0001&&l+m<=1.0001){const t=sign*(A[q]*(1-l-m)+B[q]*l+C[q]*m);if(t>best){best=t;hit=true}}
  }
  if(!hit){let d=Infinity;for(const p of vertices){const qd=(p[k]-u)**2+(p.y-v)**2;if(qd<d){d=qd;best=p[q]*sign}}}
  const a=(best+lift)*sign;return axis===2?P(u,v,a):P(a,v,u);
 }
 function addGeometry(geo,color){
  const start=pos.length/3,p=geo.attributes.position,ix=geo.index?.array??null;
  for(let i=0;i<p.count;i++){const v=P().fromBufferAttribute(p,i),c=color.clone().multiplyScalar(.96+.075*Math.sin(v.x*194+v.y*289+v.z*117));addVertex(v,c)}
  if(ix)for(const i of ix)index.push(start+i);else for(let i=0;i<p.count;i++)index.push(start+i);geo.dispose();
 }
 function line(points,r,c,segments=12){if(points.length<2)return;const curve=new T.CatmullRomCurve3(points);addGeometry(new T.TubeGeometry(curve,segments,r,r<.003?4:6,false),col(c))}
 function front(points,r,c,lift=.005,segments=12){line(points.map(([x,y])=>surface(2,x,y,1,lift)),r,c,segments)}
 function patch({axis=2,sign=1,cx,cy,w,h,base=.005,bulge=.012,color='#835e43',edge='#553c2c',rows=6,cols=6,stitches=true}){
  const start=pos.length/3,C=col(color);function point(s,t,lift){const xx=cx+(s-.5)*w*(1-.15*Math.pow(Math.abs(t*2-1),6)),yy=cy+(t-.5)*h*(1-.09*Math.pow(Math.abs(s*2-1),6));return surface(axis,xx,yy,sign,lift)}
  for(let y=0;y<=rows;y++)for(let x=0;x<=cols;x++){const s=x/cols,t=y/rows,rise=bulge*Math.sin(s*Math.PI)*Math.sin(t*Math.PI),v=point(s,t,base+rise);addVertex(v,C.clone().multiplyScalar(.90+.13*Math.sin(s*Math.PI)*Math.sin(t*Math.PI)+.025*Math.cos(t*29+s*21)));if(x&&y){const j=start+y*(cols+1)+x,A=j-cols-2,B=j-cols-1,D=j-1;index.push(A,B,j,A,j,D)}}
  const edgePoints=[];for(let k=0;k<=5;k++)edgePoints.push(point(k/5,0,base+.0018));for(let k=1;k<=5;k++)edgePoints.push(point(1,k/5,base+.0018));for(let k=4;k>=0;k--)edgePoints.push(point(k/5,1,base+.0018));for(let k=4;k>=0;k--)edgePoints.push(point(0,k/5,base+.0018));line(edgePoints,.0018,edge,26);
  if(stitches)for(let k=0;k<7;k++){const t=(k+.3)/7;for(const j of [.08,.92])line([point(j,t,base+.003),point(j,t+.045,base+.003)],.00060,'#ba9870',2)}
 }
 // Real jacket opening, rolled edges and teeth on both sides, including an
 // inner pullover and two separate drawstrings.
 for(const s of [-1,1]){
  const edge=[];for(let k=0;k<=12;k++){const y=.985+k*.038,x=s*(.071+.023*Math.sin(clamp((y-1.03)/.45,0,1)*Math.PI*.8));edge.push([x,y])}
  front(edge,.0041,'#765137',.005,30);front(edge.map(([x,y])=>[x+s*.009,y]),.00135,'#c29b76',.007,24);
  for(let k=0;k<15;k++){const y=1.035+k*.026,x=s*(.071+.023*Math.sin(clamp((y-1.03)/.45,0,1)*Math.PI*.8));front([[x-s*.0034,y],[x+s*.0036,y]],.00115,'#3e3b36',.009,2)}
  // Chest patch flaps with seam, volume, reinforced lower corners and buttons.
  patch({cx:s*.123,cy:1.291,w:.082,h:.106,base:.004,bulge:.007,color:'#936b4b',edge:'#62432d',rows:5,cols:5});
  patch({cx:s*.123,cy:1.326,w:.092,h:.040,base:.015,bulge:.003,color:'#a37a55',edge:'#694936',rows:3,cols:5,stitches:false});
  let b=surface(2,s*.123,1.317,1,.022);const gb=new T.SphereGeometry(.0052,8,5);gb.scale(1,1,.48);gb.translate(...b.toArray());addGeometry(gb,col('#4f4639'));
  front([[s*.103,1.075],[s*.147,1.124],[s*.164,1.144]],.004,'#5f4230',.009,10);
  front([[s*.111,1.073],[s*.156,1.122],[s*.172,1.142]],.00125,'#bd9774',.011,10);
  // Fold-backed side-mounted cargo pockets. Rounded volume does not
  // enlarge the knees or modify the ride contact skeleton.
  patch({axis:0,sign:s,cx:.008,cy:.611,w:.137,h:.150,base:.004,bulge:.017,color:'#403d36',edge:'#2a2926',rows:7,cols:6});
  patch({axis:0,sign:s,cx:.008,cy:.675,w:.143,h:.044,base:.017,bulge:.003,color:'#565048',edge:'#322e28',rows:3,cols:6,stitches:false});
  // Several sculpted pleats in the rolled cuff follow the actual forearm
  // axis. Skin-coloured area begins beyond this roll in the UV atlas.
  const A=P(s*.416,1.230,-.019),D=P(s*.172,-.184,.100),axis=D.clone().normalize(),U=P(0,0,1).cross(axis).normalize(),V=axis.clone().cross(U).normalize();
  const cuffStart=pos.length/3,cuffRows=9,cuffSides=20;
  for(let j=0;j<=cuffRows;j++){const f=j/cuffRows,t=.405+.146*f,rr=.050+.004*Math.sin(f*5*Math.PI)*Math.sin(f*Math.PI)-.009*smooth(f,.65,1),mid=A.clone().addScaledVector(D,t);for(let k=0;k<=cuffSides;k++){const a=k/cuffSides*Math.PI*2,r=rr*(1+.045*Math.cos(a*3+t*16));addVertex(mid.clone().addScaledVector(U,r*Math.cos(a)).addScaledVector(V,r*Math.sin(a)*.91),col('#9c704c').multiplyScalar(.90+.16*Math.cos(f*5*Math.PI)));if(j&&k){const n=cuffStart+j*(cuffSides+1)+k;index.push(n-cuffSides-2,n-cuffSides-1,n,n-cuffSides-2,n,n-1)}}}
  // Soft folded garment cuffs rather than isolated ring components.
  const hemStart=pos.length/3,hemSides=20,hemRows=6;
  for(let j=0;j<=hemRows;j++){const f=j/hemRows,y=.155+.060*f,rr=.047+.009*Math.sin(f*Math.PI)+.003*Math.sin(f*4*Math.PI);for(let k=0;k<=hemSides;k++){const a=k/hemSides*Math.PI*2;addVertex(P(s*.125+rr*Math.sin(a),y+.003*Math.cos(a*2),-.018+(rr*.88)*Math.cos(a)),col('#393631').multiplyScalar(.92+.08*Math.sin(f*4*Math.PI)));if(j&&k){const n=hemStart+j*(hemSides+1)+k;index.push(n-hemSides-2,n-hemSides-1,n,n-hemSides-2,n,n-1)}}}
  // Boot lacing across the real shoe front, sculpted leather eyelets and
  // contrast hiking soles retained from the original grounded mesh.
  for(let i=0;i<4;i++){const y=.065+i*.019,cx=s*.132,span=.029-i*.002;
   front([[cx-span,y],[cx,y+.012],[cx+span,y+.014]],.0016,'#655544',.0038,6);
   front([[cx+span,y],[cx,y+.012],[cx-span,y+.014]],.0016,'#77604c',.0038,6)
  }
  // Textured webbing shoulder harness, with cloth padding and adjustment
  // hardware. Front/back are joined over the real shoulder.
  const strapPoints=[];for(let j=0;j<=8;j++){const t=j/8,y=1.146+.320*t,x=s*(.148+.015*Math.sin(t*Math.PI));strapPoints.push(surface(2,x,y,1,.012))}
  const start=pos.length/3;
  for(let i=0;i<strapPoints.length;i++){const v=strapPoints[i];for(let k=0;k<3;k++){const f=k-1,x=v.x+f*.013,p=surface(2,x,v.y,1,.012+(1-Math.abs(f))*.003);addVertex(p,col(k===1?'#666153':'#4c473e'));if(i&&k){const n=start+i*3+k;index.push(n-4,n-3,n,n-4,n,n-1)}}}
  for(const dx of [-.012,.012])front(strapPoints.map(v=>[v.x+dx,v.y]),.0019,'#38362e',.014,14);
  front([[s*.150,1.189],[s*.176,1.189],[s*.176,1.206],[s*.150,1.206],[s*.150,1.189]],.0026,'#a09a89',.018,9);
  // Hoodie pull cords, front body contour with dark ends.
  const cord=[[s*.042,1.475],[s*.050,1.416],[s*.044,1.368],[s*.041,1.323+(s<0?.012:0)]];
  front(cord,.0020,'#c2bdb1',.008,14);front(cord.slice(-2).map(([x,y],i)=>[x,i?y-.006:y-.02]),.00235,'#696157',.009,5);
 }
 // Real jacket hem with subtle tidy rib binding and central hoodie seam.
 front([[-.184,1.003],[-.13,.997],[-.078,.994]],.0026,'#684933',.008,13);
 front([[.078,.994],[.13,.997],[.184,1.003]],.0026,'#684933',.008,13);
 front([[-.065,.988],[0,.982],[.065,.988]],.0030,'#272628',.007,10);
 // A soft jersey throat edge closes the old shirt collar seam. It is
 // fitted to the actual neck and dips at front, maintaining the open hood.
 const jerseyStart=pos.length/3,jerseySides=32,jerseyRows=7;
 for(let j=0;j<=jerseyRows;j++){
  const f=j/jerseyRows;
  for(let k=0;k<=jerseySides;k++){
   const a=k/jerseySides*2*Math.PI,cs=Math.cos(a),rr=.091-.009*f,y=1.447+.063*f-.011*Math.max(0,cs),v=P(Math.sin(a)*rr,y,.006+cs*(.089-.008*f));
   addVertex(v,col('#2b2b2e').multiplyScalar(.91+.11*Math.sin(f*Math.PI)+.022*Math.cos(k*2.7)));
   if(j&&k){const n=jerseyStart+j*(jerseySides+1)+k;index.push(n-jerseySides-2,n-jerseySides-1,n,n-jerseySides-2,n,n-1)}
  }
 }
 // Continuous soft inner hood lining bridges the neckline to its outer
 // roll. This avoids isolated dark holes beside the neck in closeups.
 const liningStart=pos.length/3,liningRows=6,liningSides=36;
 for(let i=0;i<=liningSides;i++){
  const theta=.46+(Math.PI*2-.92)*i/liningSides,cs=Math.cos(theta),ss=Math.sin(theta),outerFade=Math.sin(Math.PI*i/liningSides);
  for(let k=0;k<=liningRows;k++){
   const f=k/liningRows,rx=.081+(.047+.009*outerFade)*f,rz=.080+.034*f,y=1.485+(.012*Math.max(0,-cs))-.015*f-.011*Math.max(0,cs)*(1-f),
      v=P(ss*rx,y,.006+cs*rz);
   addVertex(v,col('#303033').multiplyScalar(.91+.13*f+.04*Math.sin(theta*3+f*6)));
   if(i&&k){const n=liningStart+i*(liningRows+1)+k;index.push(n-liningRows-2,n-liningRows-1,n,n-liningRows-2,n,n-1)}
  }
 }
 // Folded fleece hood wraps the neck and back, open at the throat. Multi-
 // section loft makes a proper lowered hood, not a rigid high circular collar.
 const hoodStart=pos.length/3,R=42,C=10;
 for(let i=0;i<=R;i++){
  const t=i/R,theta=.65+(Math.PI*2-1.30)*t,fade=Math.sin(Math.PI*t),sx=Math.sin(theta),cz=Math.cos(theta),mid=P(sx*(.090+.051*fade),1.471+.048*fade-.022*Math.max(0,cz),.008+cz*(.090+.045*fade));
  for(let j=0;j<=C;j++){const a=j/C*2*Math.PI,rad=.021+.015*fade;
   const vv=P(mid.x+sx*Math.cos(a)*rad,mid.y+Math.sin(a)*rad*.94,mid.z+cz*Math.cos(a)*rad);
   addVertex(vv,col('#292a2d').multiplyScalar(.88+.18*Math.sin(a)**2+.06*Math.cos(t*16)));
   if(i&&j){const n=hoodStart+i*(C+1)+j;index.push(n-C-2,n-C-1,n,n-C-2,n,n-1)}
  }
 }
 // Compact backpack volume follows the torso skin. Soft-edged canvas panel
 // and contrasting rim keep the rear as developed as the front of the rig.
 const bag=new T.SphereGeometry(1,16,12),bp=bag.attributes.position;
 for(let j=0;j<bp.count;j++){const v=P().fromBufferAttribute(bp,j),f=q=>Math.sign(q)*Math.pow(Math.abs(q),.62);bp.setXYZ(j,f(v.x)*.115,1.287+f(v.y)*.164,-.151+f(v.z)*.071)}
 bag.computeVertexNormals();addGeometry(bag,col('#5d5546'));
 for(const s of [-1,1]){
  line([P(s*.11,1.435,-.18),P(s*.12,1.36,-.198),P(s*.123,1.26,-.207),P(s*.105,1.15,-.175)],.0042,'#37362e',12);
  // Shoulder continuation over the top of the pack, not free-hanging bars.
  line([P(s*.105,1.437,-.16),P(s*.142,1.477,-.063),P(s*.150,1.468,.037),surface(2,s*.15,1.44,1,.012)],.012,'#595246',12);
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));geo.setAttribute('skinIndex',new T.Uint16BufferAttribute(joint,4));geo.setAttribute('skinWeight',new T.Float32BufferAttribute(weight,4));geo.setIndex(index);geo.computeVertexNormals();geo.computeBoundingBox();geo.computeBoundingSphere();
 const detail=new T.SkinnedMesh(geo,new T.MeshStandardMaterial({color:'#fff',vertexColors:true,roughness:.75,metalness:0,side:T.DoubleSide}));detail.name='Explorer jacket hood cargo seam and hiking detail';root.add(detail);root.updateMatrixWorld(true);detail.bind(new T.Skeleton(body.skeleton.bones),new T.Matrix4());detail.frustumCulled=false;
 return body;
}
