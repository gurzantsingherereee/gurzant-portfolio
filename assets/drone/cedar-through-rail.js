// A real, first OPEN through-service on existing physical Cedar rail + East
// Country rail. Do not call this a continental circuit. The 28m connection is
// surveyed, built and ray-checked before either end buffer or old train is
// hidden. Existing passenger approaches, station meshes and unrelated lines
// remain owned by the original network. No teleport or hidden line transfer.
import * as T from 'three';
import {regionalJourneyStage} from './rail-travel.js';
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),mix=(a,b,t)=>a+(b-a)*t,mod=(x,n)=>((x%n)+n)%n;
const smooth=t=>t*t*(3-2*t),HALF_LENGTH=5.05,HALF_WIDTH=1.17,HEIGHT=2.66;
const DWELL=7,PERIOD=600,HEADWAY=300,NAME='AIR Cedar – East Country direct through service';
const A=792,B=820,Z=-1280,RAIL_Y=20.65;
const hasId=(l,id)=>l?.stations?.some(s=>s.id===id);
const COACH_SPACING=10.65,COACH_OFFSETS=[-COACH_SPACING,0,COACH_SPACING];
const near=(a,b,eps=.005)=>Math.abs(a-b)<eps;
const hit=(b,x,z,r=0)=>x>=b.minX-r&&x<=b.maxX+r&&z>=b.minZ-r&&z<=b.maxZ+r;
const overlap=(a,b)=>a.minX<b.maxX-1e-5&&a.maxX>b.minX+1e-5&&a.minY<b.maxY-1e-5&&a.maxY>b.minY+1e-5&&a.minZ<b.maxZ-1e-5&&a.maxZ>b.minZ+1e-5;
const box=(x,y,z,w,h,d,kind)=>({minX:x-w/2,maxX:x+w/2,minY:y-h/2,maxY:y+h/2,minZ:z-d/2,maxZ:z+d/2,kind});
const buffer=b=>['Terminal buffer stop','Rail buffer stop'].includes(b.kind)&&
 (Math.abs((b.minX+b.maxX)/2-A)<.5||Math.abs((b.minX+b.maxX)/2-B)<.5)&&
 Math.abs((b.minZ+b.maxZ)/2-Z)<4;
const legacyTrain=b=>['regional passenger train','Mountain passenger train'].includes(b.kind);
function connectorSample(x){const f=clamp((x-A)/(B-A),0,1),u=smooth(f);return{x,z:Z,y:RAIL_Y,dx:1,dz:0,lane:mix(3,3.2,u),laneSlope:.2*6*f*(1-f)/(B-A),bedHalf:mix(5.1,5.45,u),bedTop:mix(0,-.07,u),ballastTop:mix(.055,.015,u),ballastHalf:mix(1.375,1.42,u),railTop:mix(.235,.232,u),railHalf:mix(.065,.055,u),railDepth:mix(.15,.115,u),d:x-A}}
// The original Cedar street ramp crossed the running lane only AFTER its
// terminal buffer. Connecting that buffer with a rail would therefore put
// its existing feet/approach in the moving train. A real raised public
// overpass must REPLACE this ramp and the adjacent flat center walkway.
function walkLine(controls){
 const points=[];let d=0;
 for(let i=1;i<controls.length;i++){const a=controls[i-1],b=controls[i],n=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/.7);for(let k=i===1?0:1;k<=n;k++){const t=k/n,p={x:mix(a.x,b.x,t),z:mix(a.z,b.z,t),y:mix(a.y,b.y,t)};if(points.length)d+=Math.hypot(p.x-points.at(-1).x,p.z-points.at(-1).z);points.push({...p,d})}}
 for(let i=0;i<points.length;i++){const a=points[Math.max(0,i-1)],b=points[Math.min(i+1,points.length-1)],l=Math.hypot(b.x-a.x,b.z-a.z)||1;Object.assign(points[i],{dx:(b.x-a.x)/l,dz:(b.z-a.z)/l})}
 return points;
}
function pedestrianStrip(rows){
 const tri=[],side=(p,a)=>({x:p.x+p.dz*a,y:p.y,z:p.z-p.dx*a});
 for(let i=1;i<rows.length;i++){const a=rows[i-1],b=rows[i],al=side(a,-1.1),ar=side(a,1.1),bl=side(b,-1.1),br=side(b,1.1);tri.push([al,bl,ar],[ar,bl,br])}return tri;
}
function proposePedestrianOverpass(west,east,{profile,roadSample,solids,retiring,debug}){
 const origin=west.stations[1].access;
 const obstacles=(x,z,r=3)=>[...solids,...west.nearObstacles(x,z,r),...east.nearObstacles(x,z,r)].filter(b=>!retiring.has(b)&&!legacyTrain(b)&&!buffer(b));
 for(const cx of [810,808,812]){
  const top=24.35,westEnd=cx-18.1,eastEnd=cx+18.1,controls=[{...origin},{x:780,z:-1253},{x:cx,z:-1259},{x:cx,z:-1273}],length=controls.slice(1).reduce((n,p,i)=>n+Math.hypot(p.x-controls[i].x,p.z-controls[i].z),0);
  let d=0;for(let i=1;i<controls.length;i++){d+=Math.hypot(controls[i].x-controls[i-1].x,controls[i].z-controls[i-1].z);controls[i].y=mix(origin.y,top,d/length)}
  controls.push({x:cx,z:Z+1.1,y:top});
  const paths=[walkLine(controls),walkLine([{x:cx-1.1,z:Z,y:top},{x:westEnd,z:Z,y:west.stations[1].y}]),walkLine([{x:cx+1.1,z:Z,y:top},{x:eastEnd,z:Z,y:east.stations[0].y}])];
  const deck=[{x:cx-1.1,y:top,z:Z-1.1},{x:cx+1.1,y:top,z:Z-1.1},{x:cx-1.1,y:top,z:Z+1.1},{x:cx+1.1,y:top,z:Z+1.1}],deckTri=[[deck[0],deck[2],deck[1]],[deck[1],deck[2],deck[3]]];
  let rejection=null,probes=0,maxGrade=0,minOverRail=Infinity;
  for(let arm=0;arm<paths.length&&!rejection;arm++)for(let i=0;i<paths[arm].length&&!rejection;i++){const p=paths[arm][i],q=paths[arm][i-1],grade=q?Math.abs(p.y-q.y)/(p.d-q.d):0;maxGrade=Math.max(maxGrade,grade);
   if(grade>.19){rejection={reason:'walk grade',p,grade};break}
   for(const offset of [-1.08,-.6,0,.6,1.08]){
    const x=p.x+p.dz*offset,z=p.z-p.dx*offset,h=profile.heightAt(x,z),street=roadSample(x,z);probes++;
    if(profile.waterAt(x,z,.2)||(!Number.isFinite(h))||(arm===0&&p.d>3.3&&street&&p.y-.25-street.y<4.5)||p.y<h-.05){rejection={reason:'walk floor or roadway',x,z,y:p.y,h,street};break}
    const body=box(x,p.y+.95,z,.22,1.85,.22,'Pedestrian clearance'),block=obstacles(x,z).find(b=>overlap(b,body));
    if(block){rejection={reason:'walk obstruction',x,z,y:p.y,block};break}
    if(x>=A&&x<=B&&Math.abs(Math.abs(z-Z)-connectorSample(x).lane)<1.17){minOverRail=Math.min(minOverRail,p.y-.25-RAIL_Y-HEIGHT);if(minOverRail<.55){rejection={reason:'rail head clearance',x,z,y:p.y};break}}
   }
  }
  if(rejection){debug?.push({reason:'overpass candidate',cx,...rejection});continue}
  const supports=[],addSupport=(x,z,y)=>{
   let ground=profile.heightAt(x,z)-.12;const w=west.walkSurface(x,z),e=east.walkSurface(x,z);for(const f of [w,e])if(f?.kind==='regional rail platform')ground=Math.max(ground,f.y);
   if(x>A&&x<B&&Math.abs(z-Z)<1.2)ground=Math.max(ground,RAIL_Y+connectorSample(x).bedTop);
   const h=y-.25-ground;if(h<=.1)return true;if(h>10)return false;
   const p=box(x,ground+h/2,z,.65,h,.65,'Cedar pedestrian overpass column');
   const blocked=obstacles(x,z).find(b=>overlap(b,p));if(blocked){debug?.push({reason:'support obstacle',p,blocked,w,e});return false;}
   if(x>=A&&x<=B&&Math.abs(Math.abs(z-Z)-connectorSample(x).lane)<1.55)return false;
   supports.push(p);return true;
  };
  for(const [index,rows] of paths.entries())for(let i=7;i<rows.length-5;i+=9){const p=rows[i];if(index===0&&roadSample(p.x,p.z))continue;if(!addSupport(p.x,p.z,p.y)){rejection={reason:'pedestrian support',p};break}}
  if(!rejection&&!addSupport(cx,Z,top))rejection={reason:'pedestrian center support'};
  if(rejection){debug?.push({reason:'overpass candidate',cx,...rejection});continue}
  const triangles=[...paths.flatMap(pedestrianStrip),...deckTri];
  return {cx,top,paths,triangles,supports,probes,maxGrade,minOverRail,origin,westEnd:{x:westEnd,z:Z,y:west.stations[1].y},eastEnd:{x:eastEnd,z:Z,y:east.stations[0].y}};
 }
 return null;
}
export function planCedarThroughRail(network,{profile,roadSample,solidBounds=[],debug=null}={}){
 const fail=(reason,data)=>{debug?.push({reason,...data});return null};const west=network?.lines?.find(l=>hasId(l,'rail-cedar-junction')),east=network?.lines?.find(l=>hasId(l,'rail-cedar-country-interchange')&&hasId(l,'rail-east-country-railhead'));
 if(!west||!east||!profile?.heightAt||!profile?.waterAt||typeof roadSample!=='function'||!east.setExternalTrainSampler||!west.approachObstacles||!east.approachObstacles)return fail('source lines',{west:!!west,east:!!east,hook:!!east?.setExternalTrainSampler});
 const c=west.plan?.config,r=east.plan?.rows,first=r?.[0];
 if(!c||!first||!near(c.MAX,A)||!near(c.Z,Z)||!near(west.plan.railY,RAIL_Y)||!near(first.x,B)||!near(first.z,Z)||!near(first.y,RAIL_Y)||!near(first.dx,1)||!near(first.dz,0))return fail('endpoints',{c,first,westY:west.plan.railY});
 const solids=solidBounds.filter(b=>b.maxX>=A-20&&b.minX<=B+18&&b.maxZ>=Z-8&&b.minZ<=Z+40),ground={min:Infinity,max:-Infinity,probes:0};
 const retiring=new Set([...west.approachObstacles(1),...east.approachObstacles(0)]),overpass=proposePedestrianOverpass(west,east,{profile,roadSample,solids,retiring,debug});if(!overpass)return fail('pedestrian overpass survey',{retiring:retiring.size});
 const rows=[];
 for(let i=0;i<=56;i++){const x=A+i*.5,p=connectorSample(x);rows.push(p);
  for(let k=0;k<=28;k++){const z=Z-5.6+k*.4,h=profile.heightAt(x,z);
   if(!Number.isFinite(h)||profile.waterAt(x,z,.35)||roadSample(x,z)||solids.some(b=>hit(b,x,z,.25)))return fail('ground',{x,z,h});
   ground.min=Math.min(ground.min,h);ground.max=Math.max(ground.max,h);ground.probes++;
  }
  for(const sign of [-1,1]){
   // Exact body envelope (short existing East Country scenic rolling stock).
   // Buffer candidates are only ignored for this validation: they remain
   // installed until the geometry and same-train timetable are proven.
   const z=Z+sign*p.lane,sweep=box(x,RAIL_Y+(.2+HEIGHT)/2,z,HALF_LENGTH*2,HEIGHT-.2,HALF_WIDTH*2,'Train clearance survey');
   const obstacles=[...west.nearObstacles(x,z,6.5),...east.nearObstacles(x,z,6.5),...solids];
   const obstruction=obstacles.find(b=>!retiring.has(b)&&!buffer(b)&&!legacyTrain(b)&&overlap(b,sweep));if(obstruction)return fail('train envelope',{x,z,sweep,obstruction});
  }
 }
 if(RAIL_Y-.64-ground.max<.75)return fail('ground clearance',{ground});
 const pierRows=[];
 for(const x of [796,804,812,816])for(const sign of [-1,1]){
  const z=Z+sign*connectorSample(x).lane,groundY=profile.heightAt(x,z)-.12,h=RAIL_Y-.64-groundY;if(!(h>.1&&h<9))return fail('pier height',{x,z,h});
  const p=box(x,groundY+h/2,z,.85,h,.85,'Cedar rail connector pier');
  const obstruction=[...solids,...west.nearObstacles(x,z,2),...east.nearObstacles(x,z,2)].find(b=>!retiring.has(b)&&!buffer(b)&&!legacyTrain(b)&&overlap(b,p));if(obstruction)return fail('pier footprint',{x,z,p,obstruction});
  pierRows.push({x,y:groundY+h/2,z,h,bounds:p});
 }
 const westRows=[];for(let x=c.MIN;x<A;x+=2)westRows.push({x,z:Z,y:RAIL_Y,dx:1,dz:0,d:x-c.MIN,lane:3,laneSlope:0});
 const cut=west.plan.length,gap=B-A,offset=cut+gap,allRows=[...westRows,...rows.slice(0,-1).map(p=>({...p,d:cut+p.d})),...r.map(p=>({...p,d:offset+p.d,lane:3.2,laneSlope:0}))];
 const stations=[...west.stations.map(s=>({...s,dx:1,dz:0,d:s.x-c.MIN,platformY:s.y})),...east.stations.map(s=>({...s,d:offset+s.d}))].map((s,index)=>({...s,index}));
 const travel=[c.TRAVEL,Math.ceil((stations[2].d-stations[1].d)/6),east.plan.travel];
 const sequence=[0,1,2,3,2,1,0],events=[];let at=0;
 for(let i=0;i<sequence.length;i++){const a=sequence[i],b=sequence[i+1],direction=i<3?1:-1,start=at,depart=start+DWELL,arrive=b===undefined?depart:depart+travel[Math.min(a,b)];events.push({a,b,direction,start,depart,arrive});at=arrive;}
 if(at>=PERIOD||!travel.every(v=>Number.isFinite(v)&&v>0)||stations.some((s,i)=>i&&s.d<=stations[i-1].d))return fail('schedule',{at,travel,stations});
 return{serviceId:'cedar-east-through',rootName:NAME,west,east,rows,allRows,stations,travel,events,period:PERIOD,headway:HEADWAY,offset,length:offset+east.plan.length,ground,pierRows,overpass,walkMetres:west.stats.walkMetres+east.stats.walkMetres};
}
function sampleRows(rows,d){let lo=0,hi=rows.length-1;while(lo+1<hi){const m=(lo+hi)>>1;if(rows[m].d<=d)lo=m;else hi=m}const a=rows[lo],b=rows[hi],t=clamp((d-a.d)/(b.d-a.d||1),0,1),dx=mix(a.dx,b.dx,t),dz=mix(a.dz,b.dz,t),l=Math.hypot(dx,dz)||1;
 return{x:mix(a.x,b.x,t),z:mix(a.z,b.z,t),y:mix(a.y,b.y,t),dx:dx/l,dz:dz/l,grade:(b.y-a.y)/(b.d-a.d||1),lane:mix(a.lane,b.lane,t),laneSlope:mix(a.laneSlope,b.laneSlope,t),d}}
// Each coach follows the actual track curve, never the centre coach's
// straight tangent. All distances are on the same immutable physical route.
function coachPoseAt(plan,d,lane){
 const p=sampleRows(plan.allRows,d),sign=lane===0?1:-1,x=p.x-p.dz*sign*p.lane,z=p.z+p.dx*sign*p.lane;
 const vx=p.dx-p.dz*sign*p.laneSlope,vz=p.dz+p.dx*sign*p.laneSlope,l=Math.hypot(vx,vz)||1,dx=vx/l,dz=vz/l;
 return{...p,x,z,dx,dz,yaw:Math.atan2(-dz,dx)};
}
// A rigid railway coach bridges the curve on its two actual bogie
// centres (+/-3.15m), not a pitch kink at an arbitrary centre sample.
// Use the physical bogie chord for precise body yaw/grade/height.
function longCoachPoseAt(plan,d,lane){
 const p=coachPoseAt(plan,d,lane),a=coachPoseAt(plan,d-3.15,lane),b=coachPoseAt(plan,d+3.15,lane),l=Math.hypot(b.x-a.x,b.z-a.z)||1,dx=(b.x-a.x)/l,dz=(b.z-a.z)/l;
 return{...p,x:(a.x+b.x)/2,y:(a.y+b.y)/2,z:(a.z+b.z)/2,dx,dz,grade:(b.y-a.y)/l,yaw:Math.atan2(-dz,dx)};
}
function stopDistance(plan,index){return plan.longConsist?.stopDistances?.[index]??plan.stations[index].d}
// Exact horizontal rectangle-vs-axis-aligned obstacle SAT. Unlike a whole
// rotated train AABB this does not falsely block the narrow curved island.
function bodyOverlap(p,b,lo=-HALF_LENGTH,hi=HALF_LENGTH){
 const h=(hi-lo)/2,a=(lo+hi)/2,x=p.x+p.dx*a,z=p.z+p.dz*a,y=p.y+p.grade*a,dy=Math.abs(p.grade)*h;
 if(y+.42-dy>=b.maxY-.00001||y+HEIGHT+dy<=b.minY+.00001)return false;
 const w=HALF_WIDTH,cx=(b.minX+b.maxX)/2,cz=(b.minZ+b.maxZ)/2,bx=(b.maxX-b.minX)/2,bz=(b.maxZ-b.minZ)/2,X=x-cx,Z=z-cz;
 if(Math.abs(X)>bx+h*Math.abs(p.dx)+w*Math.abs(p.dz)||Math.abs(Z)>bz+h*Math.abs(p.dz)+w*Math.abs(p.dx))return false;
 return Math.abs(X*p.dx+Z*p.dz)<h+bx*Math.abs(p.dx)+bz*Math.abs(p.dz)-.00001&&Math.abs(-X*p.dz+Z*p.dx)<w+bx*Math.abs(p.dz)+bz*Math.abs(p.dx)-.00001;
}
function surveyLongConsist(plan,geometry,opts={}){
 // Keep the previous station/access coordinates. Only stop centre distances
 // move inward to leave true clearance from the two retained terminal buffers.
 const stopDistances=plan.stations.map((s,i)=>i===0?Math.max(s.d,17.25):i===3?Math.min(s.d,plan.length-18.3):s.d);
 const first=stopDistances[0]-COACH_SPACING,last=stopDistances.at(-1)+COACH_SPACING,minimumEndGap=Math.min(first-HALF_LENGTH,plan.length-last-HALF_LENGTH);
 const fail=(reason,data={})=>{opts.debug?.push({reason:'long consist '+reason,...data});return null};
 if(minimumEndGap<1.1)return fail('retained buffer clearance',{minimumEndGap});
 const retiring=new Set([...plan.west.approachObstacles(1),...plan.east.approachObstacles(0)]),cells=new Map(),cell=20,index=b=>{if(!b||!Number.isFinite(b.minX)||!Number.isFinite(b.maxX)||!Number.isFinite(b.minZ)||!Number.isFinite(b.maxZ)||b.maxX-b.minX>3000||b.maxZ-b.minZ>3000)return;for(let x=Math.floor(b.minX/cell);x<=Math.floor(b.maxX/cell);x++)for(let z=Math.floor(b.minZ/cell);z<=Math.floor(b.maxZ/cell);z++){const q=x+','+z,a=cells.get(q)||[];if(!cells.has(q))cells.set(q,a);a.push(b)}};
 for(const b of [...(opts.solidBounds||[]),...geometry.solids])index(b);
 function nearby(p){const out=new Set([...plan.west.nearObstacles(p.x,p.z,8),...plan.east.nearObstacles(p.x,p.z,8)]);for(let x=Math.floor((p.x-8)/cell);x<=Math.floor((p.x+8)/cell);x++)for(let z=Math.floor((p.z-8)/cell);z<=Math.floor((p.z+8)/cell);z++)for(const b of cells.get(x+','+z)||[])out.add(b);return [...out].filter(b=>!retiring.has(b)&&!buffer(b)&&!legacyTrain(b));}
 // The old curved guideway collider intentionally spans several rows
 // with an AABB, including taller uphill corners that aren't actual mesh.
 // Survey the exact authored strip heights in its place; no other solid
 // is excluded. Linear centre sections have the actual strip top at y<=0.
 const ownBed=b=>['Mountain rail bed','Actual two-track elevated bed','Cedar rail connector deck'].includes(b.kind);
 function bedAt(x,z,d){
  const rows=plan.allRows;let lo=0,hi=rows.length-1;while(lo+1<hi){const mid=(lo+hi)>>1;if(rows[mid].d<=d)lo=mid;else hi=mid}
  let best=null,bd=Infinity;
  for(let i=Math.max(0,lo-12);i<Math.min(rows.length-1,hi+12);i++){const a=rows[i],b=rows[i+1],vx=b.x-a.x,vz=b.z-a.z,l=vx*vx+vz*vz;if(!l)continue;const t=clamp(((x-a.x)*vx+(z-a.z)*vz)/l,0,1),q=Math.hypot(x-a.x-vx*t,z-a.z-vz*t);if(q<bd){bd=q;best={y:mix(a.y,b.y,t),distance:q}}}
  return best;
 }
 let swept=0,obstacleTests=0,groundProbes=0,platformChecks=0,bedProbes=0,minBedGap=Infinity,minCouplingGap=Infinity,minRoof=Infinity;
 for(let d=first;d<=last+.001;d=Math.min(last,d+.8)){for(let lane=0;lane<2;lane++){
  const p=longCoachPoseAt(plan,d,lane),obstacles=nearby(p);
  // A conservative piecewise body envelope across the grade, checked
  // against actual static railway and every neighbouring indexed solid.
  for(let i=0;i<10;i++){const lo=-HALF_LENGTH+i*HALF_LENGTH*.2,hi=lo+HALF_LENGTH*.2;
   for(const b of obstacles){obstacleTests++;if(!ownBed(b)&&bodyOverlap(p,b,lo,hi))return fail('body obstacle',{d,lane,p,b,lo,hi});}
  }
  for(let u=-HALF_LENGTH;u<=HALF_LENGTH+.01;u+=HALF_LENGTH/5)for(const v of [-HALF_WIDTH,0,HALF_WIDTH]){
   const x=p.x+p.dx*u-p.dz*v,z=p.z+p.dz*u+p.dx*v,b=bedAt(x,z,d+u),gap=p.y+p.grade*u+.38-(b?.y??Infinity);bedProbes++;minBedGap=Math.min(minBedGap,gap);
   if(b?.distance>5.5||gap<.12)return fail('physical guideway bed/underbody',{d,lane,x,z,b,gap});
  }
  for(const u of [-HALF_LENGTH,0,HALF_LENGTH])for(const v of [-HALF_WIDTH,0,HALF_WIDTH]){
   const x=p.x+p.dx*u-p.dz*v,z=p.z+p.dz*u+p.dx*v,y=p.y+p.grade*u,h=opts.profile.heightAt(x,z);groundProbes++;
   if(!Number.isFinite(h)||h>y+.14)return fail('ground intersects body',{d,lane,x,z,y,h});
   const over=geometry.floorAt(x,z);if(over){const gap=over.y-.25-(y+HEIGHT);if(gap>0)minRoof=Math.min(minRoof,gap);if(gap<.5&&over.y>y+.2)return fail('overbridge roof',{d,lane,x,z,y,over,gap});}
  }
  swept++;
 }if(d===last)break;}
 for(let d=stopDistances[0];d<=stopDistances.at(-1)+.001;d=Math.min(stopDistances.at(-1),d+1)){
  for(let lane=0;lane<2;lane++){const ps=COACH_OFFSETS.map(o=>longCoachPoseAt(plan,d+o,lane));
   for(let i=1;i<ps.length;i++){const a=ps[i-1],b=ps[i],ux=a.dx+b.dx,uz=a.dz+b.dz,l=Math.hypot(ux,uz),x=ux/l,z=uz/l;
    const projection=p=>HALF_LENGTH*Math.abs(x*p.dx+z*p.dz)+HALF_WIDTH*Math.abs(-x*p.dz+z*p.dx);
    const gap=(b.x-a.x)*x+(b.z-a.z)*z-projection(a)-projection(b);minCouplingGap=Math.min(minCouplingGap,gap);
    if(gap<.08)return fail('adjacent coach envelopes meet',{d,lane,gap});
   }
  }if(d===stopDistances.at(-1))break;
 }
 // Open doors only for trains whose three doorways stand beside real
 // island platform, on both lanes. A coach centre never changes stations.
 for(let i=0;i<4;i++)for(let lane=0;lane<2;lane++)for(const off of COACH_OFFSETS){
  const p=longCoachPoseAt(plan,stopDistances[i]+off,lane),sign=lane===0?-1:1,side=p.lane-1.2;
  for(const along of [-.45,0,.45]){const x=p.x+p.dx*along-p.dz*sign*side,z=p.z+p.dz*along+p.dx*sign*side,y=p.y+.91;const f=plan.west.walkSurface(x,z,{priorY:y+.025})||plan.east.walkSurface(x,z,{priorY:y+.025});
   platformChecks++;if(f?.kind!=='regional rail platform'||Math.abs(f.y-y)>.12)return fail('door is not beside island',{i,lane,off,p,x,z,y,f});
  }
 }
 return{stopDistances,coachCount:3,consistLength:2*COACH_SPACING+2*HALF_LENGTH,minimumEndGap,minCouplingGap,minRoof,swept,obstacleTests,groundProbes,platformChecks,bedProbes,minBedGap};
}
export function cedarThroughTrainState(plan,t,lane){
 const clock=mod(t+lane*plan.headway,plan.period),e=plan.events.find(e=>clock<e.arrive),a=e?.a??0,direction=e?.direction??1,dwell=!!e&&clock<e.depart,door=dwell?clamp(Math.min(clock-e.start,e.depart-clock)/.6,0,1):0;
 let d=stopDistance(plan,a),velocity=0;
 if(e&&!dwell&&e.b!==undefined){const dt=e.arrive-e.depart,k=clamp((clock-e.depart)/dt,0,1),dist=stopDistance(plan,e.b)-d;d+=dist*smooth(k);velocity=Math.abs(6*k*(1-k)*dist/dt)}
 const p=(plan.longConsist?longCoachPoseAt:coachPoseAt)(plan,d,lane),{dx,dz}=p,meta={bodyLength:10,dwell,door,station:dwell?a:null,direction,lane,trackOffset:p.lane,velocity,clock:t,trainId:'cedar-through-'+lane};
 const coaches=plan.longConsist?COACH_OFFSETS.map((o,coach)=>{const c=longCoachPoseAt(plan,d+o,lane);return{...c,...meta,coach,tangent:[c.dx*direction,c.grade*direction,c.dz*direction]}}):null;
 return{...p,...meta,tangent:[dx*direction,p.grade*direction,dz*direction],...(coaches?{coaches,consistLength:plan.longConsist.consistLength}:{})};
}
export function planCedarThroughJourney(plan,spot,destination,t){
 const a=plan.stations.find(s=>s.id===spot?.station?.id),b=plan.stations.find(s=>s.id===destination);
 if(!a||!b||a===b||!Number.isFinite(t))return null;
 const dir=Math.sign(b.index-a.index),i=plan.events.findIndex(e=>e.a===a.index&&e.b!==undefined&&Math.sign(e.b-e.a)===dir),from=plan.events[i],to=plan.events.slice(i+1).find(e=>e.a===b.index);if(!from||!to)return null;
 let best=null;
 for(let lane=0;lane<2;lane++){const base=from.start-lane*plan.headway,n=Math.floor((t-base)/plan.period);let shift=n*plan.period-lane*plan.headway;
  if(t>=from.depart+shift-.65)shift+=plan.period;
  const j={line:'regional-shuttle',serviceId:plan.serviceId,from:a,to:b,lane,boardAt:Math.max(t,from.start+shift+.65),departAt:from.depart+shift,stopAt:to.start+shift,arriveAt:to.start+shift+.65,period:plan.period,through:true};
  if(!best||j.boardAt<best.boardAt)best=j;
 }
 return best;
}
export function cedarThroughJourneyPose(plan,ride,t){
 if(!ride||ride.serviceId!==plan.serviceId)return null;const train=cedarThroughTrainState(plan,t,ride.lane),stage=regionalJourneyStage(ride,train,t),sign=train.direction,head=train.coaches?.[sign<0?0:2]||train,position=[head.x+head.dx*sign*5.15,head.y+1.85+head.grade*sign*5,head.z+head.dz*sign*5.15],target=[position[0]+head.dx*sign*18,position[1]+head.grade*sign*12,position[2]+head.dz*sign*18];
 return{stage,train,position,target,fov:60,station:stage==='arrived'?ride.to.name:train.dwell?plan.stations[train.station]?.name:null,underground:false,arrival:stage==='arrived'?ride.to.arrival:null};
}
function createConnectorGeometry(parent,plan){
 const root=new T.Group();root.name='Actual Cedar through railway connection';parent.add(root);
 const geos=[],mats=[],solids=[],railMeshes=[],rows=plan.rows;
 const mat=(color,roughness=.85,metalness=0)=>{const m=new T.MeshStandardMaterial({color,roughness,metalness,side:T.DoubleSide});mats.push(m);return m};
 const bed=mat(0x8c8d80),stone=mat(0x66675d),rock=mat(0x888477),rail=mat(0x909a9e,.32,.72),tie=mat(0x51504a),unit=new T.BoxGeometry(1,1,1);geos.push(unit);
 function strip(a,b,m,name,track=false){const pos=[];for(let i=1;i<rows.length;i++){const p=rows[i-1],q=rows[i],al=a(p),ar=b(p),bl=a(q),br=b(q);pos.push(...al,...bl,...ar,...ar,...bl,...br)}const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.computeVertexNormals();g.computeBoundingSphere();geos.push(g);const o=new T.Mesh(g,m);o.name=name;o.receiveShadow=true;root.add(o);if(track)railMeshes.push(o);return o}
 const point=(p,z,y)=>[p.x,p.y+y,p.z+z];
 strip(p=>point(p,-p.bedHalf,p.bedTop),p=>point(p,p.bedHalf,p.bedTop),bed,'Cedar continuous rail bed');
 strip(p=>point(p,-p.bedHalf,-.64),p=>point(p,p.bedHalf,-.64),stone,'Cedar rail deck underside');
 for(const side of [-1,1])strip(p=>point(p,side*p.bedHalf,p.bedTop),p=>point(p,side*p.bedHalf,-.64),stone,'Cedar continuous rail fascia');
 for(let i=1;i<rows.length;i++){const a=rows[i-1],b=rows[i];solids.push(box((a.x+b.x)/2,RAIL_Y+(-.64+Math.max(a.bedTop,b.bedTop))/2,Z,b.x-a.x,Math.max(a.bedTop,b.bedTop)+.64,2*Math.max(a.bedHalf,b.bedHalf),'Cedar rail connector deck'))}
 for(const side of [-1,1]){
  strip(p=>point(p,side*p.lane-p.ballastHalf,p.ballastTop),p=>point(p,side*p.lane+p.ballastHalf,p.ballastTop),rock,'Cedar continuous ballast');
  for(let x=A+.25;x<B;x+=.62){const p=connectorSample(x),o=new T.Mesh(unit,tie);o.position.set(x,p.y+.075,p.z+side*p.lane);o.scale.set(.19,.12,2.23);o.rotation.y=-Math.atan2(side*p.laneSlope,1);o.name='Cedar rail sleeper';root.add(o)}
  for(const gauge of [-.72,.72]){
   strip(p=>point(p,side*p.lane+gauge-p.railHalf,p.railTop),p=>point(p,side*p.lane+gauge+p.railHalf,p.railTop),rail,'Cedar actual through running rail',true);
   for(const edge of [-1,1])strip(p=>point(p,side*p.lane+gauge+edge*p.railHalf,p.railTop),p=>point(p,side*p.lane+gauge+edge*p.railHalf,p.railTop-p.railDepth),rail,'Cedar running rail web');
  }
 }
 for(const p of plan.pierRows){const o=new T.Mesh(unit,stone);o.position.set(p.x,p.y,p.z);o.scale.set(.85,p.h,.85);o.name='Surveyed Cedar rail connector pier';root.add(o);solids.push(p.bounds)}
 // Exact walk mesh matches the surveyed triangles and the collision floor.
 const walkPos=plan.overpass.triangles.flatMap(t=>t.flatMap(p=>[p.x,p.y,p.z]));
 const walkGeo=new T.BufferGeometry();walkGeo.setAttribute('position',new T.Float32BufferAttribute(walkPos,3));walkGeo.computeVertexNormals();walkGeo.computeBoundingSphere();geos.push(walkGeo);
 const walkDeck=new T.Mesh(walkGeo,bed);walkDeck.name='Actual Cedar public pedestrian overbridge';walkDeck.receiveShadow=true;root.add(walkDeck);
 const railEdges=[],walkBoards=[];
 const side=(p,a)=>({x:p.x+p.dz*a,y:p.y,z:p.z-p.dx*a});
 function guard(a,b){const o=new T.Mesh(unit,rail),len=Math.hypot(b.x-a.x,b.z-a.z,b.y-a.y),v=new T.Vector3(b.x-a.x,b.y-a.y,b.z-a.z);o.name='Cedar overbridge protective rail';o.position.set((a.x+b.x)/2,(a.y+b.y)/2+.85,(a.z+b.z)/2);o.scale.set(len,.10,.065);o.quaternion.setFromUnitVectors(new T.Vector3(1,0,0),v.normalize());o.updateMatrix();railEdges.push(o.matrix.clone());const r=.035;solids.push({minX:Math.min(a.x,b.x)-r,maxX:Math.max(a.x,b.x)+r,minY:Math.min(a.y,b.y)+.78,maxY:Math.max(a.y,b.y)+.92,minZ:Math.min(a.z,b.z)-r,maxZ:Math.max(a.z,b.z)+r,kind:'Cedar overbridge guardrail'});}
 function fascia(a,b){const pa=[a.x,a.y,a.z],pb=[b.x,b.y,b.z],qa=[a.x,a.y-.25,a.z],qb=[b.x,b.y-.25,b.z];walkBoards.push(...pa,...qa,...pb,...pb,...qa,...qb)}
 for(const path of plan.overpass.paths)for(let i=1;i<path.length;i++)for(const sign of [-1,1]){
  const a=side(path[i-1],sign*1.1),b=side(path[i],sign*1.1);guard(a,b);fascia(a,b);
 }
 const cx=plan.overpass.cx,top=plan.overpass.top;guard({x:cx-1.1,y:top,z:Z-1.1},{x:cx+1.1,y:top,z:Z-1.1});fascia({x:cx-1.1,y:top,z:Z-1.1},{x:cx+1.1,y:top,z:Z-1.1});
 const guards=new T.InstancedMesh(unit,rail,railEdges.length);guards.name='Instanced Cedar public overbridge protective rails';railEdges.forEach((m,i)=>guards.setMatrixAt(i,m));guards.instanceMatrix.needsUpdate=true;root.add(guards);
 const wallGeo=new T.BufferGeometry();wallGeo.setAttribute('position',new T.Float32BufferAttribute(walkBoards,3));wallGeo.computeVertexNormals();geos.push(wallGeo);root.add(new T.Mesh(wallGeo,stone));
 for(const p of plan.overpass.supports){const o=new T.Mesh(unit,stone);o.name=p.kind;o.position.set((p.minX+p.maxX)/2,(p.minY+p.maxY)/2,(p.minZ+p.maxZ)/2);o.scale.set(p.maxX-p.minX,p.maxY-p.minY,p.maxZ-p.minZ);root.add(o);solids.push(p)}
 const floorAt=(x,z,opts={})=>{if(x<776||x>831||z<Z-1.2||z>-1243)return null;let best=null;for(const [a,b,c] of plan.overpass.triangles){const den=(b.z-c.z)*(a.x-c.x)+(c.x-b.x)*(a.z-c.z);if(Math.abs(den)<1e-8)continue;const u=((b.z-c.z)*(x-c.x)+(c.x-b.x)*(z-c.z))/den,v=((c.z-a.z)*(x-c.x)+(a.x-c.x)*(z-c.z))/den;if(u<-.00001||v<-.00001||u+v>1.00001)continue;const y=u*a.y+v*b.y+(1-u-v)*c.y;if(Number.isFinite(opts.priorY)&&Math.abs(y-opts.priorY+.025)>.5||Number.isFinite(opts.spawnFromY)&&y>opts.spawnFromY+.1)continue;if(!best||y>best.y)best={y,kind:'regional rail approach'}}return best};
 root.updateMatrixWorld(true);
 const ray=new T.Raycaster(),seams=[],oldRails=[],newRails=[];
 plan.west.root.traverse(o=>{if(o.name==='Continuous running rail')oldRails.push(o)});plan.east.root.traverse(o=>{if(o.name==='Actual continuous curved running rail')newRails.push(o)});
 const railSet=[...oldRails,...railMeshes,...newRails];let probes=0,maxError=0;
 plan.west.root.updateMatrixWorld(true);plan.east.root.updateMatrixWorld(true);
 for(const x of [A-.01,A+.01,...Array.from({length:56},(_,i)=>A+.25+i*.5),B-.01,B+.01])for(const side of [-1,1])for(const gauge of [-.72,.72]){
  const p=connectorSample(x),z=Z+side*p.lane+gauge;ray.set(new T.Vector3(x,100,z),new T.Vector3(0,-1,0));const hit=ray.intersectObjects(railSet,false)[0],error=Math.abs((hit?.point.y??Infinity)-(RAIL_Y+p.railTop));maxError=Math.max(maxError,error);probes++;
 }
 let walkError=0,walkProbes=0;for(const tri of plan.overpass.triangles)for(const weights of [[.33,.33,.34],[.65,.2,.15],[.15,.65,.2]]){const q={x:tri.reduce((n,p,i)=>n+p.x*weights[i],0),z:tri.reduce((n,p,i)=>n+p.z*weights[i],0)},f=floorAt(q.x,q.z);ray.set(new T.Vector3(q.x,100,q.z),new T.Vector3(0,-1,0));const h=ray.intersectObject(walkDeck)[0];walkError=Math.max(walkError,Math.abs((h?.point.y??Infinity)-(f?.y??-Infinity)));walkProbes++}const verified=railMeshes.length===4&&oldRails.length===4&&newRails.length>0&&maxError<.004&&walkProbes>100&&walkError<.001;
 function dispose(){root.removeFromParent();geos.forEach(g=>g.dispose());mats.forEach(m=>m.dispose())}
 return{root,solids,railMeshes,dispose,verified,probes,maxError,floorAt,walkError,walkProbes};
}
// Create only after all original lines were planned and surveyed. Fail closed,
// with all original buffers/trains/destination lists intact if any new
// geometry or schedule condition fails. Existing line objects stay available
// to survey and map callers; only connected service receives through tickets.
export function activateCedarThroughRail(network,opts){
 if(!network||network.cedarThrough)return network;
 const plan=planCedarThroughRail(network,opts);if(!plan)return network;
 const geometry=createConnectorGeometry(network.root,plan);
 if(!geometry.verified){opts?.debug?.push({reason:'geometry verification',probes:geometry.probes,maxError:geometry.maxError,walkError:geometry.walkError,walkProbes:geometry.walkProbes});geometry.dispose();return network}
 // This is additive and fail-closed: retain the verified short service
 // unless the entire surveyed longer body + all station door checks pass.
 if(plan.east.setExternalConsist&&opts.longConsist!==false)plan.longConsist=surveyLongConsist(plan,geometry,opts);
 const stationById=new Map(plan.stations.map(s=>[s.id,s]));
 const west=plan.west,east=plan.east,bufferMeshes=[],oldTrains=[];
 for(const l of [west,east])l.root.traverse(o=>{if(o.name==='Terminal buffer stop'&&(l===west?Math.abs(o.position.x-A)<.5:Math.abs(o.position.x-B)<.5))bufferMeshes.push(o);if(l===west&&/^Actual regional passenger carriage [01]$/.test(o.name))oldTrains.push(o)});
 // Check actual timetable and gates before disabling the old end buffers.
 const proof=planCedarThroughJourney(plan,{station:plan.stations[0]},plan.stations[3].id,0),rev=planCedarThroughJourney(plan,{station:plan.stations[3]},plan.stations[0].id,0);
 if(bufferMeshes.length!==4||oldTrains.length!==2||!proof||!rev||cedarThroughJourneyPose(plan,proof,proof.arriveAt).stage!=='arrived'||cedarThroughJourneyPose(plan,rev,rev.arriveAt).stage!=='arrived'){geometry.dispose();return network}
 if(plan.longConsist&&!east.setExternalConsist(true)){opts?.debug?.push({reason:'actual coupled render groups unavailable, retain short service'});plan.longConsist=null;}
 // Preserve exact old objects for cleanup/rollback; remove their physical
 // collider contributions only for these two joined ends and legacy trains.
 west.setApproachDisabled(1,true);east.setApproachDisabled(0,true);bufferMeshes.forEach(o=>{o.visible=false});oldTrains.forEach(o=>{o.visible=false});
 const westNear=west.nearObstacles,eastNear=east.nearObstacles,strip=b=>!buffer(b)&&!legacyTrain(b);
 west.nearObstacles=(...args)=>westNear(...args).filter(strip);
 east.nearObstacles=(...args)=>eastNear(...args).filter(strip);
 east.setExternalTrainSampler((clock,lane)=>cedarThroughTrainState(plan,clock,lane));
 const base={walk:network.walkSurface,near:network.nearObstacles,station:network.stationNear,destinations:network.destinationsFor,journey:network.planJourney,pose:network.journeyPose,update:network.update,reserve:network.reserve,dispose:network.dispose};let clock=0,closed=false;
 network.walkSurface=(x,z,o={})=>{const a=base.walk(x,z,o),b=geometry.floorAt(x,z,o);return !a?b:!b?a:a.y>b.y?a:b};
 network.stations=network.stations.map(s=>stationById.get(s.id)||s);
 network.mapPaths=[...network.mapPaths,plan.rows];
 network.mapWalks=[...network.lines.flatMap(l=>(l.plan.approaches||[]).filter((a,i)=>!(l===west&&i===1)&&!(l===east&&i===0)).map(a=>a.points||[])),...plan.overpass.paths];
 network.stationNear=s=>{const p=base.station(s);return stationById.has(p?.station?.id)?{...p,station:stationById.get(p.station.id)}:p};
 network.destinationsFor=spot=>stationById.has(spot?.station?.id)?plan.stations.filter(s=>s.id!==spot.station.id):base.destinations(spot);
 network.planJourney=(spot,dest,t)=>stationById.has(spot?.station?.id)?planCedarThroughJourney(plan,spot,dest,t):base.journey(spot,dest,t);
 network.journeyPose=(j,t)=>j?.serviceId===plan.serviceId?cedarThroughJourneyPose(plan,j,t):base.pose(j,t);
 network.update=(t,state)=>{clock=Number.isFinite(t)?t:clock;return base.update(t,state)};
 network.reserve=(x,z,r=0)=>base.reserve(x,z,r)||x>=A-r-7.4&&x<=B+r+7.4&&Math.abs(z-Z)<7.4+r||x>=776-r&&x<=831+r&&z>=Z-1.8-r&&z<=-1243+r&&plan.overpass.paths.some(path=>path.some(p=>Math.hypot(x-p.x,z-p.z)<=1.8+r));
 network.nearObstacles=(x,z,r=8)=>{const out=[...base.near(x,z,r),...(x>=776-r&&x<=831+r&&z>=Z-7-r&&z<=-1243+r?geometry.solids.filter(b=>hit(b,x,z,r)):[])];
  for(let lane=0;lane<2;lane++){const t=cedarThroughTrainState(plan,clock,lane);if(Math.hypot(x-t.x,z-t.z)>r+24)continue;for(const p of t.coaches||[t]){if(Math.hypot(x-p.x,z-p.z)>r+12)continue;for(let i=0;i<10;i++){const along=(i+.5-5)*1.01,w=Math.abs(p.dx)*1.01+Math.abs(p.dz)*2.42,d=Math.abs(p.dz)*1.01+Math.abs(p.dx)*2.42,b=box(p.x+p.dx*along,p.y+p.grade*along+HEIGHT/2,p.z+p.dz*along,w,HEIGHT+Math.abs(p.grade)*1.01,d,'Cedar through passenger train');if(hit(b,x,z,r))out.push(b)}}if(t.coaches)for(let i=1;i<t.coaches.length;i++){const a=t.coaches[i-1],b=t.coaches[i],ax=a.x+a.dx*5,az=a.z+a.dz*5,ay=a.y+.75+a.grade*5,bx=b.x-b.dx*5,bz=b.z-b.dz*5,by=b.y+.75-b.grade*5,link={minX:Math.min(ax,bx)-.1,maxX:Math.max(ax,bx)+.1,minZ:Math.min(az,bz)-.1,maxZ:Math.max(az,bz)+.1,minY:Math.min(ay,by)-.08,maxY:Math.max(ay,by)+.08,kind:'Cedar carriage coupler'};if(hit(link,x,z,r))out.push(link)}}
  return out};
 network.dispose=()=>{if(closed)return;closed=true;east.setExternalTrainSampler(null);east.setExternalConsist?.(false);west.setApproachDisabled(1,false);east.setApproachDisabled(0,false);west.nearObstacles=westNear;east.nearObstacles=eastNear;geometry.dispose();base.dispose()};
 network.cedarThrough={plan,geometry,stats:{length:plan.length,stations:4,trainCount:2,connectorMetres:B-A,probes:geometry.probes,maxRailError:geometry.maxError,walkError:geometry.walkError,walkProbes:geometry.walkProbes,headway:HEADWAY,departuresPerDayPerDirection:4,openLine:true,coachCount:plan.longConsist?.coachCount??1,...(plan.longConsist?{longConsist:plan.longConsist}:{})}};
 if(network.stats){network.stats.length+=B-A;network.stats.trainCount-=2;network.stats.cedarThroughStations=4;}
 network.update(0);
 return network;
}
