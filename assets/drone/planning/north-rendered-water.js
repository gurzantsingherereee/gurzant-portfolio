import * as T from 'three';
import {NORTH_REACH_BOUNDS,northReachSide,inNorthReach,riverLevel,upperAlong,upperAcross,UPPER_SECTIONS,upperLevelAt,northRiverLevel} from './organic-geography-v3.js';
import {excludeUpperTributary} from './north-tributary-water.js';
export const NORTH_WATER_Y=Math.fround(riverLevel(-420)-.012);
const SIZE=12,EPS=1e-7,CLIP_SECTIONS=[...UPPER_SECTIONS,[76,1]];
const key=(u,v)=>u+':'+v;
function clipped(poly,signed){
 const result=[];
 for(let i=0,j=poly.length-1;i<poly.length;j=i++){
  const a=poly[j],b=poly[i],da=signed(a),db=signed(b),ia=da>=0,ib=db>=0;
  if(ia!==ib){const t=da/(da-db);result.push([a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t,a[2]+(b[2]-a[2])*t]);}
  if(ib)result.push(b);
 }
 return result;
}
const side=(a,b,x,z)=>(b[0]-a[0])*(z-a[2])-(b[2]-a[2])*(x-a[0]);
function edgeDistance2(a,b,x,z){
 const dx=b[0]-a[0],dz=b[2]-a[2],d2=dx*dx+dz*dz;
 const t=d2?Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[2])*dz)/d2)):0;
 return (x-a[0]-t*dx)**2+(z-a[2]-t*dz)**2;
}
function touches(t,x,z,radius){
 const [a,b,c]=t,ab=side(a,b,x,z),bc=side(b,c,x,z),ca=side(c,a,x,z);
 if((ab>=-EPS&&bc>=-EPS&&ca>=-EPS)||(ab<=EPS&&bc<=EPS&&ca<=EPS))return true;
 return radius>0&&Math.min(edgeDistance2(a,b,x,z),edgeDistance2(b,c,x,z),edgeDistance2(c,a,x,z))<=(radius+EPS)**2;
}
export function createNorthRenderedWater(ground,{partition=false}={}){
 const a=ground.geometry.attributes.position.array,ii=ground.geometry.index.array,b=NORTH_REACH_BOUNDS,positions=[],uv=[],buckets=new Map();
 const emit=(p,q,r)=>{
  // Actual float quantization matches GPU geometry and collision index.
  const t=[p,q,r].map(v=>[Math.fround(v[0]),Math.fround(northRiverLevel(v[0],v[2])-.012),Math.fround(v[2])]);
  const [v,w,u]=t,n=side(v,w,u[0],u[2]);if(Math.abs(n)<1e-9)return;
  if(n>0)[t[1],t[2]]=[t[2],t[1]];
  for(const v of t){positions.push(...v);uv.push(v[0]*.12,v[2]*.12);}
  const xx=t.map(v=>v[0]),zz=t.map(v=>v[2]);
  for(let i=Math.floor(Math.min(...xx)/SIZE);i<=Math.floor(Math.max(...xx)/SIZE);i++)for(let j=Math.floor(Math.min(...zz)/SIZE);j<=Math.floor(Math.max(...zz)/SIZE);j++){
   const k=key(i,j),arr=buckets.get(k)||[];arr.push(t);buckets.set(k,arr);
  }
 };
 for(let i=0;i<ii.length;i+=3){
  const p=ii[i]*3,q=ii[i+1]*3,r=ii[i+2]*3;
  if(Math.min(a[p],a[q],a[r])>b.maxX||Math.max(a[p],a[q],a[r])<b.minX||Math.min(a[p+2],a[q+2],a[r+2])>b.maxZ||Math.max(a[p+2],a[q+2],a[r+2])<b.minZ)continue;
  let poly=[p,q,r].map(k=>[a[k],a[k+1],a[k+2]]);

  for(const f of [v=>v[0]-b.minX,v=>b.maxX-v[0],v=>v[2]-b.minZ,v=>b.maxZ-v[2],v=>northReachSide(v[0],v[2])]){poly=clipped(poly,f);if(poly.length<3)break;}
  if(poly.length<3)continue;
  const S=v=>upperAlong(v[0],v[2]),W=v=>upperAcross(v[0],v[2]);
  const lower=clipped(clipped(poly,v=>14-S(v)),v=>NORTH_WATER_Y-v[1]);
  for(const piece of excludeUpperTributary(lower))for(let k=1;k+1<piece.length;k++)emit(piece[0],piece[k],piece[k+1]);
  for(let j=3;j<CLIP_SECTIONS.length;j++){
   const [s0,w0]=CLIP_SECTIONS[j-1],[s1,w1]=CLIP_SECTIONS[j],width=v=>6+w0+(w1-w0)*(S(v)-s0)/(s1-s0);
   let q=poly;
   // Each trapezoid is convex; split also at both vertical grade break stations.
   for(const f of [v=>S(v)-s0,v=>s1-S(v),v=>width(v)-W(v),v=>width(v)+W(v),v=>upperLevelAt(S(v))-.012-v[1]]){q=clipped(q,f);if(q.length<3)break;}
   for(let k=1;k+1<q.length;k++)emit(q[0],q[k],q[k+1]);
  }

 }
 // Keep the two flat surfaces individually eligible for the existing
 // planar reflection system. The connected inclined surface never uses a
 // false horizontal reflection plane. All partitions share exact vertices.
 function makeGeometry(p,u){
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
  geo.setAttribute('uv',new T.Float32BufferAttribute(u,2));
  geo.computeVertexNormals();geo.computeBoundingSphere();return geo;
 }
 let geometry=null,surfaces=null;
 if(partition){
  const bins=Array.from({length:3},()=>({p:[],u:[]}));
  for(let i=0;i<positions.length;i+=9){
   const y=[positions[i+1],positions[i+4],positions[i+7]],flat=Math.max(...y)-Math.min(...y)<1e-5;
   const k=flat?(Math.abs(y[0]-NORTH_WATER_Y)<1e-5?0:2):1;
   bins[k].p.push(...positions.slice(i,i+9));bins[k].u.push(...uv.slice(i/3*2,i/3*2+6));
  }
  surfaces=bins.map(b=>makeGeometry(b.p,b.u));
 }else geometry=makeGeometry(positions,uv);
 function wetAt(x,z,radius=0){
  if(!inNorthReach(x,z,radius))return false;
  for(let u=Math.floor((x-radius)/SIZE);u<=Math.floor((x+radius)/SIZE);u++)for(let v=Math.floor((z-radius)/SIZE);v<=Math.floor((z+radius)/SIZE);v++){
   for(const tri of buckets.get(key(u,v))||[])if(touches(tri,x,z,radius))return true;
  }
  return false;
 }
 return {geometry,surfaces,wetAt,triangles:positions.length/9};
}
