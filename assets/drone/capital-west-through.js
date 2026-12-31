// Continuous regional western rail from the real North Quarter interchange.
// The old 31m gap climbs 9.5m and turns >90°; never connect its endpoints
// by a segment. Replace the approaches with a surveyed elevated turn and
// join the original rail beyond the steep section, retaining stable stops.
import {createMountainRail} from './mountain-rail.js';
import {makeMultiStopSchedule} from './multi-stop-rail.js';
import {sampleCountryRailRows as at} from './east-rail-corridor.js';
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),mix=(a,b,t)=>a+(b-a)*t,dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const side=(p,o)=>({x:p.x+p.dz*o,z:p.z-p.dx*o,y:p.y});
const hit=(b,x,z,r=0)=>x>=b.minX-r&&x<=b.maxX+r&&z>=b.minZ-r&&z<=b.maxZ+r;
const box=(x,y,z,w,h,l,kind)=>({minX:x-w/2,maxX:x+w/2,minY:y-h/2,maxY:y+h/2,minZ:z-l/2,maxZ:z+l/2,kind});
const overlaps=(a,b)=>a.minX<b.maxX&&a.maxX>b.minX&&a.minY<b.maxY&&a.maxY>b.minY&&a.minZ<b.maxZ&&a.maxZ>b.minZ;
function tangents(points){return points.map((p,i)=>{const a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)],l=dist(a,b)||1;return {...p,dx:(b.x-a.x)/l,dz:(b.z-a.z)/l}})}
function strip(points){const t=[];for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i],al=side(a,-1.1),ar=side(a,1.1),bl=side(b,-1.1),br=side(b,1.1);t.push([al,bl,ar],[ar,bl,br])}return t}
function walkPoints(controls){const points=[];let d=0;for(let i=1;i<controls.length;i++){const a=controls[i-1],b=controls[i],n=Math.max(1,Math.ceil(dist(a,b)/.55));for(let j=i===1?0:1;j<=n;j++){const t=j/n,p={x:mix(a.x,b.x,t),z:mix(a.z,b.z,t),y:mix(a.y,b.y,t)};if(points.length)d+=dist(p,points.at(-1));points.push({...p,d})}}return tangents(points)}
function round(controls){const out=[controls[0]];for(let i=1;i<controls.length-1;i++){const a=controls[i-1],b=controls[i],c=controls[i+1],r=Math.min(3,dist(a,b)*.30,dist(b,c)*.30),u=r/(dist(a,b)||1),v=r/(dist(b,c)||1),p={x:mix(b.x,a.x,u),z:mix(b.z,a.z,u),y:mix(b.y,a.y,u)},q={x:mix(b.x,c.x,v),z:mix(b.z,c.z,v),y:mix(b.y,c.y,v)};for(let j=0;j<=8;j++){const t=j/8,k=1-t;out.push({x:k*k*p.x+2*k*t*b.x+t*t*q.x,z:k*k*p.z+2*k*t*b.z+t*t*q.z,y:k*k*p.y+2*k*t*b.y+t*t*q.y})}}out.push(controls.at(-1));return out}
function rampControls(controls,startY,endY){let L=0;for(let i=1;i<controls.length;i++)L+=dist(controls[i-1],controls[i]);let d=0;return controls.map((p,i)=>{if(i)d+=dist(controls[i-1],p);return {...p,y:mix(startY,endY,d/L)}})}
function landing(c,half=1.2){const A=side({...c,x:c.x-c.dx*half,z:c.z-c.dz*half},-half),B=side({...c,x:c.x-c.dx*half,z:c.z-c.dz*half},half),C=side({...c,x:c.x+c.dx*half,z:c.z+c.dz*half},-half),D=side({...c,x:c.x+c.dx*half,z:c.z+c.dz*half},half);return [[A,C,B],[B,C,D]]}
function walkway(points,triangles=strip(points)){return{points,triangles,start:points[0],end:points.at(-1),length:points.at(-1).d,kind:'regional rail approach',manualSupports:true,supportBoxes:[],guardSegments:[],guardBoxes:[]}}
function nearestSamples(rows){return rows.filter(p=>p.d<=620)}
function nearest(rows,p){let best=rows[0],D=Infinity;for(const r of rows){const k=(r.x-p.x)**2+(r.z-p.z)**2;if(k<D){D=k;best=r}}return {...best,distance:Math.sqrt(D)}}
function checkWalk(a,context,label,{old=false,terminal=false,corner=-Infinity,shared=false}={}){
 const {profile,roadSample,solidBounds,nearObstacles,other,surveyRows,fail}=context;let maxGrade=0,minTrain=Infinity,minRoad=Infinity,probes=0;
 for(let i=0;i<a.points.length;i++){const p=a.points[i],q=a.points[i-1];if(q){const g=Math.abs(p.y-q.y)/(p.d-q.d||1);maxGrade=Math.max(maxGrade,g);if(g>.19001)return fail(label+' grade',{p,g})}
  for(const o of [-1.08,-.5,0,.5,1.08]){const r=side(p,o),ground=profile.heightAt(r.x,r.z),street=roadSample(r.x,r.z),body=box(r.x,r.y+.95,r.z,.2,1.85,.2,'pedestrian');probes++;
   if(profile.waterAt(r.x,r.z,.2)||ground>r.y+.10||solidBounds.some(b=>overlaps(b,body))||nearObstacles(r.x,r.z,2).some(b=>overlaps(b,body)))return fail(label+' footprint',{p,r,ground,solid:solidBounds.find(b=>overlaps(b,body))});
   if(street){minRoad=Math.min(minRoad,r.y-.25-street.y);if(r.y-.25-street.y<5.2)return fail(label+' road clearance',{p,r,street})}
   // The old physical access deliberately starts on the other real island.
   if(!old&&p.d>6&&other.some(l=>l.reserve(r.x,r.z,.20)))return fail(label+' other rail footprint',{p,r});
   const n=nearest(surveyRows,r),lateral=(r.x-n.x)*n.dz-(r.z-n.z)*n.dx;
   if(n.distance<5.7&&Math.abs(Math.abs(lateral)-3.2)<1.3){const gap=r.y-.25-(n.y+2.66);minTrain=Math.min(minTrain,gap);if(gap<.65)return fail(label+' train clearance',{p,r,n,gap})}
  }
  if(i>5&&i<a.points.length-4&&i%10===0){const n=nearest(surveyRows,p),lateral=(p.x-n.x)*n.dz-(p.z-n.z)*n.dx;if(n.distance<5.6&&Math.abs(Math.abs(lateral)-3.2)<1.75)continue;
   if(roadSample(p.x,p.z)||other.some(l=>l.reserve(p.x,p.z,.25)))continue;
   const floor=n.distance<1.4?Math.max(profile.heightAt(p.x,p.z)-.12,n.y-.07):profile.heightAt(p.x,p.z)-.12,h=p.y-.25-floor;
   if(h>.12){const b=box(p.x,floor+h/2,p.z,.43,h,.43,label+' walkway column');if(solidBounds.some(q=>overlaps(b,q)))return fail(label+' walkway support',{b});a.supportBoxes.push(b)}
  }
  if(q&&q.d>(shared?3.1:1.7)&&p.d<a.length-(old?4:1.7)&&Math.abs(p.d-corner)>3&&Math.abs(q.d-corner)>3)for(const sign of [-1,1]){const A=side({...q,y:q.y+.86},sign*1.08),B=side({...p,y:p.y+.86},sign*1.08);a.guardSegments.push({a:A,b:B});a.guardBoxes.push({kind:label+' guardrail',minX:Math.min(A.x,B.x)-.045,maxX:Math.max(A.x,B.x)+.045,minY:Math.min(p.y,q.y)+.02,maxY:Math.max(A.y,B.y)+.05,minZ:Math.min(A.z,B.z)-.045,maxZ:Math.max(A.z,B.z)+.045});}
 }
 a.survey={maxGrade,minTrain,minRoad,probes};return a;
}
function overpass(rows,s,origin,controls,sign,context,label){
 // Approach from the outside lane, cross on an actual upper deck and
 // descend between the tracks beyond the existing island canopy.
 const crossD=s.d+41,c=at(rows,crossD),top=c.y+4.12,edge={...side(c,sign*6.3),y:top},center={...c,y:top},main=walkPoints(round(rampControls([origin,...controls,edge],origin.y,top).concat(center))),startD=crossD-1.05,armStart={...at(rows,startD),y:top},descent=[armStart];
 for(let d=startD-.65;d>s.d+15;d-=.65){const p=at(rows,d);descent.push({...p,y:mix(top,s.platformY,(startD-d)/(startD-s.d-15))})}
 const end={...at(rows,s.d+15),y:s.platformY},arm=walkPoints([...descent,end]),points=[...main,...arm.map(p=>({...p,d:main.at(-1).d+dist(center,armStart)+p.d}))],a=walkway(points,[...strip(main),...landing(center),...strip(arm)]);
 return checkWalk(a,context,label,{corner:main.at(-1).d,shared:true});
}
function combineWalk(a,b){const pts=[...a.points,...b.points.filter((p,i)=>i||dist(a.end,p)>.001).map(p=>({...p,d:a.length+dist(a.end,b.start)+p.d}))];return {...walkway(pts,[...a.triangles,...landing({...a.end,dx:1,dz:0}),...b.triangles]),supportBoxes:[...a.supportBoxes,...b.supportBoxes],guardSegments:[...a.guardSegments,...b.guardSegments],guardBoxes:[...a.guardBoxes,...b.guardBoxes],survey:{old:a.survey,new:b.survey}}}
export function planCapitalWestThrough(inter,west,network,{profile,roadSample,solidBounds=[],nearObstacles=()=>[],debug=[]}){
 const fail=(reason,data={})=>{debug.push({reason,...data});return null};if(inter?.config?.MAX!==82||inter.config.Z!==-1290||west?.stations?.[0]?.id!=='rail-westbound-transfer')return fail('surveyed source terminals changed');
 const other=network.lines.filter(l=>l.plan!==inter&&l.plan!==west),local=solidBounds.filter(b=>b.minX<130&&b.maxX>-220&&b.minZ<-1170&&b.maxZ>-1730),R=70,zCut=-1694,firstY=29,q=west.rows.reduce((a,b)=>Math.abs(b.z-zCut)<Math.abs(a.z-zCut)?b:a),x0=-131+R,z0=-1290,pts=[],L=82-x0;
 const append=(x,z,dx,dz)=>{const a=pts.at(-1);pts.push({x,z,dx,dz,d:a?a.d+dist(a,{x,z}):0})};
 for(let i=0,n=Math.ceil(L/.75);i<=n;i++)append(82-L*i/n,z0,-1,0);
 for(let i=1,n=Math.ceil(Math.PI*R/2/.75);i<=n;i++){const t=i/n*Math.PI/2;append(x0-R*Math.sin(t),z0-R*(1-Math.cos(t)),-Math.cos(t),-Math.sin(t))}
 for(let i=1,n=Math.ceil((z0-R-q.z)/.75);i<=n;i++)append(-131,z0-R-(z0-R-q.z)*i/n,0,-1);
 const s1=90,s2=pts.reduce((a,b)=>Math.abs(b.z+1385)<Math.abs(a.z+1385)?b:a).d,groups=[pts.filter(p=>p.d<=30),pts.filter(p=>Math.abs(p.d-s1)<=17),pts.filter(p=>Math.abs(p.d-s2)<=17)];let widthProbes=0,roadProbes=0;
 for(const p of pts){let h=-Infinity;for(const o of [-5.8,-3.92,0,3.92,5.8]){const r=side(p,o),v=roadSample(r.x,r.z);if(profile.waterAt(r.x,r.z,.3)||local.some(b=>hit(b,r.x,r.z,.25))||other.some(l=>l.reserve(r.x,r.z,.25)))return fail('connector track footprint',{p,r});const y=profile.heightAt(r.x,r.z);h=Math.max(h,y+.86,v?v.y+6.3:-Infinity);if(v)roadProbes++;widthProbes++;}p.floor=h;p.y=h;}
 for(const p of groups[0])p.y=Math.max(p.y,firstY);pts.at(-1).y=Math.max(pts.at(-1).y,q.y);
 for(let k=0;k<6;k++){for(const g of groups){const h=Math.max(...g.map(p=>p.y));for(const p of g)p.y=h}for(let i=1;i<pts.length;i++){const a=pts[i-1],b=pts[i];b.y=Math.max(b.y,a.y-.045*(b.d-a.d))}for(let i=pts.length-2;i>=0;i--){const a=pts[i],b=pts[i+1];a.y=Math.max(a.y,b.y-.045*(b.d-a.d))}}
 if(Math.abs(pts[0].y-firstY)>.001||Math.abs(pts.at(-1).y-q.y)>.001)return fail('fixed level endpoint',{a:pts[0],b:pts.at(-1),q});
 // Smooth convex vertical kinks without ever dropping beneath the
 // already-surveyed slope-limited floor envelope. Both functions are
 // 4.5% Lipschitz; their maximum is as well. The preserved final straight
 // grade is linear over the last 12m, so the old connection stays exact.
 const shift=pts.at(-1).d-q.d,vertical=[...pts.map(p=>({...p})),...west.rows.filter(p=>p.d>q.d&&p.d<q.d+14).map(p=>({...p,d:p.d+shift}))];for(const p of pts){const blend=[-6,-3,0,3,6].reduce((sum,e)=>sum+at(vertical,p.d+e).y,0)/5;p.y=Math.max(p.y,blend);}if(Math.abs(pts[0].y-firstY)>.001||Math.abs(pts.at(-1).y-q.y)>.001)return fail('vertical curve fixed endpoint',{a:pts[0],b:pts.at(-1),q});

 let maxGrade=0,maxCurvature=0,minClear=Infinity,minRoad=Infinity,maxSupport=0,worstGrade=null;for(let i=0;i<pts.length;i++){const p=pts[i],v=pts[i-1];if(v){const g=Math.abs(p.y-v.y)/(p.d-v.d);if(g>maxGrade){maxGrade=g;worstGrade={p,v,oldA:vertical[i],oldB:vertical[i-1]}}maxCurvature=Math.max(maxCurvature,Math.acos(clamp(p.dx*v.dx+p.dz*v.dz,-1,1))/(p.d-v.d))}for(const o of [-5.8,-3.92,0,3.92,5.8]){const r=side(p,o),road=roadSample(r.x,r.z);minClear=Math.min(minClear,p.y-profile.heightAt(r.x,r.z));if(road)minRoad=Math.min(minRoad,p.y-1-road.y)}maxSupport=Math.max(maxSupport,p.y-profile.heightAt(p.x,p.z));}
 if(maxGrade>.045001||maxCurvature>1/50||minClear<.85||minRoad<5.2||maxSupport>19)return fail('connector physical clearance',{maxGrade,maxCurvature,minClear,minRoad,maxSupport,worstGrade});
 const offset=pts.at(-1).d-q.d,rows=[...pts,...west.rows.filter(p=>p.d>q.d).map(p=>({...p,d:p.d+offset}))],length=west.length+offset;
 function station(original,d,index){const {minX,maxX,minZ,maxZ,...identity}=original,p=at(rows,d),y=p.y+.91;return {...identity,...p,index,y,platformY:y,arrival:{...original.arrival,x:p.x,z:p.z,y:y+.025,yaw:Math.atan2(-p.dx,-p.dz)}}}
 const north=station(inter.stations[1],12,0),mount=station(inter.stations[0],s1,1),westbound=station(west.stations[0],s2,2);
 const context={profile,roadSample,solidBounds:local,nearObstacles,other,surveyRows:nearestSamples(rows),fail};
 // Preserve the old North Quarter island entrance itself, but lengthen
 // the dry footbridge to reach the higher grade-separated terminal.
 const nOrigin=inter.approaches[1].start,nEnd={x:85.5,z:-1290,y:north.platformY},nControls=[nOrigin,{x:87.1,z:-1260},{x:87.1,z:-1271},{x:110,z:-1280},{x:110,z:-1300},{x:95,z:-1300},{x:91,z:-1290},nEnd];
 const nAccess=checkWalk(walkway(walkPoints(round(rampControls(nControls,nOrigin.y,north.platformY)))),context,'North Quarter access',{terminal:true});if(!nAccess)return null;
 // Old Mountain Overlook walking ramp is retained at original surveyed
 // elevation; its old rail island now becomes a real pedestrian landing.
 const old=inter.approaches[0],oldPoints=tangents(old.points),oldAccess=checkWalk(walkway(oldPoints,old.triangles),context,'Original mountain scenic approach',{old:true});if(!oldAccess)return null;
 const common={x:-149.2,z:-1290,y:26.31,dx:1,dz:0},oldWest=west.approaches[0].start;
 const mAccess=overpass(rows,mount,common,[{x:-148,z:-1280},{x:-120,z:-1280},{x:-80,z:-1280}],1,context,'Mountain interchange');if(!mAccess)return null;
 const westAccess=overpass(rows,westbound,oldWest,[{x:-146,z:-1330},{x:-145,z:-1395},{x:-145,z:-1425}],1,context,'Mountain westbound');if(!westAccess)return null;
 const shared=walkway(walkPoints([common,oldWest]),landing(common,1.65));const base=profile.heightAt(common.x,common.z)-.12,h=common.y-.25-base;if(h>.12)shared.supportBoxes.push(box(common.x,base+h/2,common.z,.55,h,.55,'Original access junction landing column'));shared.survey={maxGrade:0,minTrain:Infinity,minRoad:Infinity,probes:0};
 const fullMount=combineWalk(oldAccess,mAccess),stations=[north,mount,westbound,...west.stations.slice(1).map(s=>({...s,d:s.d+offset}))].map((s,index)=>({...s,index}));
 // Survey actual footing spacing, never put a support inside a street.
 const allowed=[];for(let d=3;d<pts.at(-1).d-1;d+=.5){const p=at(rows,d);let ok=true;for(const dx of [-1.15,0,1.15])for(const dz of [-1.15,0,1.15]){const x=p.x+dx,z=p.z+dz;if(profile.waterAt(x,z,.2)||roadSample(x,z)||local.some(b=>hit(b,x,z,.2))||other.some(l=>l.reserve(x,z,.3))||nearObstacles(x,z,.2).some(b=>hit(b,x,z,.2)))ok=false}if(ok)allowed.push(d)}
 if(!allowed.length||allowed[0]>8||allowed.at(-1)<pts.at(-1).d-8)return fail('connector footing endpoints',{allowed:allowed.length});
 const pierDs=[allowed[0]],bridgeSpans=[];while(pierDs.at(-1)<allowed.at(-1)){const a=pierDs.at(-1),b=allowed.filter(x=>x>a&&x<=a+7.5).at(-1)??allowed.find(x=>x>a);if(!Number.isFinite(b)||b-a>30)return fail('road span too long',{a,b});if(b-a>9)bridgeSpans.push({a,b});pierDs.push(b)}
 pierDs.push(...west.pierDs.filter(d=>d>q.d).map(d=>d+offset));
 const bridgeParts=[];for(const {a,b} of bridgeSpans){for(let d=a;d<b;d+=1.5){const p=at(rows,d),n=at(rows,Math.min(d+1.5,b)),u=side(p,-1.55),v=side(p,1.55),w=side(n,-1.55),x=side(n,1.55);bridgeParts.push({kind:'Capital railway overbridge girder',minX:Math.min(u.x,v.x,w.x,x.x),maxX:Math.max(u.x,v.x,w.x,x.x),minY:Math.min(p.y,n.y)-1,maxY:Math.max(p.y,n.y)-.63,minZ:Math.min(u.z,v.z,w.z,x.z),maxZ:Math.max(u.z,v.z,w.z,x.z)})}}
 const travel=[Math.ceil((mount.d-north.d)/10),Math.ceil((westbound.d-mount.d)/10),Math.ceil((stations[3].d-westbound.d)/16),...west.multiStop.travel.slice(1)],ride=travel.reduce((a,b)=>a+b,0),period=2*(ride+7*travel.length)+14;
 const platformRanges=[[0,30],[mount.d-17,mount.d+42],[westbound.d-17,westbound.d+42],...west.platformRanges.slice(1).map(([a,b])=>[a+offset,b+offset])],approaches=[nAccess,fullMount,westAccess,...west.approaches.slice(1,west.stations.length),...west.approaches.slice(west.stations.length),shared];
 // Stable access coordinates preserved; platform altitude/position changes
 // are explicit in the authoritative map and station data.
 north.access=nOrigin;mount.access=old.start;westbound.access=oldWest;stations[0].access=nOrigin;stations[1].access=old.start;stations[2].access=oldWest;
 const railStructures={parts:[...(west.railStructures?.parts||[]),...bridgeParts],cables:west.railStructures?.cables||[],colliders:[...(west.railStructures?.colliders||[]),...bridgeParts]};
 return {...west,rootName:'AIR North Quarter – Mountain Overlook – Sylvan through railway',rows,stations,length,serviceLength:length-26,travel:ride+7*(travel.length-1),period,multiStop:makeMultiStopSchedule(stations,travel,period),platformRanges,approaches,pierDs,railStructures,bridgeStart:west.bridgeStart+offset,maxGrade:Math.max(west.maxGrade,maxGrade),maxCurvature:Math.max(west.maxCurvature,maxCurvature),minClear:Math.min(west.minClear,minClear),maxSupport:Math.max(west.maxSupport,maxSupport),probes:west.probes+widthProbes,joinSurvey:west.joinSurvey?{...west.joinSurvey,cut:{...west.joinSurvey.cut,d:west.joinSurvey.cut.d+offset},join:west.joinSurvey.join+offset}:null,westSylvanJoin:west.westSylvanJoin?{...west.westSylvanJoin,oldMarket:{...west.westSylvanJoin.oldMarket,d:west.westSylvanJoin.oldMarket.d+offset}}:null,capitalWestJoin:{oldInterchange:inter.stations,oldWestbound:west.stations[0],cut:q,connectorMetres:pts.at(-1).d,connectorRows:pts.length,widthProbes,roadProbes,minClear,minRoad,maxGrade,minRadius:1/maxCurvature,maxSupport,bridgeSpans,nAccess:nAccess.survey,mAccess:mAccess.survey,westAccess:westAccess.survey,oldAccess:oldAccess.survey},mapAccessPaths:[...(west.mapAccessPaths||[]),nAccess.points,fullMount.points,westAccess.points]};
}
export function activateCapitalWestThrough(network,opts){
 const inter=network?.lines?.find(l=>l.plan?.config?.Z===-1290&&l.stations.some(s=>s.id==='rail-mountain-interchange')),west=network?.lines?.find(l=>l.plan?.serviceId==='north-ridge-west-through');if(!inter||!west)return network;
 const plan=planCapitalWestThrough(inter.plan,west.plan,network,opts);if(!plan)return network;
 const line=createMountainRail(network.root,{...opts,plan});if(!line)return network;
 line.root.userData.railSurvey={stations:plan.stations,approaches:plan.approaches.map(a=>a.points),length:plan.length,travel:plan.travel,legTravel:plan.multiStop.travel,joinSurvey:plan.joinSurvey,westSylvanJoin:plan.westSylvanJoin,capitalWestJoin:plan.capitalWestJoin,bridgeStart:plan.bridgeStart,mapAccessPaths:plan.mapAccessPaths};
 const old=network.lines.slice(),i=old.indexOf(inter),j=old.indexOf(west),next=old.filter(l=>l!==inter&&l!==west);next.splice(Math.min(i,j),0,line);
 network.lines.splice(0,network.lines.length,...next);network.stations.splice(0,network.stations.length,...next.flatMap(l=>l.stations));network.mapPaths.splice(0,network.mapPaths.length,...next.flatMap(l=>l.mapPaths));
 Object.assign(network.stats,{stations:network.stations.length,guidewayTracks:next.reduce((n,l)=>n+l.stats.guidewayTracks,0),trainCount:next.reduce((n,l)=>n+l.stats.trainCount,0),length:next.reduce((n,l)=>n+l.stats.length,0),walkMetres:next.reduce((n,l)=>n+l.stats.walkMetres,0)});
 inter.dispose();west.dispose();network.capitalWestThrough=line;return network;
}

