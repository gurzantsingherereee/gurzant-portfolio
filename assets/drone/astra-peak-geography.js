// Original AIR Astra Snow Peak: a physical heightfield and walking trail in the
// existing country. All x/z coordinates are local game metres, never GPS.
// This profile is installed after the surveyed regional roads, rail and airfields.
export const ASTRA_PEAK=Object.freeze({id:'astra-snow-peak',name:'Astra Snow Peak',x:-11004,z:-9800,height:1450,radius:2730,snowline:1050});
export const ASTRA_TRAIL_ANCHOR=Object.freeze({x:-11902.565320665082,z:-6300.0475059382425});
const {x:X,z:Z,height:H,radius:R,snowline:SNOW}=ASTRA_PEAK;
const clamp=t=>Math.max(0,Math.min(1,t)),smooth=t=>{t=clamp(t);return t*t*(3-2*t)},mix=(a,b,t)=>a+(b-a)*t;
const K=4.25,CELL=14,OFFSET=250;
export const astraDistance=(x,z)=>Math.hypot(x-X,z-Z);
const a0=Math.atan2(ASTRA_TRAIL_ANCHOR.z-Z,ASTRA_TRAIL_ANCHOR.x-X);
const angle=r=>a0+K*Math.log((R+OFFSET)/(r+OFFSET));
export const astraTrailPoint=r=>({x:X+r*Math.cos(angle(r)),z:Z+r*Math.sin(angle(r))});
const spiralDistance=(r,a)=>r*Math.abs(Math.atan2(Math.sin(a-angle(r)),Math.cos(a-angle(r))))/Math.hypot(1,K*r/(r+OFFSET));
const edge=astraTrailPoint(R);
function segmentDistance(x,z,a,b){const dx=b.x-a.x,dz=b.z-a.z,t=clamp(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz));return Math.hypot(x-a.x-t*dx,z-a.z-t*dz);}
export function astraTrailDistance(x,z){
 const r=astraDistance(x,z);
 if(r<R)return spiralDistance(r,Math.atan2(z-Z,x-X));
 if(r>R+950)return Infinity;
 return segmentDistance(x,z,ASTRA_TRAIL_ANCHOR,edge);
}
export function astraSnowCover(x,z,y){return astraDistance(x,z)<R?smooth((y-(SNOW-25))/85):0;}
function nearestSpiralPoint(x,z,r){
 let q=r;
 for(let i=0;i<3;i++){
  const t=astraTrailPoint(q),a=angle(q),da=-K/(q+OFFSET),
   dx=Math.cos(a)-q*Math.sin(a)*da,dz=Math.sin(a)+q*Math.cos(a)*da;
  q=Math.max(0,Math.min(R,q-((t.x-x)*dx+(t.z-z)*dz)/(dx*dx+dz*dz)));
 }
 return astraTrailPoint(q);
}
function rawPeak(base,x,z,trail){
 const b=base.heightAt(x,z),r=astraDistance(x,z);
 if(r>=R)return b;
 const a=Math.atan2(z-Z,x-X),t=clamp((r-14)/(R-14)),u=smooth(1-t);
 // Broad irregular ridges and erosion channels are suppressed only near the
 // walking bench. The same 14m physical lattice carries the bench and summit.
 const ridge=1-(.012+.006*Math.cos(5*a+.5+t*2)+.003*Math.sin(8*a+t*4)+
  trail*(.11+.07*Math.cos(5*a+.5+t*2)+.025*Math.sin(8*a+t*4)))*Math.sin(Math.PI*t)**2;
 return b+(H-b)*Math.min(1,u*ridge);
}
export function astraPeakVertex(base,x,z){
 const r=astraDistance(x,z);
 if(r>=R)return base.heightAt(x,z);
 if(r<14)return H;
 const a=Math.atan2(z-Z,x-X),d=spiralDistance(r,a),u=rawPeak(base,x,z,smooth((d-35)/110));
 if(d>45)return u;
 const c=nearestSpiralPoint(x,z,r),dist=Math.hypot(c.x-x,c.z-z),
  w=(1-smooth((dist-20)/25))*smooth((R-r)/60);
 return mix(u,rawPeak(base,c.x,c.z,0),w);
}
function blendTriangles(a,b,c,d,u,v){return u+v<=1?a+(b-a)*u+(c-a)*v:d+(c-d)*(1-u)+(b-d)*(1-v);}
export function createAstraPeakHeight(base){
 if(!base?.heightAt)throw new TypeError('actual base terrain required');
 const vertices=new Map(),vertex=(x,z)=>{const k=x+':'+z;if(vertices.has(k))return vertices.get(k);const h=astraPeakVertex(base,x,z);if(vertices.size>=12000)vertices.clear();vertices.set(k,h);return h;};
 function heightAt(x,z){
  if(astraDistance(x,z)>R+20)return base.heightAt(x,z);
  const x0=Math.floor(x/CELL)*CELL,z0=Math.floor(z/CELL)*CELL,u=(x-x0)/CELL,v=(z-z0)/CELL;
  const a=vertex(x0,z0);
  if(u===0&&v===0)return a;
  return blendTriangles(a,vertex(x0+CELL,z0),vertex(x0,z0+CELL),vertex(x0+CELL,z0+CELL),u,v);
 }
 return{heightAt,clear:()=>vertices.clear()};
}
function triangleY(x,z,a,b,c){
 const ux=b.x-a.x,uz=b.z-a.z,vx=c.x-a.x,vz=c.z-a.z,d=ux*vz-uz*vx;
 if(Math.abs(d)<1e-9)return null;
 const px=x-a.x,pz=z-a.z,u=(px*vz-pz*vx)/d,v=(ux*pz-uz*px)/d;
 return u>=-1e-6&&v>=-1e-6&&u+v<=1.000001?a.y+u*(b.y-a.y)+v*(c.y-a.y):null;
}
export function planAstraShoulder(base,westRoad,{reserve=()=>false,airfieldNear=()=>false}={}){
 if(!westRoad?.sections?.length||!westRoad.sample)return null;
 const tie=westRoad.sections.reduce((a,b)=>Math.hypot(b.x-ASTRA_TRAIL_ANCHOR.x,b.z-ASTRA_TRAIL_ANCHOR.z)<Math.hypot(a.x-ASTRA_TRAIL_ANCHOR.x,a.z-ASTRA_TRAIL_ANCHOR.z)?b:a);
 if(Math.hypot(tie.x-ASTRA_TRAIL_ANCHOR.x,tie.z-ASTRA_TRAIL_ANCHOR.z)>.1)return null;
 const start=astraDistance(tie.left.x,tie.left.z)<astraDistance(tie.right.x,tie.right.z)?tie.left:tie.right;
 const length=4.5,width=3,n=9,tangent={x:tie.dx,z:tie.dz},outward={x:(start.x-tie.x)/Math.hypot(start.x-tie.x,start.z-tie.z),z:(start.z-tie.z)/Math.hypot(start.x-tie.x,start.z-tie.z)};
 const pt=(s,o)=>({x:start.x+outward.x*s+tangent.x*o,z:start.z+outward.z*s+tangent.z*o});
 const rows=[],triangles=[],centerline=[];
 for(let i=0;i<=n;i++){
  const s=length*i/n,row=[];
  for(const o of [-width/2,0,width/2]){
   const a=pt(0,o),b=pt(length,o),q=pt(s,o),road=westRoad.sample(a.x-outward.x*.025,a.z-outward.z*.025),ground=base.heightAt(b.x,b.z);
   if(!road||!Number.isFinite(ground)||base.waterAt(q.x,q.z,.1)||reserve(q.x,q.z,.1)||airfieldNear(q.x,q.z,.1))return null;
   const y=mix(road.y,ground,i/n);
   if(i>0&&(westRoad.sample(q.x,q.z)||y<base.heightAt(q.x,q.z)-.015))return null;
   row.push({...q,y});
  }
  rows.push(row);centerline.push(row[1]);
 }
 let maxGrade=0;
 for(let i=1;i<rows.length;i++)for(let j=0;j<3;j++)maxGrade=Math.max(maxGrade,Math.abs(rows[i][j].y-rows[i-1][j].y)/(length/n));
 if(maxGrade>.17)return null;
 for(let i=1;i<rows.length;i++)for(let j=0;j<2;j++){const a=rows[i-1][j],b=rows[i-1][j+1],c=rows[i][j],d=rows[i][j+1];triangles.push([a,c,b],[b,c,d]);}
 const sample=(x,z)=>{if(Math.hypot(x-start.x,z-start.z)>length+width)return null;let y=-Infinity;for(const t of triangles){const q=triangleY(x,z,...t);if(q!==null)y=Math.max(y,q);}return Number.isFinite(y)?{y,kind:'sidewalk',material:'gravel',route:'astra-walking-ramp'}:null;};
 return {start:centerline[0],end:centerline.at(-1),tie,rows,triangles,centerline,sample,maxGrade,length,width};
}
export function createAstraPeakProfile(base,{shoulder=null}={}){
 const terrain=createAstraPeakHeight(base),heightAt=terrain.heightAt,oldSurface=base.surfaceAt,oldGround=base.groundMaterialAt,oldFlight=base.placeFlight;
 const peak=(x,z)=>astraDistance(x,z)<R;
 function surfaceAt(x,z,opts={}){
  const old=oldSurface?.(x,z,opts),ramp=shoulder?.sample(x,z);
  if(ramp&&(!old||old.kind==='ground'||ramp.y>=old.y)&&(!Number.isFinite(opts.priorY)||Math.abs(opts.priorY-ramp.y)<.75))return ramp;
  if(astraDistance(x,z)>R+20)return old;
  if(old&&old.kind!=='ground')return old;
  if(base.waterAt(x,z,opts.radius??.34))return null;
  return old?{...old,y:heightAt(x,z)}:{kind:'ground',y:heightAt(x,z)};
 }
 return {...base,heightAt,surfaceAt,astraPeak:true,
  continentSample(x,z){const old=base.continentSample(x,z);if(astraDistance(x,z)>R+20)return old;const h=heightAt(x,z);return {...old,height:h,biome:h-old.height>35?'mountain':old.biome,astraSnow:astraSnowCover(x,z,h),astraRelief:h-old.height};},
  naturalHeightAt(x,z){return astraDistance(x,z)>R+20?(base.naturalHeightAt?.(x,z)??base.heightAt(x,z)):heightAt(x,z);},
  groundMaterialAt(x,z){const h=peak(x,z)?heightAt(x,z):0;if(shoulder?.sample(x,z))return 'gravel';if(astraSnowCover(x,z,h)>.35)return 'snow';if(peak(x,z)&&astraTrailDistance(x,z)<2)return 'gravel';return oldGround?.(x,z);},
  placeFlight(s,clearance=2.6){const q=oldFlight?.(s,clearance)??s;if(astraDistance(s.x,s.z)>R+20&&!shoulder?.sample(s.x,s.z))return q;const y=Math.max(q.y,heightAt(s.x,s.z)+clearance,(shoulder?.sample(s.x,s.z)?.y??-Infinity)+clearance);return {...q,y,height:Math.max(s.height??y,y)};},
  astraVegetationBlocked(x,z,r=0){return astraTrailDistance(x,z)<2.2+r||(peak(x,z)&&astraSnowCover(x,z,heightAt(x,z))>.03);},
  clearContinentCache(){base.clearContinentCache?.();terrain.clear();}
 };
}
export function astraMapTrail(heightAt,shoulder){
 const points=[shoulder.start,shoulder.end,edge].map(p=>({...p,y:p.y??heightAt(p.x,p.z)}));
 for(let r=R-5;r>=0;r-=5){const p=astraTrailPoint(r);points.push({...p,y:heightAt(p.x,p.z)});}
 return points;
}


// Small vector relief overlay from the same actual finalized heightfield.
// It is cartographic only; never a second collision surface or map.
export function astraMapContours(heightAt){
 const colors=[[250,'#71856e'],[500,'#899289'],[800,'#a5aba3'],[1050,'#aebfc6'],[1280,'#d5e2e6'],[1410,'#f0f7fa']];
 return colors.map(([height,color])=>{
  const points=[];
  for(let i=0;i<72;i++){
   const a=i*Math.PI*2/72,dx=Math.cos(a),dz=Math.sin(a);let lo=0,hi=R;
   for(let j=0;j<11;j++){const r=(lo+hi)/2;if(heightAt(X+dx*r,Z+dz*r)>=height)lo=r;else hi=r;}
   points.push({x:X+dx*lo,z:Z+dz*lo});
  }
  return {height,color,points};
 });
}
