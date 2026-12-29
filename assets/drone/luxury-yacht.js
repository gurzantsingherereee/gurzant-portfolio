// Original AIR luxury flybridge motor yacht; no downloaded/copy model, no
// controls or physics. Origin is real waterline, bow is local -Z. The fixed
// yacht may be moored by the separately surveyed estate/dock module.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
export const LUXURY_YACHT=Object.freeze({length:15.7,beam:4.3,draft:.72,airHeight:5.1,minX:-2.15,maxX:2.15,minZ:-7.6,maxZ:8.1,minY:-.72,maxY:5.1,bow:'-Z',pilotable:false});
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),lerp=(a,b,f)=>a+(b-a)*f;
const V=(x,y,z)=>new T.Vector3(x,y,z);
// Surveyed marine-style sectional loft: tapered flared bow, deep vee at the
// forward stations, full chine amidships, shallow transom and swim platform.
const HULL=[
 [-7.6,.018,-.08,1.39],[-7.08,.49,-.27,1.33],[-6.15,1.04,-.48,1.21],
 [-4.90,1.56,-.63,1.10],[-3.42,1.88,-.72,1.03],[-1.5,2.03,-.72,.97],
 [.7,2.07,-.66,.94],[2.7,2.04,-.60,.92],[4.55,1.96,-.50,.89],
 [6.45,1.86,-.36,.85],[7.17,1.71,-.24,.79],
];
function sectionAt(z){
 let i=1;while(i<HULL.length-1&&z>HULL[i][0])i++;
 const a=HULL[i-1],b=HULL[i],f=clamp((z-a[0])/(b[0]-a[0]),0,1);
 return[z,lerp(a[1],b[1],f),lerp(a[2],b[2],f),lerp(a[3],b[3],f)];
}
function smoothHull(high){
 if(!high)return HULL;
 const out=[];
 for(let i=1;i<HULL.length;i++){
  const a=HULL[i-1],b=HULL[i],p=HULL[Math.max(0,i-2)],n=HULL[Math.min(HULL.length-1,i+1)];
  for(let j=0;j<3;j++){
   const t=j/3,t2=t*t,t3=t2*t,cs=(k)=>.5*((2*a[k])+(-p[k]+b[k])*t+(2*p[k]-5*a[k]+4*b[k]-n[k])*t2+(-p[k]+3*a[k]-3*b[k]+n[k])*t3);
   out.push([lerp(a[0],b[0],t),clamp(cs(1),.018,2.07),clamp(cs(2),-.72,-.08),cs(3)]);
  }
 }out.push(HULL.at(-1));return out;
}
const sectionLevels=([z,w,k,y],side)=>[
 [0,k,z],[side*w*.57,lerp(k,-.045,.38),z],[side*w*.86,lerp(k,-.045,.82),z],
 [side*w*.93,-.045,z],[side*w*.965,.075,z],[side*w,y,z],
];
function quadGeo(quads){
 const pos=[],uv=[],ind=[];
 for(const {p,normal} of quads){
  const i=pos.length/3;for(const v of p){pos.push(...v);uv.push(v[0]/.7,v[2]/2.8);}
  const a=V(...p[1]).sub(V(...p[0])),b=V(...p[2]).sub(V(...p[0])),f=a.cross(b).dot(V(...normal))>=0;
  if(f)ind.push(i,i+1,i+2,i,i+2,i+3);else ind.push(i,i+2,i+1,i,i+3,i+2);
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ind);g.computeVertexNormals();return g;
}
// The main hull strips share station/vertical vertices; smooth normals along
// each sculpted surface rather than a chunky faceted prism.
function hullBand(rows,j0,j1,side){
 const pos=[],uv=[],indices=[],cols=j1-j0+1;
 for(const row of rows)for(const a of sectionLevels(row,side).slice(j0,j1+1)){pos.push(...a);uv.push(a[2]/3.5,a[1]);}
 for(let i=1;i<rows.length;i++)for(let j=1;j<cols;j++){
  const a=(i-1)*cols+j-1,b=a+1,c=i*cols+j,d=c-1;
  const u=V(pos[b*3]-pos[a*3],pos[b*3+1]-pos[a*3+1],pos[b*3+2]-pos[a*3+2]),v=V(pos[c*3]-pos[a*3],pos[c*3+1]-pos[a*3+1],pos[c*3+2]-pos[a*3+2]);
  const facing=u.cross(v).dot(V(side,-.22,0))>0;if(facing)indices.push(a,b,c,a,c,d);else indices.push(a,c,b,a,d,c);
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(indices);g.computeVertexNormals();return g;
}
function deckGeo(rows,margin=.0,raise=.015){
 const quads=[];
 for(let i=1;i<rows.length;i++){const [z,a,,y]=rows[i-1],[zz,b,,yy]=rows[i],w=Math.max(.008,a-margin),ww=Math.max(.008,b-margin);
  quads.push({p:[[-w,y+raise,z],[w,y+raise,z],[ww,yy+raise,zz],[-ww,yy+raise,zz]],normal:[0,1,0]});
 }return quadGeo(quads);
}
function capGeometry(row,outward){
 const ring=[...sectionLevels(row,-1).reverse(),...sectionLevels(row,1).slice(1)];
 const pos=[],uv=[],idx=[];for(const p of ring){pos.push(...p);uv.push(p[0],p[1]);}const center=pos.length/3;pos.push(0,(row[2]+row[3])/2,row[0]);uv.push(0,0);
 for(let i=0;i<ring.length;i++){const j=(i+1)%ring.length,from=V(...ring[i]).sub(V(0,(row[2]+row[3])/2,row[0])),to=V(...ring[j]).sub(V(0,(row[2]+row[3])/2,row[0]));if(from.cross(to).z*outward>0)idx.push(center,i,j);else idx.push(center,j,i);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g;
}
function teakTexture(){
 // Original metric plank map: dark grooved caulk, randomized longitudinal
 // grain and staggered board joins. One tiny mipmapped shared texture.
 const w=64,h=128,pixels=new Uint8Array(w*h*4);const rnd=n=>{const v=Math.sin(n*127.1+311.7)*43758.5453;return v-Math.floor(v);};
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
  const plank=Math.floor(x/8),edge=x%8===0,join=(y+plank*29)%128<2,grain=(rnd(x*3+Math.floor(y/9)*13)-.5)*13+Math.sin(x*2.8+Math.sin(y*.08))*.9,base=rnd(plank+11)*14-7;
  const r=edge||join?58:171+base+grain,g=edge||join?48:125+base+grain,b=edge||join?39:82+base+grain;
  pixels.set([clamp(Math.round(r),0,255),clamp(Math.round(g),0,255),clamp(Math.round(b),0,255),255],4*(y*w+x));
 }
 const tex=new T.DataTexture(pixels,w,h,T.RGBAFormat,T.UnsignedByteType);tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true;tex.name='AIR original yacht teak plank';return tex;
}
const CABIN=[
 [-3.87,1.29,.84,1.065,1.56],[-3.22,1.50,1.25,1.04,2.32],[-2.67,1.56,1.39,1.02,2.74],
 [-1.40,1.61,1.48,.98,2.88],[.84,1.60,1.49,.95,2.88],[2.50,1.55,1.41,.925,2.78],
 [3.39,1.50,1.31,.91,2.61],[3.62,1.42,1.24,.91,2.54]
];
function cabinAt(z){
 let i=1;while(i<CABIN.length-1&&z>CABIN[i][0])i++;const a=CABIN[i-1],b=CABIN[i],t=clamp((z-a[0])/(b[0]-a[0]),0,1);return a.map((n,j)=>j?lerp(n,b[j],t):z);
}
// Exact piecewise-triangle interpolation of the loft's side wall. The
// glass, trim and mullions sit outside the real triangles, even around
// the nonplanar tapered bow. Never let the white wall pierce a window.
const cabinSide=(z,t,s,offset=0)=>{
 let i=1;while(i<CABIN.length-1&&z>CABIN[i][0])i++;const a=CABIN[i-1],b=CABIN[i],f=clamp((z-a[0])/(b[0]-a[0]),0,1);
 const coef=(t>=f)?[1-t,t-f,f,0]:[1-f,0,t,f-t],x=coef[0]*a[1]+coef[1]*a[2]+coef[2]*b[2]+coef[3]*b[1],y=coef[0]*a[3]+coef[1]*a[4]+coef[2]*b[4]+coef[3]*b[3];return[s*(x+offset),y,z];
};
function cabinGeometry(){
 const quads=[];
 for(let i=1;i<CABIN.length;i++){
  const [z,a,b,y,yy]=CABIN[i-1],[zz,aa,bb,Y,YY]=CABIN[i];for(const side of [-1,1]){
   quads.push({p:[[side*a,y,z],[side*b,yy,z],[side*bb,YY,zz],[side*aa,Y,zz]],normal:[side,.15,0]});
  }
  quads.push({p:[[-b,yy,z],[b,yy,z],[bb,YY,zz],[-bb,YY,zz]],normal:[0,1,0]});
 }
 for(const [r,side] of [[CABIN[0],-1],[CABIN.at(-1),1]]){const [z,a,b,y,yy]=r;quads.push({p:[[-a,y,z],[a,y,z],[b,yy,z],[-b,yy,z]],normal:[0,0,side]})}
 return quadGeo(quads);
}
function sideRibbon(z0,z1,t0,t1,s,offset=.025){
 const pos=[],uv=[],idx=[];
 const clip=(poly,sign)=>{
  const out=[];for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],da=(a[1]-a[0])*sign,db=(b[1]-b[0])*sign;
   if(da>=-1.e-8)out.push(a);if((da<0&&db>0)||(da>0&&db<0)){const t=da/(da-db);out.push([lerp(a[0],b[0],t),lerp(a[1],b[1],t)]);}
  }return out;
 };
 for(let i=1;i<CABIN.length;i++){
  const a=CABIN[i-1][0],b=CABIN[i][0],lo=Math.max(a,z0),hi=Math.min(b,z1);if(hi-lo<1e-6)continue;
  const l=(lo-a)/(b-a),h=(hi-a)/(b-a),rectangle=[[l,t0],[l,t1],[h,t1],[h,t0]];
  for(const sign of [1,-1]){
   const poly=clip(rectangle,sign);if(poly.length<3)continue;const k=pos.length/3;
   const pp=poly.map(([f,t])=>cabinSide(lerp(a,b,f),t,s,offset));
   pp.forEach(p=>{pos.push(...p);uv.push(p[2],p[1]);});
   for(let j=1;j<pp.length-1;j++){
    const u=V(...pp[j]).sub(V(...pp[0])),v=V(...pp[j+1]).sub(V(...pp[0])),n=u.cross(v);if(n.lengthSq()<1.e-15)continue;
    if(n.x*s>0)idx.push(k,k+j,k+j+1);else idx.push(k,k+j+1,k+j);
   }
  }
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(idx);g.computeVertexNormals();return g;
}
function buildYacht(materials,high){
 const root=new T.Group();root.name=high?'Yacht near detailed LOD':'Yacht distant LOD';
 const batch=new Map();
 const put=(geo,key,position=null,quaternion=null,scale=null)=>{
  if(!geo)return;let g=geo;if(position||quaternion||scale)g.applyMatrix4(new T.Matrix4().compose(position||V(0,0,0),quaternion||new T.Quaternion(),scale||V(1,1,1)));
  if(g.index){g=g.toNonIndexed();geo.dispose()}const list=batch.get(key)||[];list.push(g);batch.set(key,list);
 };
 const rz=(w,h,d,x,y,z,key='white',r=.06)=>put(new RoundedBoxGeometry(w,h,d,1,Math.min(r,w*.45,h*.45,d*.45)),key,V(x,y,z));
 const box=(w,h,d,x,y,z,key='white')=>put(new T.BoxGeometry(w,h,d),key,V(x,y,z));
 const ball=(r,x,y,z,key='chrome',s=V(1,1,1))=>put(new T.SphereGeometry(r,high?10:7,high?6:4),key,V(x,y,z),null,s);
 const pipe=(a,b,r,key='chrome')=>{
  const p=V(...a),q=V(...b),v=q.clone().sub(p),len=v.length();if(len<.001)return;
  const rot=new T.Quaternion().setFromUnitVectors(V(0,1,0),v.clone().normalize());put(new T.CylinderGeometry(r,r,len,high?8:5,1,true),key,p.add(q).multiplyScalar(.5),rot);
 };
 const rail=(points,r=.024,key='chrome')=>{
  const curve=new T.CatmullRomCurve3(points.map(p=>V(...p)),false,'centripetal');
  put(new T.TubeGeometry(curve,Math.max(6,points.length*(high?3:1)),r,high?7:5,false),key);
 };
 const rows=smoothHull(high);
 for(const s of [-1,1]){
  put(hullBand(rows,0,3,s),'lowerHull');put(hullBand(rows,3,4,s),'bootStripe');put(hullBand(rows,4,5,s),'white');
 }
 put(capGeometry(HULL[0],-1),'white');put(capGeometry(HULL.at(-1),1),'lowerHull');
 put(deckGeo(rows,0,.009),'white');
 // Teak bow and stern cockpit: samples follow the actual sheer rather than
 // a floating flat rectangle. Dedicated planked cockpit and swim platform.
 const deckRows=(z0,z1)=>[sectionAt(z0),...rows.filter(r=>r[0]>z0&&r[0]<z1),sectionAt(z1)];
 put(deckGeo(deckRows(-6.8,-3.65),.26,.021),'teak');
 put(deckGeo(deckRows(3.61,6.85),.22,.021),'teak');
 for(const s of [-1,1]){
  const sideQuads=[];for(let i=1;i<rows.length;i++){const [a,w,,y]=rows[i-1],[b,ww,,Y]=rows[i];if(a< -3.9||b>4.0)continue;
   sideQuads.push({p:[[s*(w-.31),y+.021,a],[s*(w-.08),y+.021,a],[s*(ww-.08),Y+.021,b],[s*(ww-.31),Y+.021,b]],normal:[0,1,0]});}
  put(quadGeo(sideQuads),'teak');
 }
 // Long flowing angular cabin with wraparound panoramic glass, hardtop and
 // rake. The window ribbons hug the actual surfaces and do not z-fight.
 put(cabinGeometry(),'white');
 for(const side of [-1,1]){
  put(sideRibbon(-3.38,3.43,.37,.90,side),'glass');
  put(sideRibbon(-3.38,3.43,.32,.375,side,.028),'darkTrim');put(sideRibbon(-3.38,3.43,.90,.97,side,.024),'darkTrim');
  for(const z of (high?[-2.63,-1.02,.91,2.49]:[-1.05,1.2]))pipe(cabinSide(z,.36,side,.035),cabinSide(z,.91,side,.035),.026,'white');
  if(high)put(sideRibbon(-2.4,2.81,.39,.435,side,.035),'cabinGlow');
 }
 // Raked forward glazing lies on the two actual tapered front loft strips.
 const windshield=[];
 for(const zRange of [[-3.82,-3.26],[-3.26,-2.73]]){
  const [a,b]=zRange,pa=cabinAt(a),pb=cabinAt(b),sa=pa[2]-.09,sb=pb[2]-.09;
  // Flush dark skylight/windscreen on sharply inclined cabin roof front.
  windshield.push({p:[[-sa,pa[4]+.019,a],[sa,pa[4]+.019,a],[sb,pb[4]+.019,b],[-sb,pb[4]+.019,b]],normal:[0,1,-.6]});
  pipe([0,pa[4]+.032,a],[0,pb[4]+.032,b],.025,'darkTrim');
 }put(quadGeo(windshield),'glass');
 // Cabin roof deck and flybridge, sleek tapered white deck edge.
 rz(2.94,.15,4.74,0,2.88,.05,'white',.075);
 rz(2.72,.045,3.70,0,2.975,.17,'teak',.015);
 const glassFront=[[-1.21,3.02,-1.92],[1.21,3.02,-1.92],[1.09,3.48,-1.61],[-1.09,3.48,-1.61]];
 put(quadGeo([{p:glassFront,normal:[0,.3,-1]}]),'glass');
 for(const s of [-1,1]){
  put(quadGeo([{p:[[s*1.21,3.02,-1.92],[s*1.13,3.48,-1.61],[s*1.17,3.36,-.68],[s*1.26,3.02,-.57]],normal:[s,0,0]}]),'glass');
  pipe([s*1.20,3.02,-1.9],[s*1.09,3.48,-1.61],.028,'chrome');
  pipe([s*1.25,2.98,2.05],[s*1.25,3.35,2.05],.027,'chrome');
 }
 rz(1.08,.42,.65,.61,3.18,-1.12,'white',.09);rz(.91,.10,.36,.61,3.42,-1.15,'darkTrim',.055);rz(.53,.04,.20,.61,3.49,-1.15,'cabinGlow',.012);
 rz(.64,.18,.66,.67,3.14,-.24,'upholstery',.09);rz(.61,.44,.15,.67,3.37,.07,'upholstery',.07);
 rz(1.98,.21,.82,0,3.10,1.26,'upholstery',.095);rz(1.98,.43,.16,0,3.32,1.60,'upholstery',.06);
 rz(.55,.14,.94,-.73,3.33,-.32,'upholstery',.05);rz(.13,.44,.96,-1.06,3.46,-.32,'upholstery',.05);
 // Hardtop canopy on angled structural struts, not a solid tower.
 for(const s of [-1,1]){
  pipe([s*1.21,2.96,.58],[s*1.04,3.93,1.06],.075,'white');pipe([s*1.18,2.97,1.98],[s*1.05,3.94,1.73],.063,'chrome');
 }
 rz(2.64,.16,3.54,0,4.00,.40,'white',.078);rz(2.29,.065,3.19,0,3.91,.40,'darkTrim',.031);
 box(.70,.018,.08,0,3.873,-.23,'warmLight');box(.70,.018,.08,0,3.873,1.47,'warmLight');
 // Radar arch, VHF antenna and small recessed navigation lights.
 rz(.42,.16,.43,0,4.16,.98,'white',.04);pipe([0,4.20,.98],[0,4.50,.84],.085,'white');rz(.92,.11,.16,0,4.53,.84,'white',.05);
 ball(.19,-.59,4.27,.52,'white',V(1,1.17,1));ball(.14,.61,4.24,.52,'white',V(1,1.15,1));
 pipe([.32,4.17,1.10],[.33,5.08,1.18],.013,'chrome');pipe([-.34,4.17,1.11],[-.36,4.96,1.19],.013,'chrome');
 ball(.053,0,4.66,.84,'warmLight');ball(.046,-1.24,3.96,.10,'navRed');ball(.046,1.24,3.96,.10,'navGreen');
 // Bow sunpad and deck anchor details.
 for(const s of [-1,1]){
  rz(.65,.18,1.48,s*.42,1.27,-5.02,'upholstery',.10);rz(.60,.13,.34,s*.42,1.36,-5.54,'upholstery',.065);
  if(high){box(.20,.025,.06,s*.5,1.23,-4.15,'darkTrim');pipe([s*.38,1.34,-6.30],[s*.10,1.40,-7.30],.031,'chrome');}
 }
 rz(.32,.085,.49,0,1.39,-6.80,'chrome',.035);
 // Profile-matched safety railing with stanchions. A low-tier silhouette
 // retains the primary rail, with fewer segments and stanchions.
 for(const s of [-1,1]){
  const points=deckRows(-7.08,-3.89).map(([z,w,,y])=>[s*Math.max(.06,w-.065),y+.53,z]);
  rail(points,.025,'chrome');if(high)rail(points.map(([x,y,z])=>[x,y-.22,z]),.018);
  const postZ=high?[-7.04,-6.48,-5.78,-5.08,-4.42,-3.92]:[-7.04,-5.85,-4.55];
  for(const z of postZ){const [,w,,y]=sectionAt(z);pipe([s*Math.max(.07,w-.065),y,z],[s*Math.max(.07,w-.065),y+.53,z],.021,'chrome');}
  const aft=deckRows(3.67,6.72).map(([z,w,,y])=>[s*(w-.068),y+.52,z]);rail(aft,.027,'chrome');
  for(const z of (high?[3.8,4.5,5.35,6.12,6.7]:[3.8,5.25,6.7])){const [,w,,y]=sectionAt(z);pipe([s*(w-.07),y,z],[s*(w-.07),y+.52,z],.025,'chrome');}
  // Mooring cleats and compact rubber fenders are inside 4.3m envelope.
  for(const z of (high?[-5.8,3.9,6.48]:[-5.8,6.48])){
   const [,w,,y]=sectionAt(z);const x=s*(w-.19);pipe([x-.09,y+.032,z],[x+.09,y+.032,z],.029,'chrome');
   if(z>3){ball(.10,s*(w-.02),.50,z+.04,'lowerHull',V(.82,2.4,.82));}
  }
 }
 // Shaded aft cockpit, sofa and teak dining table, double stair to swim platform.
 rz(2.66,.20,.72,0,1.08,6.00,'upholstery',.095);rz(2.62,.48,.19,0,1.30,6.30,'upholstery',.08);
 for(const s of [-1,1]){
  rz(.54,.19,1.29,s*1.06,1.06,4.96,'upholstery',.075);rz(.12,.51,1.29,s*1.29,1.28,4.96,'upholstery',.055);
 }
 pipe([0,.91,5.10],[0,1.44,5.10],.073,'chrome');rz(1.12,.09,.69,0,1.47,5.10,'teak',.045);
 put(quadGeo([{p:[[-1.04,1.38,3.637],[1.04,1.38,3.637],[.93,2.43,3.637],[-.93,2.43,3.637]],normal:[0,0,1]}]),'glass');pipe([0,1.39,3.656],[0,2.43,3.656],.029,'chrome');
 box(1.63,.065,.034,0,1.43,3.661,'cabinGlow');box(.92,.045,.07,0,2.54,3.64,'warmLight');
 // Curved/swim platform cap and visible stern steps. 8.1m aft extent.
 rz(3.38,.16,.80,0,.30,7.70,'white',.075);rz(3.15,.045,.72,0,.396,7.69,'teak',.02);
 for(const [z,y,d] of [[6.99,.78,.36],[7.19,.62,.34],[7.37,.47,.29]])rz(1.58,.11,d,0,y,z,'teak',.035);
 for(const s of [-1,1]){
  rail([[s*.87,.92,6.68],[s*.87,.85,7.01],[s*.87,.63,7.31]],.029,'chrome');
  rz(.46,.07,.055,s*.79,.62,7.181,'darkTrim',.021);
  if(high)box(.31,.025,.08,s*.81,.39,7.92,'chrome');
 }
 // Original tiny orange accent in the hull's graphic language (no copied mark).
 for(const s of [-1,1]){
  const p=[];for(const z of [3.9,5.0,6.3]){const [,w,,y]=sectionAt(z);p.push([s*(w*.983),y-.14,z]);}rail(p,.031,'accent');
 }
 for(const [key,list] of batch){
  const g=mergeGeometries(list,false);for(const a of list)a.dispose();if(!g)continue;g.computeBoundingBox();g.computeBoundingSphere();
  const m=new T.Mesh(g,materials[key]);m.name='Yacht '+key;m.castShadow=high&&['white','lowerHull','darkTrim'].includes(key);m.receiveShadow=high&&['white','teak','upholstery'].includes(key);root.add(m);
 }
 return root;
}
function materials(){
 const teak=teakTexture(),mat=(name,color,roughness,metalness=0,extra={})=>new T.MeshStandardMaterial({name,color,roughness,metalness,...extra});
 return{white:mat('Pearl white gelcoat','#f2eee2',.30,.16),lowerHull:mat('Deep slate/navy gelcoat','#253f50',.44,.12),bootStripe:mat('Charcoal yacht boot stripe','#122630',.39,.12),
  darkTrim:mat('Anodized dark trim','#182c35',.31,.35),glass:mat('Smoked deep blue yacht glazing','#1b414e',.17,.34),
  chrome:mat('Polished marine grade steel','#b6c9cb',.27,.56),teak:mat('Original oiled teak','#ffffff',.80,0,{map:teak}),
  upholstery:mat('Cream marine upholstery','#dcd0b6',.83,0),cabinGlow:mat('Warm cabin light','#887358',.40,.10,{emissive:'#ffb76c',emissiveIntensity:.13}),
  warmLight:mat('Warm integrated deck light','#f4dbc0',.35,0,{emissive:'#ffd0a1',emissiveIntensity:.32}),navRed:mat('Port navigation light','#b62b28',.4,0,{emissive:'#ff312d',emissiveIntensity:.35}),
  navGreen:mat('Starboard navigation light','#257954',.4,0,{emissive:'#2cff96',emissiveIntensity:.35}),accent:mat('Original copper/orange accent','#e5763d',.50,.14)};
}
export function luxuryYachtBounds({x,z,yaw=0,waterLevel=0,padding=.0}){
 const corners=[];for(const a of [LUXURY_YACHT.minX-padding,LUXURY_YACHT.maxX+padding])for(const b of [LUXURY_YACHT.minZ-padding,LUXURY_YACHT.maxZ+padding]){
  const c=Math.cos(yaw),s=Math.sin(yaw);corners.push([x+a*c+b*s,z-a*s+b*c]);
 }
 return{id:'mansion-moored-luxury-yacht',minX:Math.min(...corners.map(v=>v[0])),maxX:Math.max(...corners.map(v=>v[0])),minZ:Math.min(...corners.map(v=>v[1])),maxZ:Math.max(...corners.map(v=>v[1])),minY:waterLevel+LUXURY_YACHT.minY,maxY:waterLevel+LUXURY_YACHT.maxY};
}
export function createLuxuryYacht({lite=false}={}){
 const group=new T.Group();group.name='Original AIR moored luxury flybridge yacht';group.userData={kind:'luxury-yacht',pilotable:false,footprint:LUXURY_YACHT};
 const mats=materials(),lods=new Map(),stats={};let active=null,closed=false;
 const setTier=tier=>{
  if(closed)return;const key=tier==='low'?'low':'high';if(active===key)return;
  if(!lods.has(key)){const lod=buildYacht(mats,key==='high');group.add(lod);lods.set(key,lod);const count={draws:lod.children.length,triangles:lod.children.reduce((s,o)=>s+(o.geometry.index?.count||o.geometry.attributes.position.count)/3,0)};stats[key]=count;}
  for(const [name,lod] of lods)lod.visible=name===key;active=key;
 };
 setTier(lite?'low':'high');
 return{group,root:group,dimensions:LUXURY_YACHT,stats,setTier,setEnvironment(time){const night=time==='night',dusk=time==='sunset';mats.cabinGlow.emissiveIntensity=night?.95:dusk?.45:.10;mats.warmLight.emissiveIntensity=night?2.0:dusk?.72:.18;mats.navRed.emissiveIntensity=mats.navGreen.emissiveIntensity=night?1.4:dusk?.7:.2;},dispose(){
  if(closed)return;closed=true;group.removeFromParent();for(const lod of lods.values())lod.traverse(o=>{if(o.isMesh)o.geometry.dispose()});for(const m of Object.values(mats)){m.map?.dispose();m.dispose();}group.clear();lods.clear();
 }};
}
