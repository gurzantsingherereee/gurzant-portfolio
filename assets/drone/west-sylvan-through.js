// Actual westward continuation bypassing the preserved market buildings.
// The former Sylvan highway railhead is moved along the same existing
// highway, not connected by a fake shortcut or forced change of train.
import {createMountainRail} from './mountain-rail.js';
import {makeMultiStopSchedule} from './multi-stop-rail.js';
import {sampleCountryRailRows as at} from './east-rail-corridor.js';
import {addTransferHandrails} from './west-foothill-rail.js';
const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),mix=(a,b,t)=>a+(b-a)*t,dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const side=(p,o)=>({x:p.x+p.dz*o,z:p.z-p.dx*o,y:p.y});
const hit=(b,x,z,r=0)=>x>=b.minX-r&&x<=b.maxX+r&&z>=b.minZ-r&&z<=b.maxZ+r;
const box=(x,y,z,w,h,l,kind)=>({minX:x-w/2,maxX:x+w/2,minY:y-h/2,maxY:y+h/2,minZ:z-l/2,maxZ:z+l/2,kind});
const overlaps=(a,b)=>a.minX<b.maxX&&a.maxX>b.minX&&a.minY<b.maxY&&a.maxY>b.minY&&a.minZ<b.maxZ&&a.maxZ>b.minZ;
function strip(points){const t=[];for(let i=1;i<points.length;i++){const a=points[i-1],b=points[i],al=side(a,-1.10),ar=side(a,1.10),bl=side(b,-1.10),br=side(b,1.10);t.push([al,bl,ar],[ar,bl,br])}return t;}
function walkPoints(controls){const points=[];let d=0;
 for(let i=1;i<controls.length;i++){const a=controls[i-1],b=controls[i],n=Math.ceil(dist(a,b)/.55);for(let j=i===1?0:1;j<=n;j++){const t=j/n,p={x:mix(a.x,b.x,t),y:mix(a.y,b.y,t),z:mix(a.z,b.z,t)};if(points.length)d+=dist(p,points.at(-1));points.push({...p,d});}}
 for(let i=0;i<points.length;i++){const a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)],l=dist(a,b)||1;points[i].dx=(b.x-a.x)/l;points[i].dz=(b.z-a.z)/l}return points;
}
function rounded(controls){const out=[controls[0]];for(let i=1;i<controls.length-1;i++){const a=controls[i-1],c=controls[i],b=controls[i+1],r=Math.min(3,dist(a,c)*.30,dist(c,b)*.30);if(r<.1){out.push(c);continue}const v=r/dist(a,c),w=r/dist(c,b),p={x:mix(c.x,a.x,v),y:mix(c.y,a.y,v),z:mix(c.z,a.z,v)},q={x:mix(c.x,b.x,w),y:mix(c.y,b.y,w),z:mix(c.z,b.z,w)};for(let j=0;j<=8;j++){const t=j/8,u=1-t;out.push({x:u*u*p.x+2*u*t*c.x+t*t*q.x,y:u*u*p.y+2*u*t*c.y+t*t*q.y,z:u*u*p.z+2*u*t*c.z+t*t*q.z})}}out.push(controls.at(-1));return out;}
function localNearest(rows,p,d0){let best=null;for(let d=d0-90;d<=d0+90;d+=.6){const a=at(rows,d),l=dist(a,p);if(!best||l<best.l)best={a,l}}return best.a}
function raisedApproach(rows,s,origin,controls,context,label){
 const {profile,roadSample,solidBounds,other,nearObstacles,fail}=context,crossD=s.d-41,cross=at(rows,crossD),top=cross.y+4.12,sign=-1;
 const edge={...side(cross,sign*6.3),y:top},center={...cross,y:top};
 const prep=[origin,...controls,edge];let total=0;for(let i=1;i<prep.length;i++)total+=dist(prep[i-1],prep[i]);
 let acc=0;for(let i=1;i<prep.length;i++){acc+=dist(prep[i-1],prep[i]);prep[i]={...prep[i],y:mix(origin.y,top,acc/total)}}
 const armStartD=crossD+1.05,armStart={...at(rows,armStartD),y:top},descent=[armStart];for(let d=armStartD+.65;d<s.d-15;d+=.65){const p=at(rows,d);descent.push({...p,y:mix(top,s.platformY,(d-armStartD)/(s.d-15-armStartD))})}
 const end={...at(rows,s.d-15),y:s.platformY},main=walkPoints(rounded([...prep,center])),arm=walkPoints([...descent,end]),points=[...main,...arm.map(p=>({...p,d:main.at(-1).d+dist(center,armStart)+p.d}))],c0={...cross,y:top},A={...side({...c0,x:c0.x-c0.dx*1.16,z:c0.z-c0.dz*1.16},-1.16),y:top},B={...side({...c0,x:c0.x-c0.dx*1.16,z:c0.z-c0.dz*1.16},1.16),y:top},C={...side({...c0,x:c0.x+c0.dx*1.16,z:c0.z+c0.dz*1.16},-1.16),y:top},D={...side({...c0,x:c0.x+c0.dx*1.16,z:c0.z+c0.dz*1.16},1.16),y:top};
 const a={points,triangles:[...strip(main),[A,C,B],[B,C,D],...strip(arm)],start:points[0],end:points.at(-1),length:points.at(-1).d,kind:'regional rail approach',manualSupports:true,supportBoxes:[],guardSegments:[],guardBoxes:[]};let probes=0,maxGrade=0,minTrain=Infinity;
 for(let i=0;i<points.length;i++){
  const p=points[i],q=points[i-1];if(q){const g=Math.abs(p.y-q.y)/(p.d-q.d);maxGrade=Math.max(maxGrade,g);if(g>.19)return fail(label+' footbridge grade',{p,g})}
  for(const o of [-1.08,-.5,0,.5,1.08]){const r=side(p,o),g=profile.heightAt(r.x,r.z),road=roadSample(r.x,r.z),body=box(r.x,r.y+.95,r.z,.2,1.85,.2,'walker');probes++;
   if(profile.waterAt(r.x,r.z,.2)||g>r.y+.06||(road&&p.d>5)||solidBounds.some(b=>overlaps(b,body))||other.some(l=>l.reserve(r.x,r.z,.25))||nearObstacles(r.x,r.z,2).some(b=>overlaps(b,body)))return fail(label+' access footprint',{p,r,g,road,solid:solidBounds.find(b=>overlaps(b,body))});
   const rail=localNearest(rows,r,crossD),lateral=(r.x-rail.x)*rail.dz-(r.z-rail.z)*rail.dx;
   if(Math.abs(Math.abs(lateral)-3.2)<1.3&&dist(rail,r)<5.3){const gap=r.y-.25-(rail.y+2.66);minTrain=Math.min(minTrain,gap);if(gap<.65)return fail(label+' train roof clearance',{p,r,rail,gap})}
  }
  if(i>5&&i<points.length-4&&i%10===0){const rail=localNearest(rows,p,crossD),lateral=(p.x-rail.x)*rail.dz-(p.z-rail.z)*rail.dx;if(Math.abs(Math.abs(lateral)-3.2)>1.8&&!roadSample(p.x,p.z)){
   const floor=Math.abs(lateral)<1.3&&dist(rail,p)<2?Math.max(profile.heightAt(p.x,p.z)-.12,rail.y-.07):profile.heightAt(p.x,p.z)-.12,h=p.y-.25-floor;
   if(h>.12){const b=box(p.x,floor+h/2,p.z,.43,h,.43,label+' bridge support');if(solidBounds.some(q=>overlaps(b,q)))return fail(label+' support',{b});a.supportBoxes.push(b);}
  }}
  if(q&&q.d>1.7&&p.d<a.length-1.7&&Math.abs(p.d-main.at(-1).d)>3.0&&Math.abs(q.d-main.at(-1).d)>3.0){for(const e of [-1,1]){const A=side({...q,y:q.y+.86},e*1.08),B=side({...p,y:p.y+.86},e*1.08);a.guardSegments.push({a:A,b:B});a.guardBoxes.push({kind:label+' footbridge railing',minX:Math.min(A.x,B.x)-.045,maxX:Math.max(A.x,B.x)+.045,minY:Math.min(q.y,p.y)+.02,maxY:Math.max(A.y,B.y)+.05,minZ:Math.min(A.z,B.z)-.045,maxZ:Math.max(A.z,B.z)+.045});}}
 }
 return {...a,survey:{maxGrade,minTrain,probes}};
}
export function planWestSylvanThrough(west,east,network,{profile,roadSample,sylvanRoad,solidBounds=[],nearObstacles=()=>[],debug=[]}){
 const fail=(reason,data={})=>{debug.push({reason,...data});return null};
 if(!west?.stations?.some(s=>s.id==='rail-west-ridge-market')||!east?.bridgeStart||!sylvanRoad?.sections)return fail('missing exact source services');
 const p=west.rows.at(-1),q=east.rows.reduce((a,b)=>Math.abs(b.d-373)<Math.abs(a.d-373)?b:a),cut=q.d,local=solidBounds.filter(b=>b.maxX>-19400&&b.minX<-18300&&b.maxZ>-8335&&b.minZ<-7800),other=network.lines.filter(l=>l.plan!==west&&l.plan!==east);
 const context={profile,roadSample,solidBounds:local,other,nearObstacles,fail},connector=[{...p}],M=dist(p,q),N=Math.ceil(M*1.5/.7);let probes=0,maxGrade=0,maxCurvature=0,minClear=Infinity,maxSupport=0;
 for(let i=1;i<=N;i++){const t=i/N,u=t*t,v=t*t*t,h=(a,b,da,db)=>(2*v-3*u+1)*a+(v-2*u+t)*M*da+(-2*v+3*u)*b+(v-u)*M*db,k=(a,b,da,db)=>(6*u-6*t)*a+(3*u-4*t+1)*M*da+(-6*u+6*t)*b+(3*u-2*t)*M*db,x=h(p.x,q.x,p.dx,q.dx),z=h(p.z,q.z,p.dz,q.dz),dx=k(p.x,q.x,p.dx,q.dx),dz=k(p.z,q.z,p.dz,q.dz),l=Math.hypot(dx,dz),last=connector.at(-1);connector.push({x,z,dx:dx/l,dz:dz/l,d:last.d+dist(last,{x,z}),y:mix(p.y,q.y,t)});}
 for(let i=0;i<connector.length;i++){const a=connector[i],b=connector[i-1];let floor=-Infinity;for(const off of [-5.8,-3.92,0,3.92,5.8]){const r=side(a,off);probes++;if(profile.waterAt(r.x,r.z,.35)||roadSample(r.x,r.z)||local.some(s=>hit(s,r.x,r.z,.4))||other.some(l=>l.reserve(r.x,r.z,.3))||nearObstacles(r.x,r.z,.3).some(b=>hit(b,r.x,r.z,.3)))return fail('connector footprint',{a,r});floor=Math.max(floor,profile.heightAt(r.x,r.z))}a.floor=floor;a.y=Math.max(a.y,floor+.86);if(b)maxCurvature=Math.max(maxCurvature,Math.acos(clamp(a.dx*b.dx+a.dz*b.dz,-1,1))/(a.d-b.d));}
 for(let j=0;j<2;j++){for(let i=1;i<connector.length;i++){const a=connector[i-1],b=connector[i];b.y=Math.max(b.y,a.y-.035*(b.d-a.d))}for(let i=connector.length-2;i>=0;i--){const a=connector[i],b=connector[i+1];a.y=Math.max(a.y,b.y-.035*(b.d-a.d))}}
 // Precisely reconnect to untouched guideways; no mismatched vertical seam.
 if(Math.abs(connector[0].y-p.y)>.001||Math.abs(connector.at(-1).y-q.y)>1e-4)return fail('fixed endpoint grade',{p,q,newStart:connector[0],newEnd:connector.at(-1)});
 connector[0].y=p.y;connector.at(-1).y=q.y;
 for(let i=0;i<connector.length;i++){const a=connector[i],b=connector[i-1];minClear=Math.min(minClear,a.y-a.floor);maxSupport=Math.max(maxSupport,a.y-profile.heightAt(a.x,a.z));if(b)maxGrade=Math.max(maxGrade,Math.abs(a.y-b.y)/(a.d-b.d))}
 if(maxGrade>.045||minClear<.85||maxCurvature>1/50||maxSupport>8)return fail('track geometry',{maxGrade,minClear,maxCurvature,maxSupport});
 const offset=connector.at(-1).d-cut,tail=east.rows.filter(r=>r.d>cut).map(r=>({...r,d:r.d+offset})),rows=[...west.rows.slice(0,-1),...connector,...tail],length=east.length+offset;
 const target=east.rows.reduce((a,b)=>Math.abs(b.d-448)<Math.abs(a.d-448)?b:a),stationD=target.d+offset;
 // Level the real relocated station across its island, preserving sampled
 // track elevation outside 32m either side of the stop.
 const affected=tail.filter(r=>Math.abs(r.d-stationD)<=35),level=Math.max(...affected.filter(r=>Math.abs(r.d-stationD)<=18).map(r=>r.y));
 for(const r of affected){const w=clamp((35-Math.abs(r.d-stationD))/17);r.y=mix(r.y,level,w);}
 for(let i=1;i<affected.length;i++)if(Math.abs(affected[i].y-affected[i-1].y)/(affected[i].d-affected[i-1].d)>.045001)return fail('station flattening grade',{a:affected[i-1],b:affected[i]});
 const a=at(rows,stationD),market=west.stations[3],station={...east.stations[0],...a,index:4,y:level+.91,platformY:level+.91,arrival:{...east.stations[0].arrival,x:a.x,z:a.z,y:level+.935,yaw:Math.atan2(-a.dx,-a.dz)}};
 const oldApproach=west.approaches[3],oldMouth=oldApproach.start,marketControls=[{x:oldMouth.x,z:oldMouth.z+42},{x:oldMouth.x,z:oldMouth.z+52}];
 const marketAccess=raisedApproach(rows,market,oldMouth,marketControls,context,'West Ridge market');if(!marketAccess)return null;
 // New physical highway entrance lies on the original continuous highway;
 // old entrance is retained as a real road-connected walking point.
 const cross=at(rows,station.d-41),choices=sylvanRoad.sections.map(r=>side(r,3.65)).filter(r=>dist(r,cross)<58&&roadSample(r.x,r.z)).sort((a,b)=>dist(a,cross)-dist(b,cross));let stationAccess=null;
 for(const c of choices){const road=roadSample(c.x,c.z),scratch=[],newContext={...context,fail:(reason,data)=>{scratch.push({reason,...data});return null}};stationAccess=raisedApproach(rows,station,{...c,y:road.y},[],newContext,'West Ridge highway interchange');if(stationAccess)break;debug.push(...scratch.slice(0,1));}
 if(!stationAccess)return fail('no safe same-highway station entrance',{cross,choices:choices.length});
 station.access=stationAccess.start;
 const stations=[...west.stations,station,...east.stations.slice(1).map(s=>({...s,d:s.d+offset}))].map((s,index)=>({...s,index}));
 const pierDs=[...west.pierDs];for(let d=p.d+4;d<connector.at(-1).d;d+=7.5){const r=at(rows,d);for(const dx of [-1.05,0,1.05])for(const dz of [-1.05,0,1.05])if(profile.waterAt(r.x+dx,r.z+dz,.2)||roadSample(r.x+dx,r.z+dz)||local.some(b=>hit(b,r.x+dx,r.z+dz,.25)))return fail('connector pier footprint',{r,dx,dz});pierDs.push(d)}pierDs.push(...east.pierDs.filter(d=>d>cut).map(d=>offset+d));
 const travel=[...west.multiStop.travel,Math.ceil((station.d-market.d)/12),Math.ceil((stations[5].d-stations[4].d)/32),east.multiStop.travel[1]],ride=travel.reduce((a,b)=>a+b,0),period=2*(ride+7*travel.length)+14;
 // Preserve all original bridges and station access features except two
 // now-intermediate terminal ramps which genuinely need grade separation.
 const platformRanges=[...west.platformRanges.slice(0,3),[market.d-42,market.d+14],[station.d-42,station.d+14],...east.platformRanges.slice(1).map(([a,b])=>[a+offset,b+offset])];
 return {...west,rootName:'AIR Mountain Overlook – West Ridge – Sylvan through railway',rows,stations,length,serviceLength:length-28,travel:ride+7*(travel.length-1),period,multiStop:makeMultiStopSchedule(stations,travel,period),pierDs,bridgePiers:east.bridgePiers,railStructures:east.railStructures,bridgeStart:east.bridgeStart+offset,platformRanges,approaches:[...west.approaches.slice(0,3),marketAccess,stationAccess,...east.approaches.slice(1),...west.approaches.slice(4)],heritageStations:east.stations.map(s=>s.id),bridgeSurvey:east.bridgeSurvey,accessSurvey:east.accessSurvey,formerTerminal:east.formerTerminal,maxGrade:Math.max(west.maxGrade,east.maxGrade,maxGrade),maxCurvature:Math.max(west.maxCurvature,east.maxCurvature,maxCurvature),minClear:Math.min(west.minClear,east.minClear,minClear),maxSupport:Math.max(west.maxSupport,east.maxSupport,maxSupport),probes:west.probes+east.probes+probes,westSylvanJoin:{oldMarket:p,oldSylvan:east.rows[0],oldCut:q,connectorMetres:connector.at(-1).d-p.d,connectorRows:connector.length,probes,minClear,maxGrade,minRadius:1/maxCurvature,marketAccess:marketAccess.survey,stationAccess:stationAccess.survey,formerHighwayEntrance:east.approaches[0].start,newHighwayEntrance:stationAccess.start,stationRelocation:dist(east.stations[0],station)},mapAccessPaths:[...(west.mapAccessPaths||[]),marketAccess.points,stationAccess.points]};
}
export function activateWestSylvanThrough(network,opts){
 const west=network?.lines?.find(l=>l.plan?.serviceId==='north-ridge-west-through'),east=network?.lines?.find(l=>l.plan?.serviceId==='west-ridge-sylvan-east-bank');if(!west||!east)return network;
 const plan=planWestSylvanThrough(west.plan,east.plan,network,opts);if(!plan)return network;
 const line=createMountainRail(network.root,{...opts,plan});if(!line)return network;
 addTransferHandrails(line,{approaches:[plan.approaches[0]]});
 line.root.userData.railSurvey={stations:plan.stations,approaches:plan.approaches.map(a=>a.points),length:plan.length,travel:plan.travel,legTravel:plan.multiStop.travel,joinSurvey:plan.joinSurvey,westSylvanJoin:plan.westSylvanJoin,bridgeStart:plan.bridgeStart,mapAccessPaths:plan.mapAccessPaths};
 const old=network.lines.slice(),i=old.indexOf(west),j=old.indexOf(east),next=old.filter(l=>l!==west&&l!==east);next.splice(Math.min(i,j),0,line);
 network.lines.splice(0,network.lines.length,...next);network.stations.splice(0,network.stations.length,...next.flatMap(l=>l.stations));network.mapPaths.splice(0,network.mapPaths.length,...next.flatMap(l=>l.mapPaths));
 Object.assign(network.stats,{stations:network.stations.length,guidewayTracks:next.reduce((n,l)=>n+l.stats.guidewayTracks,0),trainCount:next.reduce((n,l)=>n+l.stats.trainCount,0),length:next.reduce((n,l)=>n+l.stats.length,0),walkMetres:next.reduce((n,l)=>n+l.stats.walkMetres,0)});
 west.dispose();east.dispose();network.westSylvanThrough=line;return network;
}
