import {orientedPlacementBox} from './organic-placement.js';
import {planNearest} from './planning/organic-plan.js';
import {createBoatWaterQuery,SMALL_LAUNCH} from './boat-navigation.js';
import {GARAGE} from './estate-garage.js';
const within=(b,x,z,p=0)=>x>=b.minX-p&&x<=b.maxX+p&&z>=b.minZ-p&&z<=b.maxZ+p;
const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const overlaps=(a,b)=>a.minX<b.maxX&&a.maxX>b.minX&&a.minZ<b.maxZ&&a.maxZ>b.minZ;
function walkApproach(start,graph,terrain,blockers,solid){
 const near=graph.roads.filter(r=>!r.grade&&!r.authored&&r.kind==='local').map(r=>({...planNearest(start,r),road:r})).sort((a,b)=>a.distance-b.distance).slice(0,8);
 const safe=(x,z)=>{
  if(x<=graph.bounds.minX+2||x>=graph.bounds.maxX-2||z<=graph.bounds.minZ+2||z>=graph.bounds.maxZ-2||terrain.waterAt(x,z,2.05))return false;
  const y=terrain.heightAt(x,z);
  if(blockers.some(b=>within(b,x,z,2.10)))return false;
  if(solid.some(b=>within(b,x,z,2.10)&&b.maxY>y+.10&&b.minY<y+2.05))return false;
  return true;
 };
 // Connect driveway to an actual local-street sidewalk. The raised outer
 // highway may be crossed beneath only where the measured headroom permits.
 const step=1.6,key=(u,v)=>u+':'+v,point=(u,v)=>({x:start.x+u*step,z:start.z+v*step}),dirs=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[1,-1],[-1,1],[-1,-1]];
 for(const h of near){
  const ox=start.x-h.x,oz=start.z-h.z,dd=Math.hypot(ox,oz)||1,edge=h.width/2+1.2,target={x:h.x+ox/dd*edge,z:h.z+oz/dd*edge};
  const open=[{u:0,v:0,g:0,f:dist(start,target)}],best=new Map([['0:0',0]]),prev=new Map();let found=null;
  for(let j=0;open.length&&j<3000;j++){
   open.sort((a,b)=>b.f-a.f);const n=open.pop(),p=point(n.u,n.v),k=key(n.u,n.v);if(n.g!==best.get(k))continue;
   if(dist(p,target)<2.1&&safe(target.x,target.z)){found=n;break}
   for(const [du,dv] of dirs){const u=n.u+du,v=n.v+dv,q=point(u,v),nk=key(u,v);if(Math.abs(u)>52||Math.abs(v)>52||!safe(q.x,q.z)||!safe((q.x+p.x)/2,(q.z+p.z)/2))continue;
    if(Math.abs(terrain.heightAt(q.x,q.z)-terrain.heightAt(p.x,p.z))>.33)continue;
    const cost=n.g+Math.hypot(du,dv)*step;if(cost>= (best.get(nk)??Infinity))continue;
    best.set(nk,cost);prev.set(nk,n);open.push({u,v,g:cost,f:cost+dist(q,target)});
   }
  }
  if(found){const out=[target];let n=found;while(n){out.push(point(n.u,n.v));n=prev.get(key(n.u,n.v));}out.reverse();return out.map(p=>({...p,y:terrain.heightAt(p.x,p.z)}))}
 }
 return null
}
// The upgraded private parcel is 45 × 24 m (1,080 m²), inland of the
// continuous 12m public sand strip. Ten real perpendicular bays share a
// wide central drive, and the two vessels have individually measured berths.
export const MANSION_PARCEL={width:45,depth:24,front:22.5,rear:-22.5,side:12};
export const MANSION_BAY={width:3.15,length:5.8,aisle:6.8};
export function mansionParking(){
 const spaces=[];for(const side of [-1,1])for(let i=0;i<5;i++)spaces.push({id:'P'+String(spaces.length+1).padStart(2,'0'),x:4.20+i*MANSION_BAY.width,z:side*6.3,w:MANSION_BAY.width,l:MANSION_BAY.length,yaw:side>0?Math.PI:0});
 return spaces;
}
export function planCoastalVilla({graph,terrain,survey,colliders=[]}){
 for(const z of [248,249,247,250,246,245,244]){
  const shore=terrain.coastX(z),x=Math.max(terrain.coastX(z-12.8),shore,terrain.coastX(z+12.8))+22.5+12.4;
  const grades=[];for(let xx=x-22.5;xx<=x+22.51;xx+=1.5)for(let zz=z-12;zz<=z+12.01;zz+=1.5)grades.push(terrain.heightAt(xx,zz));const y=Math.max(...grades)+.03,baseY=Math.min(...grades)-.12;
  const bound=orientedPlacementBox(x,z,45,24,0,y,11),gate={x:x+22.1,z},target={x:x+29.4,z,y:terrain.heightAt(x+29.4,z),id:'coastal-home',name:'Coastal Mansion'};
  if(survey.fit(bound,{margin:.4,waterMargin:.7}))continue;
  // Keep all permanent private land at least 12m from the actual sea mask.
  if([bound.minX,bound.maxX].some(xx=>[bound.minZ,z,bound.maxZ].some(zz=>terrain.seaSigned(xx,zz)<12)))continue;
  if(y-baseY>1.85)continue;
  const drivewayRamp={x0:x+18.8,x1:x+27.2,y0:y+.12,y1:terrain.heightAt(x+27.2,z),half:3.4};if(Math.abs(drivewayRamp.y0-drivewayRamp.y1)/(drivewayRamp.x1-drivewayRamp.x0)>.17)continue;
  const rear={x:x-22.25,z};
  // Large moored yacht on south face of the extended timber dock; stern
  // toward the jetty, and separate north-face pilotable motor-launch berth.
  const yz=z+11.2,yx=Math.min(terrain.coastX(yz-9.5),terrain.coastX(yz),terrain.coastX(yz+9.5))-23.2;
  const moored={x:yx,z:yz,yaw:Math.PI};
  const pier={minX:Math.min(yx-3.2,terrain.coastX(z)-15.2),maxX:terrain.coastX(z)+1.2,minZ:z-1.35,maxZ:z+1.35,minY:-.18,maxY:.08,id:'coastal-residence-dock',kind:'transport-deck'};
  const beachRamp={x0:pier.maxX,x1:rear.x+.15,y0:pier.maxY,y1:y+.12,half:1.35};
  const fullDock={...pier,maxX:beachRamp.x1};
  if(pier.minX<graph.bounds.minX+.6||survey.occupied.some(b=>overlaps(fullDock,b)))continue;
  const boat={x:terrain.coastX(z-2.68)-12.2,z:z-2.68,yaw:Math.PI/2},walk={x:boat.x,z:z-.94,y:.08};
  const seaLevel=terrain.cfg.waterLevels.sea;
  const yachtHull={length:16.2,width:4.6,draft:.72,airHeight:5.1,margin:.18};
  const mooredObstacle={id:'villa-private-moored-yacht',minX:yx-2.35,maxX:yx+2.35,minZ:yz-8.15,maxZ:yz+8.15,minY:seaLevel-.74,maxY:seaLevel+5.1};
  const nav=createBoatWaterQuery({terrain,queryBoxes:()=>[pier]});
  if(!nav.inspect(boat).ok||!nav.inspect(moored,yachtHull).ok)continue;
  // Independent 8×19m water survey, not just checking the yacht centre.
  let shallow=false,minYachtDepth=Infinity;
  for(let dx=-4;dx<=4;dx+=.5)for(let dz=-9.5;dz<=9.5;dz+=.5){
   const wx=yx+dx,wz=yz+dz,w=terrain.waterAt(wx,wz),d=w?w.level-terrain.heightAt(wx,wz):0;
   minYachtDepth=Math.min(minYachtDepth,d);if(d<=.90)shallow=true;
  }
  if(shallow)continue;
  const guestNav=createBoatWaterQuery({terrain,queryBoxes:()=>[pier,mooredObstacle]});
  const openWater={...boat,x:boat.x-12};if(!guestNav.sweep(boat,openWater,SMALL_LAUNCH).ok)continue;
  // Straight 6.3m runout after the downhill gate ramp before the first
  // direction change keeps the real wheelbase off the raised ramp edge.
  const lead=drivewayRamp.x1+6.3,leadPts=[];let badLead=false;
  for(let u=drivewayRamp.x1;u<=lead+.01;u+=.7){const h=terrain.heightAt(u,z);leadPts.push({x:u,z,y:h});
   if(terrain.waterAt(u,z,2.05)||survey.occupied.some(b=>within(b,u,z,2.1))||colliders.some(b=>within(b,u,z,2.1)&&b.maxY>h+.10&&b.minY<h+2.05))badLead=true;
  }
  if(badLead)continue;
  const path=walkApproach({x:lead,z},graph,terrain,survey.occupied,colliders);
  if(!path)continue;const approach=[...leadPts.slice(0,-1),...path];
  const accessBounds=approach.map(p=>({...orientedPlacementBox(p.x,p.z,4.4,4.4,0,p.y,2.05),id:'coastal-residence-access'}));
  // Secondary B1 vehicle entry. Its four-metre external spur joins the
  // already surveyed street-to-mansion approach without crossing the gate.
  const endX=x+29.8,endZ=z+GARAGE.rampZ,spur=[{x:x+34.8,z}];
  for(let a=0;a<=Math.PI/2+.001;a+=Math.PI/20)spur.push({x:endX+5*Math.cos(a),z:endZ+5*(1-Math.sin(a))});
  const garageEntry={x0:x+22.10,x1:endX,z:endZ,y0:y+.12,y1:terrain.heightAt(endX,endZ),half:1.65,spur:spur.map(p=>({...p,y:terrain.heightAt(p.x,p.z)}))};
  const spurSamples=[...garageEntry.spur];for(let xx=x+24.3;xx<=endX;xx+=.5)spurSamples.push({x:xx,z:endZ,y:terrain.heightAt(xx,endZ)});
  const garageSafe=Math.abs(garageEntry.y0-garageEntry.y1)/(garageEntry.x1-garageEntry.x0)<.19&&spurSamples.every(p=>!terrain.waterAt(p.x,p.z,2.1)&&!survey.occupied.some(b=>within(b,p.x,p.z,2.1))&&!colliders.some(b=>within(b,p.x,p.z,2.1)&&b.maxY>p.y+.10&&b.minY<p.y+2.4));
  const garageReserves=garageSafe?spurSamples.map(p=>({...orientedPlacementBox(p.x,p.z,4.4,4.4,0,p.y,2.05),id:'coastal-residence-B1-access'})):[];
  const courtyard={...bound,id:'coastal-residence-parcel'};
  const rearPath={minX:pier.minX,maxX:beachRamp.x1,minZ:pier.minZ-.1,maxZ:pier.maxZ+.1,id:'coastal-residence-pier-reserve'};
  survey.add(courtyard);survey.add(rearPath);for(const b of [...accessBounds,...garageReserves])survey.add(b);
  return{x,y,z,baseY,drivewayRamp,beachRamp,gate,rear,target,bounds:courtyard,access:approach,garageEntry:garageSafe?garageEntry:null,reserves:[courtyard,rearPath,...accessBounds,...garageReserves],pier,berth:{id:'villa',name:'Coastal Mansion',boat,walk},moored,mooredObstacle,yachtHull,minYachtDepth,parking:mansionParking()};
 }
 return null
}
