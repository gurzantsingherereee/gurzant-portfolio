// Original AIR north mountain reservoir and drivable forest extension.
// Keep the immutable urban graph / lane cache intact. All coordinates are game meters.
export const MOUNTAIN_PLAY_BOUNDS=Object.freeze({minX:-265,maxX:310,minZ:-575,maxZ:262});
export const MOUNTAIN_LAKE=Object.freeze({x:-105,z:-445,rx:76,rz:60,level:6.0});
export const FOREST_CABIN_SITE=Object.freeze({x:-5,z:-416,y:7.18,yaw:0,minX:-16,maxX:6,minZ:-428,maxZ:-404});
export const LAKE_RESERVOIR_SHORE=Object.freeze(Array.from({length:192},(_,i)=>{
 const a=i*Math.PI*2/192,r=1+.085*Math.sin(a*3+.6)+.046*Math.cos(a*5-.8)+.027*Math.sin(a*7+1.1);
 return Object.freeze([MOUNTAIN_LAKE.x+MOUNTAIN_LAKE.rx*r*Math.cos(a),MOUNTAIN_LAKE.z+MOUNTAIN_LAKE.rz*r*Math.sin(a)]);
}));
const B=Object.freeze({minX:Math.min(...LAKE_RESERVOIR_SHORE.map(p=>p[0])),maxX:Math.max(...LAKE_RESERVOIR_SHORE.map(p=>p[0])),minZ:Math.min(...LAKE_RESERVOIR_SHORE.map(p=>p[1])),maxZ:Math.max(...LAKE_RESERVOIR_SHORE.map(p=>p[1]))});
export const RESERVOIR_BOUNDS=B;
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),lerp=(a,b,t)=>a+(b-a)*t,smooth=t=>{t=clamp(t);return t*t*(3-2*t)};
const rectDistance=(x,z,b)=>Math.hypot(Math.max(b.minX-x,x-b.maxX,0),Math.max(b.minZ-z,z-b.maxZ,0));
export function reservoirSigned(x,z){
 const far=rectDistance(x,z,B);if(far>24)return far;
 let inside=false,best=Infinity;
 for(let i=0,j=LAKE_RESERVOIR_SHORE.length-1;i<LAKE_RESERVOIR_SHORE.length;j=i++){
  const a=LAKE_RESERVOIR_SHORE[j],b=LAKE_RESERVOIR_SHORE[i],dx=b[0]-a[0],dz=b[1]-a[1],t=clamp(((x-a[0])*dx+(z-a[1])*dz)/(dx*dx+dz*dz||1));
  if((a[1]>z)!==(b[1]>z)&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0])inside=!inside;
  best=Math.min(best,Math.hypot(x-a[0]-dx*t,z-a[1]-dz*t));
 }
 return inside?-best:best;
}
const hills=[
 // Large ridges lie beyond the scenic road ring. The reservoir occupies their
 // low green trough; no visual-only hills overlap this physical terrain.
 [-186,-558,81,61,28],[-224,-443,53,108,17],[-15,-556,84,67,44],
 [72,-478,86,104,45],[106,-362,88,78,27],[-159,-335,72,46,15],[-69,-313,72,51,13],
 [182,-509,77,118,52],[265,-420,68,100,32]
];
function hill(x,z,[cx,cz,rx,rz,h]){const u=((x-cx)/rx)**2+((z-cz)/rz)**2;return h*Math.exp(-u*1.9)*(1-smooth((u-.8)/1.3));}
export function mountainLandHeight(x,z,base){
 if(z>=-273)return base;
 const fade=smooth((-z-273)/70),distance=reservoirSigned(x,z),shore=smooth(Math.max(0,distance)/35);
 const farHeight=7.05+1.45*Math.sin(x*.024+z*.019)*Math.cos(z*.041-x*.009)+1.0*Math.sin(x*.067-z*.025);
 const ridges=Math.pow(hills.reduce((s,p)=>s+hill(x,z,p)**4,0),.25);
 const y=lerp(MOUNTAIN_LAKE.level+.21,farHeight+ridges,shore);
 // A graded airport bench between the northern slopes and the river.
 const edge=Math.max(110-x,x-296,-404-z,z+317,0);
 const valley=lerp(7.12,lerp(base,y,fade),smooth(edge/32));
 return lerp(6.87,valley,smooth(Math.max(Math.abs(x+81)-7,Math.abs(z+382)-5,0)/3));
}
const cat=(a,b,c,d,t)=>.5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t*t+(-a+3*b-3*c+d)*t*t*t);
function road(id,a,b,controls,width=6.2){
 const points=[];
 for(let i=1;i<controls.length;i++){
  const p=controls[Math.max(0,i-2)],q=controls[i-1],r=controls[i],s=controls[Math.min(controls.length-1,i+1)],n=Math.max(1,Math.ceil(Math.hypot(r[0]-q[0],r[1]-q[1])/.85));
  for(let j=0;j<n;j++){const t=j/n;points.push({x:cat(p[0],q[0],r[0],s[0],t),z:cat(p[1],q[1],r[1],s[1],t),y:cat(p[2],q[2],r[2],s[2],t)});}
 }
 const last=controls.at(-1);points.push({x:last[0],z:last[1],y:last[2]});
 const cumulative=[0];for(let i=1;i<points.length;i++)cumulative.push(cumulative.at(-1)+Math.hypot(points[i].x-points[i-1].x,points[i].z-points[i-1].z));
 return Object.freeze({id,a,b,kind:'scenic',rural:true,width,sidewalk:0,grade:false,path:Object.freeze({points,cumulative,length:cumulative.at(-1)})});
}
// Continuous route: real ground connection beneath existing 6.5m highway,
// scenic road around reservoir, actual driveway toward cabin parking.
// The original 292 source urban graph routes are never edited.
export const MOUNTAIN_ROADS=Object.freeze([
 road('mountain-gateway','northInner','mountain-fork',[[0,-216,.058],[2.9,-220,.058],[5.7,-228,.058],[5.1,-238,.058],[9.0,-250,.058],[15.0,-270,.18],[23,-291,1.42],[22,-315,3.4],[13,-337,5.7],[18,-361,7.12]],5.8),
 road('mountain-east-lakeshore','mountain-fork','mountain-cabin',[[18,-361,7.12],[25,-375,7.28],[22,-390,7.4],[18,-403,7.30]],6.0),
 road('mountain-north-lakeshore','mountain-cabin','mountain-west',[[18,-403,7.30],[18,-426,7.44],[6,-441,7.60],[-2,-462,7.80],[3,-488,8.10],[-18,-521,8.85],[-42,-540,8.90],[-95,-548,8.65],[-142,-537,8.73],[-178,-519,9.18],[-191,-483,9.51],[-198,-451,9.18],[-198,-431,8.90]],6.0),
 road('mountain-south-lakeshore','mountain-west','mountain-fork',[[-198,-431,8.90],[-196,-416,8.60],[-183,-398,8.04],[-155,-375,7.86],[-111,-372,7.22],[-73,-368,7.18],[-38,-359,7.25],[-11,-358,7.15],[18,-361,7.12]],6.0),
 road('ridge-airport','mountain-fork','airport-terminal',[[18,-361,7.12],[40,-355,7.31],[70,-347,7.62],[108,-352,7.3],[148,-351,7.3],[211,-351,7.3],[257,-351,7.3]],7.6),
 road('mountain-cabin-drive','mountain-cabin','mountain-cabin-parking',[[18,-403,7.30],[13,-402.8,7.23],[6,-403,7.20]],4.2)
]);
export const MOUNTAIN_ROAD_LENGTH=MOUNTAIN_ROADS.reduce((s,r)=>s+r.path.length,0);
export function scenicRenderGraph(plan){
 const nodes={...plan.nodes};for(const r of MOUNTAIN_ROADS){nodes[r.a]??=r.path.points[0];nodes[r.b]??=r.path.points.at(-1);}
 return {...plan,bounds:MOUNTAIN_PLAY_BOUNDS,nodes,roads:[...plan.roads,...MOUNTAIN_ROADS]};
}
const cells=new Map(),cell=(x,z)=>Math.floor(x/16)+','+Math.floor(z/16);
for(const r of MOUNTAIN_ROADS)for(let i=1;i<r.path.points.length;i++){
 const a=r.path.points[i-1],b=r.path.points[i],q={a,b,r},pad=r.width/2+39;
 for(let ix=Math.floor((Math.min(a.x,b.x)-pad)/16);ix<=Math.floor((Math.max(a.x,b.x)+pad)/16);ix++)for(let iz=Math.floor((Math.min(a.z,b.z)-pad)/16);iz<=Math.floor((Math.max(a.z,b.z)+pad)/16);iz++){const k=ix+','+iz,list=cells.get(k)||[];list.push(q);cells.set(k,list);}
}
export function mountainRoadHit(x,z){
 let best=null;for(const {a,b,r} of cells.get(cell(x,z))||[]){
 const dx=b.x-a.x,dz=b.z-a.z,n=dx*dx+dz*dz||1,t=clamp(((x-a.x)*dx+(z-a.z)*dz)/n),d=Math.hypot(x-a.x-dx*t,z-a.z-dz*t);
 if(!best||d<best.distance)best={distance:d,edge:d-r.width/2,x:a.x+t*dx,z:a.z+t*dz,y:lerp(a.y,b.y,t),width:r.width,dx:dx/Math.sqrt(n),dz:dz/Math.sqrt(n),road:r.id,r};
 }return best;
}
export function mountainClosestRoad(p){
 const q=mountainRoadHit(p.x,p.z);if(!q||q.distance>16)return null;
 const side=(p.x-q.x)*q.dz-(p.z-q.z)*q.dx>=0?1:-1,offset=q.width*.25;
 const x=q.x+q.dz*offset*side,z=q.z-q.dx*offset*side,yaw=Math.atan2(-q.dx,-q.dz)+(side===1?0:Math.PI);
 return{...q,x,z,yaw,distance:Math.hypot(p.x-x,p.z-z),side};
}
const hash=n=>{const v=Math.sin(n*12.9898+78.233)*43758.5453;return v-Math.floor(v)};
export function planMountainForest(profile,{limit=740}={}){
 // Surveyed, deterministic naturally clustered pines. No trees in the
 // carriageway, cabin, reservoir shoreline or existing city. Tree geometry
 // dimensions/LOD are owned by the independent forest renderer.
 const out=[],grid=new Map(),cellSize=6;let salt=0;
 for(let z=-570;z<-280&&out.length<limit;z+=7.4)for(let x=-224;x<115&&out.length<limit;x+=7.4){
  const n=++salt,xx=x+(hash(n*7)-.5)*5.4,zz=z+(hash(n*7+1)-.5)*5.4,cluster=.5+.5*Math.sin(xx*.042+zz*.027)*Math.cos(zz*.067-xx*.031);
  if(hash(n+311)<.17+cluster*.37)continue;
  // Preserve a few natural shoreline view windows through the dense forest:
  // driver's west-bank bend, low south shore and cabin-side east inlet.
  if((xx>-202&&xx<-181&&zz>-444&&zz<-405)||(xx>-140&&xx<-93&&zz>-389&&zz<-365)||(xx>-28&&xx<18&&zz>-456&&zz<-434))continue;
  if(Math.abs(xx+81)<11&&Math.abs(zz+382)<9||xx>101&&zz>-412&&zz<-310)continue;
  const scale=.65+hash(n*7+2)*.42,kind=hash(n*7+3)<.64?'pine':hash(n*7+4)<.75?'fir':'broadleaf',radius=kind==='broadleaf'?4.3*scale:3.2*scale;
  if(xx<MOUNTAIN_PLAY_BOUNDS.minX+12||zz<MOUNTAIN_PLAY_BOUNDS.minZ+8||profile.waterAt(xx,zz,radius+1)||rectDistance(xx,zz,FOREST_CABIN_SITE)<radius+3)continue;
  const road=mountainRoadHit(xx,zz);if(road&&road.edge<radius+.95)continue;
  const y=profile.heightAt(xx,zz);if(!Number.isFinite(y))continue;
  const hs=[profile.heightAt(xx-1.2,zz),profile.heightAt(xx+1.2,zz),profile.heightAt(xx,zz-1.2),profile.heightAt(xx,zz+1.2)];
  if(Math.max(...hs)-Math.min(...hs)>1.65)continue;
  let close=false;const gx=Math.floor(xx/cellSize),gz=Math.floor(zz/cellSize);
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)if((grid.get((gx+i)+','+(gz+j))||[]).some(p=>Math.hypot(xx-p.x,zz-p.z)<(radius+p.radius)*.83))close=true;
  if(close)continue;
  const p={id:'mountain-tree-'+out.length,x:xx,y,z:zz,kind,scale,yaw:hash(n*7+5)*Math.PI*2,radius};out.push(p);const k=gx+','+gz,list=grid.get(k)||[];list.push(p);grid.set(k,list);
 }
 return out;
}
