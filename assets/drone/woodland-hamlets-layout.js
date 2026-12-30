import {WOODLAND_SWIM_SITE as S} from './regional-swim-site.js';
export const WOODLAND_HAMLET_ANCHOR=Object.freeze({x:S.x,z:S.z});
export const WOODLAND_HAMLET_BOUNDS=Object.freeze({minX:S.x-202,maxX:S.x+202,minZ:S.z+5,maxZ:S.z+91});
export const WOODLAND_HAMLET_SITES=Object.freeze([{id:'woodland-ranger',name:'Pinewatch Ranger Station',x:S.x-150,z:S.z+45,yaw:Math.PI/2},{id:'woodland-lakeside',name:'Willow Bay Hamlet',x:S.x+150,z:S.z+45,yaw:-Math.PI/2}].map(Object.freeze));
const P=(x,z)=>({x:S.x+x,z:S.z+z}),C=t=>Math.max(0,Math.min(1,t));
function line(out,a,b,step=1.4){const n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/step);for(let i=0;i<n;i++)out.push(P(a[0]+(b[0]-a[0])*i/n,a[1]+(b[1]-a[1])*i/n));}
function arc(out,x,z,r,a,b){const n=Math.ceil(r*Math.abs(b-a)/1.0);for(let i=0;i<n;i++){const t=a+i*(b-a)/n;out.push(P(x+r*Math.cos(t),z+r*Math.sin(t)));}}
function loop(cx){const a=cx-39,b=cx+39,n=21,s=70,r=8,out=[];line(out,[cx,n],[b-r,n]);arc(out,b-r,n+r,r,-Math.PI/2,0);line(out,[b,n+r],[b,s-r]);arc(out,b-r,s-r,r,0,Math.PI/2);line(out,[b-r,s],[a+r,s]);arc(out,a+r,s-r,r,Math.PI/2,Math.PI);line(out,[a,s-r],[a,n+r]);arc(out,a+r,n+r,r,Math.PI,Math.PI*1.5);line(out,[a+r,n],[cx,n]);out.push({...out[0]});return out;}
const path=(id,pts,width,closed=false)=>({id,points:pts,width,closed});const connect=[];line(connect,[-111,45],[111,45]);connect.push(P(111,45));
 // Second surveyed route around the inland edge; both ends tie into the
 // original loops, leaving the lakeshore and pedestrian centre untouched.
 const inland=[];line(inland,[-111,62],[-111,76]);arc(inland,-103,76,8,Math.PI,Math.PI/2);line(inland,[-103,84],[103,84]);arc(inland,103,76,8,Math.PI/2,0);line(inland,[111,76],[111,62]);inland.push(P(111,62));
export const WOODLAND_HAMLET_ROADS=Object.freeze([path('pinewatch-loop',loop(-150),5.4,true),path('willow-bay-loop',loop(150),5.4,true),path('woodland-lakeside-link',connect,5.4),path('woodland-inland-return',inland,5.4)]);
function resample(id,pts,width){const out=[];for(let i=1;i<pts.length;i++)line(out,pts[i-1],pts[i]);out.push(P(...pts.at(-1)));return path(id,out,width);}
const walks=[resample('woodland-swim-walk',[[0,45],[0,7]],1.8)];for(const cx of [-150,150])walks.push(resample('woodland-square-'+cx,[[cx-39,45],[cx+39,45]],2.1));
// Buildings surround each local pedestrian centre, face it directly, and
// retain open margins, shop porch approach and vehicle loop clearances.
const homes=[
 ['radio-office',-178,34,1,8,6,3.1,'Forest Radio','green',false],['ranger-office',-164,34,1,8,6,3.3,'Pinewatch Ranger Station','timber',true],['bunkhouse',-150,34,1,10,6.4,4.2,'Ranger Bunkhouse','slate',false],['workshop',-136,34,1,9,6.4,3.2,'Equipment Workshop','stone',false],['first-aid',-122,34,1,7.4,5.8,3.0,'First Aid Cabin','cream',false],
 ['field-cabin',-175,57,-1,8,6,3.1,'Field Cabin','timber',false],['lookout-house',-158,57,-1,9,6,3.8,'Forest Lookout Office','green',false],['canteen',-142,57,-1,8.4,6,3.5,'Ranger Canteen','slate',false],['stores',-125,57,-1,8,6,3.1,'Field Stores','stone',false],
 ['lake-cafe',122,34,1,9.2,6.4,3.4,'Willow Bay Café','cream',true],['boat-supply',136,34,1,8,6.2,3.0,'Boat Supply','slate',false],['guest-lodge',150,34,1,10,6.5,4.3,'Lakeside Guest Lodge','stone',false],['local-market',164,34,1,8.4,6,3.4,'Willow Market','green',false],['post-lodge',178,34,1,7.7,6.0,3.1,'Lakeside Post','timber',false],
 ['willow-cottage',125,57,-1,8,6,3.2,'Willow Cottage','green',false],['shore-cottage',142,57,-1,8.5,6,3.6,'Shore Cottage','cream',false],['fisher-home',158,57,-1,8,6,3.1,'Fisher Cottage','timber',false],['lake-workshop',175,57,-1,8.5,6,3.3,'Woodcraft Shop','slate',false]
];
// New houses are separate surveyed parcels, none replaces the original.
 // North row is set back from the real bank. South row follows the mild inland rise.
 const extra=[];for(const cx of [-150,150]){
 const pine=cx<0,northNames=pine?['Pine Seed Store','Ridge Cottage','Forestry Archive','Watchkeeper Home','Timber Atelier']:['Willow Tea House','Lake Cottage','Boat Repair','Bay Grocer','Shore Home'],southNames=pine?['Pine Nursery','Forest Cottage','Clay & Timber','Field Pantry','Trail Host']:['Bay Orchard Home','Bicycle Repair','Lakeview Cottage','Local Bakery','Willow Garden Home'];
 for(let i=0;i<5;i++){
  const off=-28+i*14,style=(pine?['timber','stone','green','slate','timber']:['cream','green','slate','cream','stone'])[i];
  extra.push({row:21,data:['north-'+cx+'-'+i,cx+off,10.8,1,7.4+(i%3)*.65,5.5+(i%2)*.4,3.0+(i%3)*.28,northNames[i],style,false]});
  extra.push({row:70,data:['south-'+cx+'-'+i,cx+off,80.4,-1,7.2+(i%3)*.72,5.4+(i%2)*.45,2.95+(i%3)*.32,southNames[i],style,false]});
 }}
 const overlap=(a,b,p=0)=>a.minX<b.maxX+p&&a.maxX>b.minX-p&&a.minZ<b.maxZ+p&&a.maxZ>b.minZ-p;
export const woodlandHamletNear=(x,z,r=0)=>x>=WOODLAND_HAMLET_BOUNDS.minX-r&&x<=WOODLAND_HAMLET_BOUNDS.maxX+r&&z>=WOODLAND_HAMLET_BOUNDS.minZ-r&&z<=WOODLAND_HAMLET_BOUNDS.maxZ+r;
export function nearestWoodlandRoad(x,z,roads=WOODLAND_HAMLET_ROADS){let best=null;for(const road of roads)for(let i=1;i<road.points.length;i++){const a=road.points[i-1],b=road.points[i],dx=b.x-a.x,dz=b.z-a.z,t=C(((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1)),px=a.x+t*dx,pz=a.z+t*dz,distance=Math.hypot(x-px,z-pz);if(!best||distance<best.distance)best={x:px,z:pz,distance,edge:distance-road.width/2,width:road.width,yaw:Math.atan2(-dx,-dz),road:road.id,dx,dz};}return best;}
export function woodlandRoadNear(x,z,r=0){return woodlandHamletNear(x,z,r+7)&&(nearestWoodlandRoad(x,z)?.edge??Infinity)<r;}
function dry(profile,x,z,r=.4){return Number.isFinite(profile.heightAt(x,z))&&!profile.waterAt(x,z,r)&&profile.continentSample(x,z).biome==='forest'&&!profile.continentalRoadNear?.(x,z,r)&&!profile.capitalDevelopmentNear?.(x,z,r)}
export function surveyWoodlandHamlets(profile){if(!profile?.continental)return null;let maxGrade=0,samples=0;
 for(const road of WOODLAND_HAMLET_ROADS)for(let i=0;i<road.points.length;i++){const p=road.points[i],a=road.points[Math.max(0,i-1)],b=road.points[Math.min(road.points.length-1,i+1)],dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz)||1;if(i>0)maxGrade=Math.max(maxGrade,Math.abs(profile.heightAt(p.x,p.z)-profile.heightAt(a.x,a.z))/Math.max(.2,Math.hypot(p.x-a.x,p.z-a.z)));for(const side of [-1,0,1]){if(!dry(profile,p.x+dz/l*side*(road.width/2+.45),p.z-dx/l*side*(road.width/2+.45)))return null;samples++;}}
 if(maxGrade>.16)return null;
 const houses=[],paths=[...walks];for(const {data:[id,x,z,face,w,d,h,label,style,open],row,optional} of [...homes.map(data=>({data,row:45,optional:false})),...extra.map(q=>({...q,optional:true}))]){const p=P(x,z),b={minX:p.x-w/2-(optional?.48:.35),maxX:p.x+w/2+(optional?.48:.35),minZ:p.z-d/2-(optional?.42:.30),maxZ:p.z+d/2+(optional?.42:.30)},porchZ=p.z+face*(d/2+.76),porch={minX:p.x-1.7,maxX:p.x+1.7,minZ:porchZ-.82,maxZ:porchZ+.82};const ys=[];let rejected=false;for(const q of [b,porch])for(const xx of [q.minX,p.x,q.maxX])for(const zz of [q.minZ,(q.minZ+q.maxZ)/2,q.maxZ]){if(!dry(profile,xx,zz,.5)||woodlandRoadNear(xx,zz,.5))rejected=true;ys.push(profile.heightAt(xx,zz));}
  if(optional)for(let xx=b.minX;xx<=b.maxX+.001;xx+=.55)for(let zz=b.minZ;zz<=b.maxZ+.001;zz+=.55){if(!dry(profile,xx,zz,.45)||woodlandRoadNear(xx,zz,.45))rejected=true;ys.push(profile.heightAt(xx,zz));}
  const grade=Math.max(...ys)-Math.min(...ys);if(rejected||grade>.52||houses.some(q=>overlap(q.bounds,b,1))){if(optional)continue;return null;}const y=Math.max(...ys)+.06;const front=p.z+face*d/2,entryZ=front+face*2.3;
  p.id='woodland-hamlet-'+id;Object.assign(p,{w,d,h,y,face,style,label,open,accessRow:row,bounds:{...b,minY:Math.min(...ys)-.04,maxY:y+h+2.0},porch,front,entryZ});const access=resample('walk-'+id,[[x,row],[x,entryZ-S.z]],1.6);if(access.points.some(q=>!dry(profile,q.x,q.z,.4))){if(optional)continue;return null;}houses.push(p);paths.push(access);
 }
 for(const road of paths)for(const p of road.points){if(!dry(profile,p.x,p.z,.4))return null;samples++;}
 return {houses,paths,roads:WOODLAND_HAMLET_ROADS,destinations:WOODLAND_HAMLET_SITES.map(q=>({...q,regional:true,arrivalY:profile.heightAt(q.x,q.z)+5})),maxGrade,samples};
}
