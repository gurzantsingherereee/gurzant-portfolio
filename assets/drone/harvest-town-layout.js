// Original local connected Harvest town street plan in continuous world metres.
// The national survey lines remain unbuilt; only these linked local loops are
// actual physical roads. Old Harvest fields, lane, cottages and dhaba remain.
import {HARVEST_VILLAGE as SITE} from './harvest-village-site.js';
import {bazaarPropEnvelope} from './bazaar/layout.js';
import {createColliderQuery} from './spatial-colliders.js';
import {planHarvestLandscaping} from './harvest-town-landscape.js';
export const HARVEST_TOWN=Object.freeze({id:'harvest-town-square',name:'Harvest Town · market square',x:SITE.x,z:SITE.z-60,yaw:Math.PI/2});
export const HARVEST_TOWN_BOUNDS=Object.freeze({minX:SITE.x-104,maxX:SITE.x+104,minZ:SITE.z-324,maxZ:SITE.z+77});
export const inHarvestTown=(x,z,pad=0)=>x>=HARVEST_TOWN_BOUNDS.minX-pad&&x<=HARVEST_TOWN_BOUNDS.maxX+pad&&z>=HARVEST_TOWN_BOUNDS.minZ-pad&&z<=HARVEST_TOWN_BOUNDS.maxZ+pad;
const world=(x,z)=>({x:x+SITE.x,z:z+SITE.z}),clamp=v=>Math.max(0,Math.min(1,v));
function addLine(out,a,b,step=1){const n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/step);for(let i=0;i<n;i++)out.push(world(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n));}
function arc(out,cx,cz,r,a,b){const n=Math.ceil(r*Math.abs(b-a)/.85);for(let i=0;i<n;i++){const t=a+(b-a)*i/n;out.push(world(cx+r*Math.cos(t),cz+r*Math.sin(t)));}}
function roundRect(x,z,y,w,r){ // x min,z min, y maxX,w maxZ
 const out=[];addLine(out,[0,w],[y-r,w]);arc(out,y-r,w-r,r,Math.PI/2,0);addLine(out,[y,w-r],[y,z+r]);arc(out,y-r,z+r,r,0,-Math.PI/2);addLine(out,[y-r,z],[x+r,z]);arc(out,x+r,z+r,r,-Math.PI/2,-Math.PI);addLine(out,[x,z+r],[x,w-r]);arc(out,x+r,w-r,r,Math.PI,Math.PI/2);addLine(out,[x+r,w],[0,w]);out.push({...out[0]});return out;
}
const street=(id,points,width,closed=false)=>Object.freeze({id,points:Object.freeze(points),width,closed});
const link=[];addLine(link,[0,-35],[0,-60]);link.push(world(0,-60));
const branch=(x,a,b)=>{const path=[];addLine(path,[x,a],[x,b]);path.push(world(x,b));return path;};
export const HARVEST_RESIDENTIAL=Object.freeze({id:'harvest-neighbourhood',name:'Harvest residential & workshop quarter',x:SITE.x,z:SITE.z-221});
export const HARVEST_TOWN_ROADS=Object.freeze([
 street('harvest-village-loop',roundRect(-42,-35,42,66,8.5),6.6,true),
 street('harvest-market-loop',roundRect(-56,-142,56,-60,9.5),7.2,true),
 street('harvest-market-link',link,7.2),
 street('harvest-residential-loop',roundRect(-63,-284,63,-166,10),6.6,true),
 street('harvest-north-west-link',branch(-29,-142,-166),6.4),
 street('harvest-north-east-link',branch(29,-142,-166),6.4),
 ...[-205,-246].map(z=>{const path=[];addLine(path,[-63,z],[63,z]);path.push(world(63,z));return street('harvest-residential-cross-'+z,path,6.4);})
]);
export const HARVEST_COMMUNITY_GREEN=Object.freeze({minX:SITE.x-13,maxX:SITE.x+13,minZ:SITE.z-238,maxZ:SITE.z-213});
export const HARVEST_TOWN_PLAZA=Object.freeze({minX:SITE.x-24,maxX:SITE.x+24,minZ:SITE.z-117,maxZ:SITE.z-84});
export const HARVEST_TOWN_WALKS=Object.freeze([
 [[0,0],[0,-60],[0,-89]], // existing farmyard actual path to market
 [[-24,-100],[-51,-100]],[[24,-100],[51,-100]],
 [[0,-117],[0,-139]],
 [[-42,-35],[-23,-35],[-23,-31]],[[42,-35],[23,-35],[23,-31]],
 [[-42,66],[-32,62],[-22,61]],[[42,66],[31,61],[22,55]],
 [[0,-139],[0,-221],[0,-276]] // continuous pedestrian link / village green
].map((path,i)=>street('harvest-walk-'+i,path.map(p=>world(...p)),i===0?2.0:1.8)));
const models=[
 // Front doors face the public plaza. Heights and silhouettes vary using
 // original authored GLB building modules, not identical repeated boxes.
 ['grain-office','House_Studio',-17,-126,0,.95,'Grain Exchange'],
 ['general-store','House_2',-5.5,-126,0,.84,'General Store'],
 ['clinic','House_3',6,-126,0,.83,'Town Clinic'],
 ['tea-house','House_Cafe',17.5,-126,0,.92,'Harvest Tea House'],
 ['seed-store','House_Dhaba',-37,-120,Math.PI/2,.92,'Seeds & Tools'],
 ['post-office','House_2',-37,-107,Math.PI/2,.87,'Post Office'],
 ['library','House_3',-37,-94,Math.PI/2,.84,'Village Library'],
 ['pottery','House_Studio',-37,-81,Math.PI/2,.84,'Pottery Workshop'],
 ['produce','House_Dhaba',37,-120,-Math.PI/2,.94,'Fresh Produce'],
 ['tailor','House_2',37,-107,-Math.PI/2,.89,'Textiles & Tailor'],
 ['dairy','House_3',37,-94,-Math.PI/2,.82,'Dairy Collective'],
 ['bakery','House_Cafe',37,-81,-Math.PI/2,.94,'Bakery'],
 ['market-hall','House_4',-16,-73,Math.PI,.85,'Market Hall'],
 ['guest-house','House_Rooftop',16,-73,Math.PI,.88,'Harvest Guesthouse'],
 // Modest village homes and workshops sit on the new northern loop.
 ['west-home-1','House_2',-50,-183,-Math.PI/2,.70,''],
 ['west-home-2','House_3',-50,-195,-Math.PI/2,.73,''],
 ['west-home-3','House_2',-50,-216,-Math.PI/2,.77,''],
 ['west-workshop','House_Studio',-50,-229,-Math.PI/2,.87,'Carpenter'],
 ['west-home-4','House_2',-50,-257,-Math.PI/2,.72,''],
 ['west-home-5','House_Rooftop',-50,-269,-Math.PI/2,.73,''],
 ['east-home-1','House_3',50,-183,Math.PI/2,.72,''],
 ['east-home-2','House_2',50,-195,Math.PI/2,.78,''],
 ['east-repair','House_Studio',50,-216,Math.PI/2,.86,'Cycle Repair'],
 ['east-home-3','House_2',50,-229,Math.PI/2,.70,''],
 ['east-home-4','House_3',50,-257,Math.PI/2,.71,''],
 ['east-home-5','House_2',50,-269,Math.PI/2,.76,''],
 ['north-home-1','House_2',-30,-271,Math.PI,.72,''],
 ['north-home-2','House_3',-16,-271,Math.PI,.73,''],
 ['north-home-3','House_Rooftop',16,-271,Math.PI,.77,''],
 ['north-workshop','House_Dhaba',30,-271,Math.PI,.86,'Weaving House'],
 ['south-tea','House_Cafe',-16,-179,0,.81,'Chai & Snacks'],
 ['south-home','House_2',16,-179,0,.71,''],
 // Inner street frontages complete residential block edges rather than an
 // empty outer road loop. Small homes and workshops front the actual lanes.
 ['inner-nw1','House_2',-35,-193,Math.PI,.70,''],
 ['inner-nw2','House_3',-21,-193,Math.PI,.72,''],
 ['inner-ne1','House_Rooftop',21,-193,Math.PI,.75,''],
 ['inner-ne2','House_2',35,-193,Math.PI,.73,''],
 ['inner-midw1','House_Studio',-35,-217,0,.78,'Furniture Repair'],
 ['inner-midw2','House_2',-21,-217,0,.70,''],
 ['inner-mide1','House_3',21,-217,0,.73,''],
 ['inner-mide2','House_2',35,-217,0,.74,''],
 ['inner-sw1','House_2',-35,-258,0,.73,''],
 ['inner-sw2','House_Rooftop',-21,-258,0,.76,''],
 ['inner-se1','House_2',21,-258,0,.69,''],
 ['inner-se2','House_3',35,-258,0,.74,'']
];
const extents={House_2:[4.545,7.86,3.425,5.13033],House_3:[4.545,10.51,3.425,5.13033],House_4:[4.545,13.16,3.425,5.13033],House_Studio:[4.485,7.57,3.38,4.1],House_Cafe:[4.485,7.47,3.38,4.15],House_Dhaba:[4.485,7.25,3.38,5.04],House_Rooftop:[4.485,7.47,3.38,4.24]};
export function buildingEnvelope(p){const [w,h,d,f]=extents[p.model],s=p.scale,c=Math.cos(p.yaw),n=Math.sin(p.yaw),corners=[[-w,-d],[w,-d],[w,f],[-w,f]].map(([x,z])=>({x:p.x+s*(x*c+z*n),z:p.z+s*(-x*n+z*c)}));
 return{id:p.id,kind:'harvest-town-building',minX:Math.min(...corners.map(q=>q.x)),maxX:Math.max(...corners.map(q=>q.x)),minZ:Math.min(...corners.map(q=>q.z)),maxZ:Math.max(...corners.map(q=>q.z)),minY:p.y,maxY:p.y+h*s,corners};}
// The narrow physical sampler remains exact; static broad phase only avoids
// rewalking every far loop on each terrain/planting reservation query.
const roadSegments=HARVEST_TOWN_ROADS.flatMap(road=>road.points.slice(1).map((b,i)=>{const a=road.points[i];return {road,a,b,minX:Math.min(a.x,b.x),maxX:Math.max(a.x,b.x),minZ:Math.min(a.z,b.z),maxZ:Math.max(a.z,b.z)};}));
const roadIndex=createColliderQuery({cell:16});roadIndex.sync(roadSegments);
function roadProjection(x,z,segments){let best=null;
 for(const {road,a,b} of segments){const dx=b.x-a.x,dz=b.z-a.z,t=clamp(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1)),px=a.x+dx*t,pz=a.z+dz*t,distance=Math.hypot(px-x,pz-z);
  if(!best||distance<best.distance)best={x:px,z:pz,distance,edge:distance-road.width/2,width:road.width,yaw:Math.atan2(-dx,-dz),road:road.id,dx,dz};
 }return best;
}
export function nearestHarvestRoad(x,z){const local=roadIndex.near(x,z,35),q=roadProjection(x,z,local);return q&&q.distance<35?q:roadProjection(x,z,roadSegments);}
export function harvestRoadNear(x,z,r=0){if(!inHarvestTown(x,z,r+8))return false;const q=roadProjection(x,z,roadIndex.near(x,z,Math.max(0,r)+3.6));return (q?.edge??Infinity)<r;}
const overlap=(a,b,p=.7)=>a.minX<b.maxX+p&&a.maxX>b.minX-p&&a.minZ<b.maxZ+p&&a.maxZ>b.minZ-p;
const dry=(profile,x,z,r=.3)=>Number.isFinite(profile.heightAt(x,z))&&!profile.waterAt(x,z,r)&&profile.continentSample(x,z)?.biome==='farmland';
export function surveyHarvestTown(profile,occupied=[]){
 if(!profile?.continental)return null;
 // Entire lane ribbon and buffers must be physically dry; no invisible bridge.
 for(const road of HARVEST_TOWN_ROADS)for(let i=0;i<road.points.length;i++){
  const a=road.points[i],b=road.points[Math.min(road.points.length-1,i+1)],c=road.points[Math.max(0,i-1)],dx=b.x-c.x,dz=b.z-c.z,l=Math.hypot(dx,dz)||1;
  for(const s of [-1,0,1]){const x=a.x+dz/l*(road.width/2+.55)*s,z=a.z-dx/l*(road.width/2+.55)*s;
   if(!dry(profile,x,z)||occupied.some(k=>x>k.minX-.6&&x<k.maxX+.6&&z>k.minZ-.6&&z<k.maxZ+.6))return null;}
 }
 const houses=[];
 for(const [id,model,u,v,yaw,scale,label] of models){const q=world(u,v),p={id:'harvest-town-'+id,model,...q,y:profile.heightAt(q.x,q.z),yaw,scale,label},b=buildingEnvelope(p);
  const ys=[];for(const x of [b.minX,p.x,b.maxX])for(const z of [b.minZ,p.z,b.maxZ]){if(!dry(profile,x,z,1)||harvestRoadNear(x,z,.9))return null;ys.push(profile.heightAt(x,z));}
  if(Math.max(...ys)-Math.min(...ys)>.42||[...occupied,...houses.map(h=>h.bounds)].some(k=>overlap(k,b,.8)))return null;
  p.y=Math.max(...ys)+.025;p.bounds={...b,minY:Math.min(...ys)-.04,maxY:p.y+extents[model][1]*scale};houses.push(p);
 }
 const props=[];for(let i=0;i<6;i++){const q=world(i%2?-19:19,-111+Math.floor(i/2)*10),p={id:'harvest-town-stall-'+i,model:'MarketStall',...q,y:profile.heightAt(q.x,q.z)+.055,yaw:i%2?Math.PI/2:-Math.PI/2,scale:.88};p.bounds={...bazaarPropEnvelope(p),id:p.id,kind:'harvest-town-prop'};props.push(p);}
 const paths=[...HARVEST_TOWN_WALKS];
 for(const h of houses.slice(14)){const f=extents[h.model][3]*h.scale+.4,fx=Math.sin(h.yaw),fz=Math.cos(h.yaw),a={x:h.x+fx*f,z:h.z+fz*f},q=nearestHarvestRoad(a.x,a.z),n=Math.hypot(a.x-q.x,a.z-q.z),b={x:q.x+(a.x-q.x)/n*(q.width/2+.75),z:q.z+(a.z-q.z)/n*(q.width/2+.75)};
  if(n<q.width/2+1||n>13)continue;
  paths.push(street(h.id+'-front-walk',[a,b],1.4));
 }
 const d={...HARVEST_TOWN,regional:true,arrivalY:profile.heightAt(HARVEST_TOWN.x,HARVEST_TOWN.z)+5};
 const plan={houses,props,roads:HARVEST_TOWN_ROADS,paths,plaza:HARVEST_TOWN_PLAZA,green:HARVEST_COMMUNITY_GREEN,destination:d,plotBounds:HARVEST_TOWN_BOUNDS};plan.landscape=planHarvestLandscaping(profile,plan,occupied);return plan;
}
