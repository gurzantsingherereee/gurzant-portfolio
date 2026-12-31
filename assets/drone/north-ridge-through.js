// Physical West Foothill -> West Ridge connection. The two original
// terminal platforms are preserved as intermediate stops (one shifts
// laterally inside the surveyed dry corridor). No fake transfer or ticket.
import {createMountainRail} from './mountain-rail.js';
import {makeMultiStopSchedule} from './multi-stop-rail.js';
import {addTransferHandrails} from './west-foothill-rail.js';
const mix=(a,b,t)=>a+(b-a)*t,clamp=(t,a=0,b=1)=>Math.max(a,Math.min(b,t)),smooth=t=>t*t*(3-2*t),STEP=.75,WIDTH=5.65;
const hit=(b,x,z,r=.0)=>x>=b.minX-r&&x<=b.maxX+r&&z>=b.minZ-r&&z<=b.maxZ+r;
const overlap=(a,b)=>a.minX<b.maxX-1e-6&&a.maxX>b.minX+1e-6&&a.minY<b.maxY-1e-6&&a.maxY>b.minY+1e-6&&a.minZ<b.maxZ-1e-6&&a.maxZ>b.minZ+1e-6;
const box=(x,y,z,w,h,d,kind)=>({minX:x-w/2,maxX:x+w/2,minY:y-h/2,maxY:y+h/2,minZ:z-d/2,maxZ:z+d/2,kind});
const side=(p,o)=>({x:p.x+p.dz*o,z:p.z-p.dx*o,y:p.y});
function pointAt(rows,d){let a=0,b=rows.length-1;d=clamp(d,rows[0].d,rows[b].d);while(a+1<b){let m=(a+b)>>1;if(rows[m].d<=d)a=m;else b=m}const p=rows[a],q=rows[b],t=clamp((d-p.d)/(q.d-p.d||1)),dx=mix(p.dx,q.dx,t),dz=mix(p.dz,q.dz,t),l=Math.hypot(dx,dz)||1;return{x:mix(p.x,q.x,t),z:mix(p.z,q.z,t),y:mix(p.y,q.y,t),dx:dx/l,dz:dz/l,d,grade:(q.y-p.y)/(q.d-p.d||1)};}
function pointZ(rows,z){let a=0,b=rows.length-1;while(a+1<b){const m=(a+b)>>1;if(rows[m].z>=z)a=m;else b=m}const p=rows[a],q=rows[b],t=clamp((z-p.z)/(q.z-p.z||1));return pointAt(rows,mix(p.d,q.d,t));}
const strip=rows=>{const t=[];for(let i=1;i<rows.length;i++){const a=rows[i-1],b=rows[i],al=side(a,-1.1),ar=side(a,1.1),bl=side(b,-1.1),br=side(b,1.1);t.push([al,bl,ar],[ar,bl,br])}return t};
function walkLine(controls){const out=[];let d=0;for(let i=1;i<controls.length;i++){let a=controls[i-1],b=controls[i],l=Math.hypot(b.x-a.x,b.z-a.z),n=Math.max(1,Math.ceil(l/.55));for(let j=i===1?0:1;j<=n;j++){const t=j/n,p={x:mix(a.x,b.x,t),z:mix(a.z,b.z,t),y:mix(a.y,b.y,t)};if(out.length)d+=Math.hypot(p.x-out.at(-1).x,p.z-out.at(-1).z);out.push({...p,d})}}
 for(let i=0;i<out.length;i++){const a=out[Math.max(0,i-1)],b=out[Math.min(out.length-1,i+1)],l=Math.hypot(b.x-a.x,b.z-a.z)||1;out[i].dx=(b.x-a.x)/l;out[i].dz=(b.z-a.z)/l}return out;}
function deckPoint(rows,z){return pointZ(rows,z)}
function guardedApproach(points,triangles,kind='regional rail approach'){return{points,triangles,start:points[0],end:points.at(-1),length:points.at(-1).d,kind,manualSupports:true,supportBoxes:[],guardSegments:[],guardBoxes:[]}}
function addGuards(a,skip=1.4){for(let i=1;i<a.points.length;i++){const p=a.points[i-1],q=a.points[i];if(p.d<skip||q.d>a.length-skip)continue;for(const sign of [-1,1]){const A=side({...p,y:p.y+.86},sign*1.09),B=side({...q,y:q.y+.86},sign*1.09);a.guardSegments.push({a:A,b:B});a.guardBoxes.push({kind:'North Ridge pedestrian safety rail',minX:Math.min(A.x,B.x)-.045,maxX:Math.max(A.x,B.x)+.045,minY:Math.min(p.y,q.y)+.02,maxY:Math.max(A.y,B.y)+.05,minZ:Math.min(A.z,B.z)-.045,maxZ:Math.max(A.z,B.z)+.045})}}}
function surveyAccess(rows,old,ridge,{profile,roadSample,solidBounds,other,nearObstacles,fail}){
 const c=deckPoint(rows,-2625),top=86.40,origin=old.stations[1].access,step=deckPoint(rows,-2625);
 // Actual common paved road mouth retained. Rise alongside the road,
 // then cross only the eastern running lane above full train clearance.
 const elevControls=[{...origin},{x:-123,z:-2612},{x:-140,z:-2625},{x:c.x+6.1,z:c.z}],n=elevControls.slice(1).reduce((v,p,i)=>v+Math.hypot(p.x-elevControls[i].x,p.z-elevControls[i].z),0);
 let d=0;for(let i=1;i<elevControls.length;i++){d+=Math.hypot(elevControls[i].x-elevControls[i-1].x,elevControls[i].z-elevControls[i-1].z);elevControls[i].y=mix(origin.y,top,d/n)}
 elevControls.push({x:c.x,z:c.z,y:top});const main=walkLine(elevControls);
 const makeArm=(zEnd,platformY)=>{const z0=step.z+Math.sign(zEnd-step.z)*1.1,dist=Math.abs(zEnd-z0),count=Math.ceil(dist/.55),out=[];for(let j=0;j<=count;j++){const t=j/count,z=mix(z0,zEnd,t),p=deckPoint(rows,z);out.push({x:p.x,z:p.z,y:mix(top,platformY,t)})}return walkLine(out)};
 // Center-line arms match the gentle physical S curve; descend to the
 // pre-canopy platform edges exactly, never cross either running lane.
 const armN=makeArm(-2603.4,old.stations[1].platformY),armS=makeArm(-2646.6,ridge.stations[0].platformY);
 const mainA=guardedApproach(main,strip(main)),north=guardedApproach(armN,strip(armN)),south=guardedApproach(armS,strip(armS));
 const P=[{x:c.x-1.15,z:c.z-1.15,y:top},{x:c.x+1.15,z:c.z-1.15,y:top},{x:c.x-1.15,z:c.z+1.15,y:top},{x:c.x+1.15,z:c.z+1.15,y:top}],deckRows=walkLine([{x:c.x-1.15,z:c.z,y:top},{x:c.x+1.15,z:c.z,y:top}]),deck=guardedApproach(deckRows,[[P[0],P[2],P[1]],[P[1],P[2],P[3]]]);
 let probes=0,maxGrade=0,minClear=Infinity,minGround=Infinity;
 for(const [i,a] of [mainA,north,south,deck].entries()){
  for(let j=0;j<a.points.length;j++){const p=a.points[j],q=a.points[j-1];if(q){const g=Math.abs(p.y-q.y)/(p.d-q.d||1);maxGrade=Math.max(maxGrade,g);if(g>.19)return fail('walk grade',{i,p,g})}
   for(const o of [-1.08,-.5,0,.5,1.08]){const k=side(p,o),floor=profile.heightAt(k.x,k.z),street=roadSample(k.x,k.z);probes++;const body=box(k.x,k.y+.95,k.z,.2,1.85,.2,'walk');
    if(!Number.isFinite(floor)||profile.waterAt(k.x,k.z,.2)||(street&&i===0&&p.d>3.4)||floor>k.y+.06||solidBounds.some(b=>overlap(b,body))||other.some(l=>l.reserve(k.x,k.z,.2))||nearObstacles(k.x,k.z,2).some(b=>overlap(b,body)))return fail('walk clearance',{i,p,k,floor,street,hit:nearObstacles(k.x,k.z,2).filter(b=>overlap(b,body))});
    minGround=Math.min(minGround,k.y-floor);
    const rail=deckPoint(rows,k.z),lateral=(k.x-rail.x)*rail.dz-(k.z-rail.z)*rail.dx;
    if(Math.abs(Math.abs(lateral)-3.2)<1.30){const gap=k.y-.25-(rail.y+2.66);minClear=Math.min(minClear,gap);if(gap<.62)return fail('train overpass clearance',{i,k,rail,gap})}
   }
  }
  // Physical support posts only where not on either live lane. Centerline
  // arms rest on the actual guideway, not in its dynamic train envelope.
  if(i<3)for(let j=8;j<a.points.length-5;j+=12){const p=a.points[j],rail=deckPoint(rows,p.z),lateral=(p.x-rail.x)*rail.dz-(p.z-rail.z)*rail.dx;if(Math.abs(Math.abs(lateral)-3.2)<1.7||roadSample(p.x,p.z))continue;
   const floor=Math.abs(lateral)<1.45?Math.max(profile.heightAt(p.x,p.z)-.12,rail.y-.07):profile.heightAt(p.x,p.z)-.12,h=p.y-.25-floor;
   if(h>.12){const b=box(p.x,floor+h/2,p.z,.45,h,.45,'North Ridge bridge support');if(solidBounds.some(q=>overlap(q,b))||nearObstacles(p.x,p.z,2).some(q=>overlap(q,b)))return fail('walk support',{b});a.supportBoxes.push(b)}
  }
  if(i<3)addGuards(a,1.65);
 }
 // A junction-center column under the elevated landing stays between tracks.
 deck.supportBoxes.push(box(c.x,(c.y-.07+top-.25)/2,c.z,.52,top-.25-(c.y-.07),.52,'North Ridge center bridge column'));
 return {main:mainA,north,south,deck,stats:{maxGrade,minClear,minGround,probes},origin};
}
export function planNorthRidgeThrough(west,ridge,network,{profile,roadSample,solidBounds=[],nearObstacles=()=>[],debug=[]}={}){
 const fail=(reason,data={})=>{debug.push({reason,...data});return null};
 if(!west?.rows?.length||!ridge?.rows?.length||!profile?.heightAt||!profile?.waterAt||typeof roadSample!=='function')return fail('missing surveyed routes');
 const cut=west.rows.reduce((a,b)=>Math.abs(b.z+2480)<Math.abs(a.z+2480)?b:a),oldEnd=west.rows.at(-1),eastStart=ridge.rows[0];
 if(Math.abs(cut.x+131)>.02||Math.abs(cut.dx)>.01||Math.abs(oldEnd.x+131)>.02||Math.abs(oldEnd.z+2600)>.02||Math.abs(eastStart.x+155)>.02||Math.abs(eastStart.z+2650)>.02)return fail('exact endpoint changed',{cut,oldEnd,eastStart});
 const other=network.lines.filter(l=>l.plan!==west&&l.plan!==ridge),local=solidBounds.filter(b=>b.maxX>=-180&&b.minX<=-110&&b.maxZ>=-2710&&b.minZ<=-2440);
 const context={profile,roadSample,solidBounds:local,other,nearObstacles,fail},newRows=[{...cut}],append=(z1,x1,y1,curve)=>{const a=newRows.at(-1),N=Math.ceil(Math.abs(z1-a.z)/STEP);for(let i=1;i<=N;i++){const t=i/N,u=curve?smooth(t):t,z=mix(a.z,z1,t),x=mix(a.x,x1,u),y=mix(a.y,y1,u),dx=curve?(x1-a.x)*6*t*(1-t)/Math.abs(z1-a.z):0,l=Math.hypot(dx,1);newRows.push({x,y,z,dx:dx/l,dz:-1/l,d:newRows.at(-1).d+Math.hypot(x-newRows.at(-1).x,z-newRows.at(-1).z)})}};
 // Replace only the last 120m. A shallow 17m lateral bend then a level
 // station section; the remaining 7m real S curve over 50m is >50m radius.
 append(-2570,-148,oldEnd.y,true);append(-2600,-148,oldEnd.y,false);append(eastStart.z,eastStart.x,eastStart.y,true);
 let minClear=Infinity,maxGrade=0,maxCurvature=0,probes=0;
 for(let i=0;i<newRows.length;i++){const p=newRows[i],q=newRows[i-1];if(q){maxGrade=Math.max(maxGrade,Math.abs(p.y-q.y)/(p.d-q.d));maxCurvature=Math.max(maxCurvature,Math.acos(clamp(p.dx*q.dx+p.dz*q.dz,-1,1))/(p.d-q.d))}
  let floor=-Infinity;for(const o of [-WIDTH,-3.92,0,3.92,WIDTH]){const r=side(p,o);if(profile.waterAt(r.x,r.z,.35)||roadSample(r.x,r.z)||local.some(b=>hit(b,r.x,r.z,.25))||other.some(l=>l.reserve(r.x,r.z,.3))||nearObstacles(r.x,r.z,.3).some(b=>hit(b,r.x,r.z,.3)))return fail('track footprint',{p,r,obstacles:nearObstacles(r.x,r.z,.3)});floor=Math.max(floor,profile.heightAt(r.x,r.z));probes++}p.floor=floor;p.y=Math.max(p.y,floor+.86);
 }
 for(let pass=0;pass<2;pass++){for(let i=1;i<newRows.length;i++){const a=newRows[i-1],b=newRows[i];b.y=Math.max(b.y,a.y-.035*(b.d-a.d))}for(let i=newRows.length-2;i>=0;i--){const a=newRows[i],b=newRows[i+1];a.y=Math.max(a.y,b.y-.035*(b.d-a.d))}}
 // The continuous regrade must join the untouched existing rail at the
 // exact previous elevation and retain level platform stop clearances.
 if(Math.abs(newRows[0].y-cut.y)>.0001||Math.abs(newRows.at(-1).y-eastStart.y)>.0001)return fail('fixed-end grade rejoin',{start:newRows[0],end:newRows.at(-1),cut,eastStart});
 maxGrade=0;for(let i=0;i<newRows.length;i++){const p=newRows[i],q=newRows[i-1];minClear=Math.min(minClear,p.y-p.floor);if(q)maxGrade=Math.max(maxGrade,Math.abs(p.y-q.y)/(p.d-q.d));if(p.z<=-2572&&p.z>=-2600&&Math.abs(p.y-oldEnd.y)>.001)return fail('level station deck',{p})}
 if(minClear<.845||maxGrade>.045||maxCurvature>1/50)return fail('track geometry',{minClear,maxGrade,maxCurvature});
 const access=surveyAccess(newRows,west,ridge,context);if(!access)return null;
 const join=newRows.at(-1).d,tail=ridge.rows.slice(1).map(p=>({...p,d:p.d+join})),rows=[...west.rows.filter(p=>p.d<cut.d),...newRows,...tail],length=join+ridge.length,mid=pointZ(newRows,-2586);
 const stations=[{...west.stations[0]},{...west.stations[1],x:mid.x,z:mid.z,dx:mid.dx,dz:mid.dz,d:mid.d,y:mid.y+.91,platformY:mid.y+.91,access:access.origin,arrival:{...west.stations[1].arrival,x:mid.x,z:mid.z,y:mid.y+.935}},
 {...ridge.stations[0],d:join+ridge.stations[0].d,access:access.origin},{...ridge.stations[1],d:join+ridge.stations[1].d}].map((s,index)=>({...s,index}));
 const pierDs=west.pierDs.filter(d=>d<cut.d);for(let d=cut.d+4;d<join;d+=7.5){const p=pointAt(newRows,d);for(const dx of [-1.15,0,1.15])for(const dz of [-1.15,0,1.15])if(profile.waterAt(p.x+dx,p.z+dz,.2)||roadSample(p.x+dx,p.z+dz)||local.some(b=>hit(b,p.x+dx,p.z+dz,.25))||other.some(l=>l.reserve(p.x+dx,p.z+dz,.2)))return fail('pier footprint',{p,dx,dz});pierDs.push(d)}pierDs.push(...ridge.pierDs.map(d=>join+d));
 const legTravel=[west.travel,Math.ceil((stations[2].d-stations[1].d)/6),ridge.travel],period=2*(legTravel.reduce((a,b)=>a+b,0)+21)+14,multiStop=makeMultiStopSchedule(stations,legTravel,period);
 const platformRanges=[[0,28],[pointZ(newRows,-2572).d,pointZ(newRows,-2603.7).d],[pointZ(newRows,-2646.3).d,join+28],[length-28,length]];
 return {serviceId:'north-ridge-west-through',rootName:'AIR Mountain Overlook – North Ridge – West Ridge direct railway',stations,rows,length,serviceLength:length-28,travel:legTravel.reduce((a,b)=>a+b,0)+14,period,multiStop,pierDs,pierWidth:2.2,streamRail:true,chunkMetres:480,approaches:[west.approaches[0],access.north,access.south,ridge.approaches[1],access.main,access.deck],platformRanges,maxGrade:Math.max(west.maxGrade,ridge.maxGrade,maxGrade),maxSupport:Math.max(west.maxSupport,ridge.maxSupport),maxCurvature:Math.max(west.maxCurvature,ridge.maxCurvature,maxCurvature),minClear:Math.min(west.minClear,ridge.minClear,minClear),probes:west.probes+ridge.probes+probes,scenery:ridge.scenery,joinSurvey:{cut,join,connectorRows:newRows.length,minClear,maxGrade,minRadius:1/maxCurvature,probes,access:access.stats},mapAccessPaths:[access.main.points,access.north.points,access.south.points]};
}
export function activateNorthRidgeThroughRail(network,opts={}){
 const west=network?.lines?.find(l=>l.plan?.serviceId==='west-foothill-rail'),ridge=network?.lines?.find(l=>l.plan?.serviceId==='west-ridge-regional');if(!west||!ridge)return network;
 const plan=planNorthRidgeThrough(west.plan,ridge.plan,network,opts);if(!plan)return network;
 // Create the complete replacement first. Both source lines stay live
 // until survey AND actual geometry constructor succeeded.
 const line=createMountainRail(network.root,{...opts,plan});if(!line)return network;
 addTransferHandrails(line,{approaches:[plan.approaches[0]]});
 line.root.userData.railSurvey={stations:plan.stations,approaches:plan.approaches.map(a=>a.points),length:plan.length,travel:plan.travel,legTravel:plan.multiStop.travel,joinSurvey:plan.joinSurvey,mapAccessPaths:plan.mapAccessPaths};
 const old=network.lines.slice(),i=old.indexOf(west),j=old.indexOf(ridge),next=old.filter(l=>l!==west&&l!==ridge);next.splice(Math.min(i,j),0,line);
 network.lines.splice(0,network.lines.length,...next);network.stations.splice(0,network.stations.length,...next.flatMap(l=>l.stations));network.mapPaths.splice(0,network.mapPaths.length,...next.flatMap(l=>l.mapPaths));
 network.stats.stations=network.stations.length;network.stats.guidewayTracks=next.reduce((n,l)=>n+l.stats.guidewayTracks,0);network.stats.trainCount=next.reduce((n,l)=>n+l.stats.trainCount,0);network.stats.length=next.reduce((n,l)=>n+l.stats.length,0);network.stats.walkMetres=next.reduce((n,l)=>n+l.stats.walkMetres,0);
 west.dispose();ridge.dispose();network.northRidgeThrough=line;return network;
}
