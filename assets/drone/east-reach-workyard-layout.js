// A real, surveyed inland works quarter linked to two existing village streets.
import {BAZAAR_PROP_EXTENTS,bazaarPropEnvelope} from './bazaar/layout.js';
export const EAST_WORKYARD=Object.freeze({id:'east-reach-workyard',name:'East Reach Works Quarter',x:76288,z:-22845,minX:76170,maxX:76405,minZ:-22908,maxZ:-22770,regionType:'urban'});
const S=EAST_WORKYARD,H=3.6,W=1.65,C=12,X=[76182,76248,76328,76392],Z=[-22905,-22784],JOIN=-22932.4;
const clamp=t=>Math.max(0,Math.min(1,t)),mix=(a,b,t)=>a+(b-a)*t,smooth=t=>{t=clamp(t);return t*t*(3-2*t)},hit=(b,x,z,r=0)=>x>=b.minX-r&&x<=b.maxX+r&&z>=b.minZ-r&&z<=b.maxZ+r;
const overlap=(a,b,r=0)=>a.minX<b.maxX+r&&a.maxX>b.minX-r&&a.minZ<b.maxZ+r&&a.maxZ>b.minZ-r,key=(x,z)=>Math.floor(x/C)+':'+Math.floor(z/C);
const kit=[['House_2',4.545,7.86,3.425,5.13033],['House_3',4.545,10.51,3.425,5.13033],['House_Studio',4.485,7.57,3.38,4.10],['House_Cafe',4.485,7.47,3.38,4.15],['House_Dhaba',4.485,7.25,3.38,5.04],['House_Rooftop',4.485,7.47,3.38,4.24]];
const labels=['Workers’ café','Cycle & tool repair','Local provisions','Tea house','Textile studio','Machine spares','Bakery','Workshop supplies'];
function triY(x,z,a,b,c){const u=b.x-a.x,v=b.z-a.z,s=c.x-a.x,t=c.z-a.z,det=u*t-v*s;if(Math.abs(det)<1e-10)return null;const m=((x-a.x)*t-(z-a.z)*s)/det,n=(u*(z-a.z)-v*(x-a.x))/det;return m>=-1e-8&&n>=-1e-8&&m+n<=1.00000001?a.y+m*(b.y-a.y)+n*(c.y-a.y):null;}
export function planEastWorkyard(base,village,{railReserve=()=>false,airfieldReserve=()=>false,oldSolids=[],debug=[]}={}){
 const fail=(reason,data={})=>{debug.push({reason,...data});return null;};
 if(!base?.heightAt||!village?.sample||!village?.grade)return null;
 const dry=(x,z,r=.25)=>Number.isFinite(base.heightAt(x,z))&&!base.waterAt(x,z,r)&&!railReserve(x,z,r)&&!airfieldReserve(x,z,r)&&!oldSolids.some(b=>hit(b,x,z,r));
 let probes=0,min=Infinity,max=-Infinity;for(let x=S.minX;x<=S.maxX;x+=2.5)for(let z=S.minZ;z<=S.maxZ;z+=2.5){const y=base.heightAt(x,z);min=Math.min(min,y);max=Math.max(max,y);probes++;if(!dry(x,z,2)||base.roadAt?.(x,z)||base.capitalDevelopmentNear?.(x,z,2))return fail('parcel reserve',{x,z});}
 if(max-min>2.5)return fail('parcel elevation',{min,max});
 const parts={road:[],walk:[],paint:[],fascia:[],yard:[],garden:[]},bins=new Map(),paths=[],segs=[],footways=[],walkerPaths=[],homes=[],props=[],archProps=[],solids=[],workshops=[],trucks=[],shades=[];
 const grade=(x,z)=>base.heightAt(x,z)+.43,point=(x,z,r=0)=>({x,z,y:grade(x,z)+r});
 function add(k,t){parts[k].push(t);if(k!=='road'&&k!=='walk')return;for(let i=Math.floor(Math.min(...t.map(q=>q.x))/C);i<=Math.floor(Math.max(...t.map(q=>q.x))/C);i++)for(let j=Math.floor(Math.min(...t.map(q=>q.z))/C);j<=Math.floor(Math.max(...t.map(q=>q.z))/C);j++){const k0=i+':'+j;if(!bins.has(k0))bins.set(k0,[]);bins.get(k0).push({k,t});}}
 const quad=(k,a,b,c,d)=>{add(k,[a,c,b]);add(k,[b,c,d]);};
 function rect(x,z,A,B,r,k,step=2){if(A<=x||B<=z)return;for(let a=x;a<A-1e-7;a+=step)for(let b=z;b<B-1e-7;b+=step){const aa=Math.min(A,a+step),bb=Math.min(B,b+step);quad(k,point(a,b,r),point(aa,b,r),point(a,bb,r),point(aa,bb,r));}}
 function sample(x,z){let best=null;for(const{k,t}of bins.get(key(x,z))||[]){const y=triY(x,z,...t);if(y!==null&&(!best||y>best.y))best={y,kind:k==='road'?'road':'sidewalk',material:k==='road'?'asphalt':'paving',route:S.id};}return best;}
 function path(a,b,id){const len=Math.hypot(b.x-a.x,b.z-a.z),n=Math.ceil(len/1.8),out=Array.from({length:n+1},(_,i)=>{const t=i/n,x=mix(a.x,b.x,t),z=mix(a.z,b.z,t);return{x,z,y:sample(x,z)?.y??village.sample(x,z)?.y??grade(x,z),d:t*len}});out.id=id;paths.push(out);segs.push([a,b]);return out;}
 const roadNear=(x,z,r=0)=>hit(S,x,z,r+35)&&segs.some(([a,b])=>{const dx=b.x-a.x,dz=b.z-a.z,l=dx*dx+dz*dz,t=clamp(((x-a.x)*dx+(z-a.z)*dz)/l);return Math.hypot(x-a.x-t*dx,z-a.z-t*dz)<=H+W+r;});
 const developmentNear=(x,z,r=0)=>hit(S,x,z,r)||roadNear(x,z,r+3);
 for(const z of Z)for(let i=1;i<X.length;i++){const a=X[i-1],b=X[i];rect(a+H,z-H,b-H,z+H,0,'road');for(const s of[-1,1]){rect(a+H+W,z+Math.min(s*H,s*(H+W)),b-H-W,z+Math.max(s*H,s*(H+W)),.10,'walk');rect(a+H,z+s*3.25-.045,b-H,z+s*3.25+.045,.014,'paint');}for(let x=a+7;x<b-7;x+=7)rect(x,z-.055,x+2.8,z+.055,.014,'paint');path(point(a,z),point(b,z),'works-h-'+z+':'+i);}
 for(const x of X){rect(x-H,Z[0]+H,x+H,Z[1]-H,0,'road');for(const s of[-1,1]){const a=x+Math.min(s*H,s*(H+W)),b=x+Math.max(s*H,s*(H+W)),loading=(x===X[0]||x===X[2])&&s===1||(x===X[1]||x===X[3])&&s===-1;if(loading){rect(a,Z[0]+H+W,b,-22839.55,.10,'walk');rect(a,-22815.4,b,Z[1]-H-W,.10,'walk');}else rect(a,Z[0]+H+W,b,Z[1]-H-W,.10,'walk');}for(let z=Z[0]+7;z<Z[1]-7;z+=7)rect(x-.055,z,x+.055,z+2.8,.014,'paint');path(point(x,Z[0]),point(x,Z[1]),'works-v-'+x);}
 for(const x of X)for(const z of Z){rect(x-H,z-H,x+H,z+H,0,'road');for(const sx of[-1,1])for(const sz of[-1,1])rect(x+Math.min(sx*H,sx*(H+W)),z+Math.min(sz*H,sz*(H+W)),x+Math.max(sx*H,sx*(H+W)),z+Math.max(sz*H,sz*(H+W)),.10,'walk');}
 const joins=[];let maxApproachGrade=0,minApproachClear=Infinity;
 for(const x of [76248,76328]){
  const end=Z[0]-H,old=village.sample(x,JOIN);if(old?.kind!=='road')return fail('existing road edge',{x,old});
  const ramp=(u,z,r=0)=>({x:u,z,y:mix(village.grade(u,z),grade(u,z),smooth((z-JOIN)/(end-JOIN)))+r});
  const steps=Math.ceil((end-JOIN)/.55);for(let i=0;i<steps;i++){const z=mix(JOIN,end,i/steps),zz=mix(JOIN,end,(i+1)/steps),a=ramp(x-H,z),b=ramp(x+H,z),c=ramp(x-H,zz),d=ramp(x+H,zz);for(const q of[a,b,c,d]){probes++;if(!dry(q.x,q.z,.04))return fail('approach reserve',q);minApproachClear=Math.min(minApproachClear,q.y-base.heightAt(q.x,q.z));}maxApproachGrade=Math.max(maxApproachGrade,Math.abs(c.y-a.y)/(zz-z),Math.abs(d.y-b.y)/(zz-z));quad('road',a,b,c,d);}
  const sidewalkStart=-22930.75,sidewalkEnd=Z[0]-H-W;
  for(const side of[-1,1]){const lo=x+Math.min(side*H,side*(H+W)),hi=x+Math.max(side*H,side*(H+W));if(village.sample((lo+hi)/2,sidewalkStart)?.kind!=='sidewalk')return fail('old sidewalk edge',{x,side});const n=Math.ceil((sidewalkEnd-sidewalkStart)/.55);for(let i=0;i<n;i++){const a=mix(sidewalkStart,sidewalkEnd,i/n),b=mix(sidewalkStart,sidewalkEnd,(i+1)/n);quad('walk',ramp(lo,a,.10),ramp(hi,a,.10),ramp(lo,b,.10),ramp(hi,b,.10));}}
  path({x,z:-22936},{x,z:Z[0]},'works-village-link-'+x);joins.push({x,z:JOIN,y:old.y});
 }
 if(maxApproachGrade>.085||minApproachClear<.045)return fail('approach grade or clearance',{maxApproachGrade,minApproachClear});
 for(const [a,b,cx,id,name,roof] of [[X[0],X[1],76215,'toolworks','EAST REACH TOOL WORKS','saw'],[X[2],X[3],76360,'textileworks','REGIONAL TEXTILE WORKS','gable']]){
  const z=-22850,w=34,d=20,h=5.6,heights=[cx-w/2,cx,cx+w/2].flatMap(x=>[z-d/2,z,z+d/2].map(p=>base.heightAt(x,p))),y=Math.max(...heights)+.18,p={id:'works-'+id,name,x:cx,z,w,d,h,y,min:Math.min(...heights),roof};
  const bound={id:p.id,kind:'industrial-building',minX:cx-w/2-.4,maxX:cx+w/2+.4,minZ:z-d/2-.4,maxZ:z+d/2+.4,minY:p.min-.17,maxY:y+h+2.35};
  for(let x=bound.minX;x<=bound.maxX;x+=1.5)for(let zz=bound.minZ;zz<=bound.maxZ;zz+=1.5)if(!dry(x,zz,.4)||sample(x,zz)||roadNear(x,zz,.4))return fail('workshop reserve',{x,z:zz});
  workshops.push(p);solids.push(bound);const count=roof==='saw'?4:3;for(let j=0;j<count;j++){const x=cx+(j-(count-1)/2)*(roof==='saw'?9:10);solids.push({id:p.id+'-canopy-'+j,kind:'industrial-canopy',minX:x-2.1,maxX:x+2.1,minZ:z+d/2,maxZ:z+d/2+2.05,minY:y+3.75,maxY:y+3.91});}
  // The courtyard edges terminate on the existing internal carriageway
  // edges; a continuous lane at z=-22819 remains clear of parked trucks.
  rect(a+H,-22839.55,b-H,-22815.4,0,'road');path(point(a,-22819),point(b,-22819),'works-loading-link-'+id);
  for(const x of[cx-8,cx+8]){const z=-22830,q=sample(x,z);if(q?.kind!=='road')return fail('loading bay floor',{x,z});trucks.push({x,z,y:q.y});solids.push({id:'works-truck-'+x,kind:'parked-truck',minX:x-1.3,maxX:x+1.3,minZ:z-4.1,maxZ:z+4.1,minY:q.y,maxY:q.y+3.6});}
 }
 const safe=(b,r=.35)=>{if(solids.some(q=>overlap(q,b,r)))return false;for(let x=b.minX-r;x<=b.maxX+r+.01;x+=.5)for(let z=b.minZ-r;z<=b.maxZ+r+.01;z+=.5)if(!hit(S,x,z)||!dry(x,z,.4)||sample(x,z)||roadNear(x,z,.15)||base.roadAt?.(x,z)||base.capitalDevelopmentNear?.(x,z,.5))return false;return true;};
 function walk(a,b,w,id){const len=Math.hypot(b.x-a.x,b.z-a.z),n=Math.ceil(len/.6),dx=(b.x-a.x)/len,dz=(b.z-a.z)/len;for(let i=0;i<n;i++){const at=(t,o)=>({x:mix(a.x,b.x,t)+dz*o,z:mix(a.z,b.z,t)-dx*o,y:mix(a.y,b.y,t)});quad('walk',at(i/n,-w/2),at(i/n,w/2),at((i+1)/n,-w/2),at((i+1)/n,w/2));}footways.push({id,points:[a,b],width:w});}
 let shops=0;
 for(const z of[-22890,-22800])for(const x of [76197,76214,76232,76265,76311,76344,76360,76378]){
  const i=homes.length,[model,w0,h,b0,f0]=kit[i%kit.length],scale=.78+(i%4)*.065,w=w0*scale,back=b0*scale,front=f0*scale,face=z===-22890?-1:1,yaw=face>0?0:Math.PI,y=base.heightAt(x,z)+.33,id='works-home-'+i,kind=(i%4===0||model==='House_Cafe'||model==='House_Dhaba')?'shop':'home',b={id,kind:'village-building',minX:x-w,maxX:x+w,minZ:z-(face>0?back:front),maxZ:z+(face>0?front:back),minY:y-.5,maxY:y+h*scale};
  if(!safe(b,.45))return fail('house reserve',{id,x,z,b});
  const rz=face<0?Z[0]+H+W:Z[1]-H-W,from=point(x,rz,.10),to={x,z:z+face*(front+.18),y:y+.02};
  for(let t=0;t<=1.001;t+=.05)for(const dx of[-.8,.8])if(!dry(x+dx,mix(from.z,to.z,t),.1)||solids.some(q=>hit(q,x+dx,mix(from.z,to.z,t),.20)))return fail('doorway reserve',{id,x,z});
  homes.push({id,model,x,z,y,yaw,scale,kind,label:kind==='shop'?labels[shops++%labels.length]:'Residence',face,w,back,front,bounds:b});solids.push(b);walk(from,to,1.65,id+'-walk');
  const rear=z-face*6.2;rect(x-5.2,rear-.65,x+5.2,rear+.65,-.416,'garden');
 }
 const market={id:'works-canteen',name:'East Reach workers’ canteen',x:76288,z:-22845,minX:76265,maxX:76311,minZ:-22869,maxZ:-22823};
 const aisle=[point(market.x,Z[0]+H+W,.10),point(market.x,Z[1]-H-W,.10)];walk(...aisle,3.3,'works-canteen-aisle');
 for(const x of[76276,76300]){const z=-22853,y=grade(x,z)+.10,id='works-food-stall-'+x,b={id,kind:'market-stall',minX:x-2,maxX:x+2,minZ:z-1.3,maxZ:z+1.3,minY:y,maxY:y+2.5};if(!safe(b,.4))return fail('canteen stall reserve',b);props.push({id,x,z,y,kind:'stall',goods:'produce'});solids.push(b);rect(x-2.2,z-1.6,x+2.2,z+1.6,.10,'walk');walk(point(x,z+1.6,.10),point(x,-22849.4,.10),1.7,id+'-path');}
 rect(market.minX,-22849.4,market.x-1.65,-22846.6,.10,'walk');rect(market.x+1.65,-22849.4,market.maxX,-22846.6,.10,'walk');
 for(const x of[76276,76300]){const z=-22834,y=grade(x,z)+.10,w=8,d=5,posts=[];for(const sx of[-1,1])for(const sz of[-1,1]){const X=x+sx*(w/2-.15),Z=z+sz*(d/2-.15),b={id:'works-canteen-post-'+X+':'+Z,kind:'market-shade-post',minX:X-.1,maxX:X+.1,minZ:Z-.1,maxZ:Z+.1,minY:base.heightAt(X,Z),maxY:y+2.7};if(!safe(b,.28))return fail('canteen shade reserve',b);posts.push(b);}solids.push(...posts);shades.push({x,z,y,w,d,posts});rect(x-w/2,z-d/2,x+w/2,z+d/2,.10,'walk');walk(point(x,-22846.6,.10),point(x,z-d/2,.10),1.6,'works-shade-walk-'+x);}
 function plant(x,z,kind='tree'){const y=base.heightAt(x,z),r=kind==='tree'?.30:.4,crown=kind==='tree'?4.3:1.0,id='works-'+kind+'-'+x+':'+z,b={id,kind,minX:x-r,maxX:x+r,minZ:z-r,maxZ:z+r,minY:y,maxY:y+(kind==='tree'?8:1.3)},e={...b,minX:x-crown,maxX:x+crown,minZ:z-crown,maxZ:z+crown};if(safe(e,.2)){props.push({id,x,z,y,kind});solids.push(b);}}
 for(const x of [76194,76236,76260,76316,76340,76380])for(const z of[-22872,-22774])plant(x,z);
 for(const x of[76176,76400])for(let z=-22892;z<=-22790;z+=15)plant(x,z);
 for(const x of[76270,76306])for(const z of[-22864,-22841,-22825])plant(x,z,'shrub');
 for(const [i,h]of homes.entries()){if(i%3)continue;const model=h.kind==='shop'?'Crates':i%2?'ScooterBlue':'ScooterRed',scale=.75,x=h.x+h.w+1.8,z=h.z+h.face*1.6,y=base.heightAt(x,z)+.02-BAZAAR_PROP_EXTENTS[model][0][1]*scale,p={id:'works-prop-'+i,model,x,z,y,yaw:h.yaw,scale},b=bazaarPropEnvelope(p);if(safe(b,.30)){archProps.push(p);solids.push({...b,id:p.id,kind:'village-front-prop'});}}
 for(const z of Z)for(let i=1;i<X.length;i++)for(const side of[-1,1]){const a=X[i-1]+H+W+.8,b=X[i]-H-W-.8,n=Math.ceil((b-a)/3.4),points=Array.from({length:n+1},(_,j)=>point(mix(a,b,j/n),z+side*4.45,.1));if(points.every(p=>sample(p.x,p.z)?.kind==='sidewalk'&&!solids.some(q=>hit(q,p.x,p.z,1))))walkerPaths.push({id:'works-walkers-'+z+':'+i+':'+side,points});}
 walkerPaths.push({id:'works-canteen-walkers',points:Array.from({length:20},(_,i)=>point(market.x,mix(market.minZ,market.maxZ,i/19),.10))});
 let meshProbes=0;for(const k of['road','walk'])for(const t of parts[k])for(const p of t){meshProbes++;if(!dry(p.x,p.z,.04))return fail('surface reserve',{p,k});if(p.y<base.heightAt(p.x,p.z)+.01)return fail('surface clipping',{p,k});}
 function nearestRoad(p){if(!developmentNear(p.x,p.z,32))return null;let best=null;for(const[a,b]of segs){const dx=b.x-a.x,dz=b.z-a.z,l=dx*dx+dz*dz,t=clamp(((p.x-a.x)*dx+(p.z-a.z)*dz)/l),x=a.x+t*dx,z=a.z+t*dz,distance=Math.hypot(p.x-x,p.z-z),q=sample(x,z)||village.sample(x,z);if(q?.kind==='road'&&distance<12&&(!best||distance<best.distance))best={x,z,y:q.y,distance,yaw:Math.atan2(-dx,-dz),road:S.id,lane:{road:{kind:'collector'}}};}return best;}
 const profile={...base,roadAt(x,z,o){const old=base.roadAt?.(x,z,o);if(old||!developmentNear(x,z,1))return old||null;const q=sample(x,z);return q?.kind==='road'?q:null;},surfaceAt(x,z,o={}){const old=base.surfaceAt?.(x,z,o);if(!developmentNear(x,z,1)||village.sample(x,z))return old;const q=sample(x,z);return q&&(!old||old.kind==='ground'||q.y>=old.y)&&(!Number.isFinite(o.priorY)||Math.abs(q.y-o.priorY)<.75)?q:old;},continentalRoadNear:(x,z,r=0)=>roadNear(x,z,r)||!!base.continentalRoadNear?.(x,z,r),capitalDevelopmentNear:(x,z,r=0)=>developmentNear(x,z,r)||!!base.capitalDevelopmentNear?.(x,z,r),groundMaterialAt(x,z){return village.sample(x,z)?base.groundMaterialAt?.(x,z):sample(x,z)?.material||base.groundMaterialAt?.(x,z)},placeFlight(p,c=2.6){const q=base.placeFlight(p,c),a=sample(p.x,p.z);return a?{...q,y:Math.max(q.y,a.y+c)}:q;}};
 return{profile,parts,paths,mapPaths:paths,footways,walkways:footways.map(p=>p.points),walkerPaths,homes,props,archProps,solids,workshops,trucks,shades,market,joins,grade,sample,nearestRoad,developmentNear,localRoadNear:roadNear,zoneAt:(x,z)=>developmentNear(x,z)?S:null,stats:{homes:homes.length,shops,connections:2,workshops:workshops.length,truckBays:trucks.length,shadeCanopies:shades.length,roads:paths.length,roadLength:paths.reduce((s,p)=>s+p.at(-1).d,0),dryChecks:probes,meshProbes,maxApproachGrade,minApproachClear,elevationRange:max-min,walkways:footways.length,marketStalls:props.filter(p=>p.kind==='stall').length,trees:props.filter(p=>p.kind==='tree').length,frontProps:archProps.length}};
}

