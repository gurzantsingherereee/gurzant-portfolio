// Review-only survey of an accessible third lift to the old East Country
// station's actual ground-side walking approach. No new walk/rail registration.
const D=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const lerp=(a,b,t)=>({x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t});
const inBox=(q,x,z,p=.15)=>x>=q.minX-p&&x<=q.maxX+p&&z>=q.minZ-p&&z<=q.maxZ+p;
export function surveyEastGroundFootbridge(pilot,native,{profile,roadSample,network,originMesh,eastMesh,revised,localSolids,airports,roadTies=[]}){
 const bridge=native.bridges.find(q=>q.end==='east'),station=network.stations.filter(s=>/East Country/i.test(s.name)&&s.access&&D(s.access,bridge.a.site.anchor)<220).sort((a,b)=>D(a.access,bridge.a.site.anchor)-D(b.access,bridge.a.site.anchor))[0];
 if(!bridge||!station?.access)return {candidate:true,live:false,reason:'existing east access unavailable'};
 const nearTrack=[...pilot.lanes.flatMap(l=>l.rows),...(network.mapPaths||[]).flat()].filter(q=>D(q,station.access)<230);
 const nearWalk=(network.mapWalks||[]).flat().filter(q=>D(q,station.access)<230);
 const solids=localSolids.filter(q=>inBox(q,station.access.x,station.access.z,230));
 const existing=(x,z)=>[...network.nearObstacles(x,z,3),...originMesh.nearObstacles(x,z,3),...eastMesh.nearObstacles(x,z,3),...revised.line.nearObstacles(x,z,3),...solids].filter(q=>q&&Number.isFinite(q.minX)&&!/passenger train|carriage coupler/i.test(q.kind||'')&&inBox(q,x,z));
 const wetOrAirport=(x,z)=>profile.waterAt(x,z,.25)||airports.some(a=>D(a,{x,z})<a.radius+8);
 const sites=[];let padProbes=0,entryProbes=0,spanProbes=0;
 // Ground connection must reach the actual existing access walk, not just
 // the old station's map marker. Check native network walk surface plus terrain.
 const endpoint=station.access,deckY=bridge.deckHeight;
 const walkHit=network.walkSurface(endpoint.x,endpoint.z,{y:endpoint.y}),walk=Number.isFinite(walkHit?.y)?walkHit.y:null,ground=profile.heightAt(endpoint.x,endpoint.z);
 // Some old access endpoints are native terrain transitions. Retain exact
 // access coordinate and reject a vertical discrepancy instead of inventing one.
 const endpointProof={endpoint,walk,ground};
 const endpoints=[{...endpoint,kind:"existing rail walk"},...roadTies];
 for(const endpoint of endpoints){
 const ground=profile.heightAt(endpoint.x,endpoint.z),hit=network.walkSurface(endpoint.x,endpoint.z),walk=Number.isFinite(hit?.y)?hit.y:null;
 if(Math.abs(endpoint.y-ground)>.12&&(!Number.isFinite(walk)||Math.abs(endpoint.y-walk)>.06))continue;
 if(endpoint.street&&!roadSample(endpoint.street.x,endpoint.street.z))continue;
 for(let angle=0;angle<Math.PI*2-1e-6;angle+=Math.PI/12)for(const radius of [3.2,4.2,5.2,6.2,7.2,8.2]){
  const out={x:Math.cos(angle),z:Math.sin(angle)},side={x:out.z,z:-out.x},anchor={x:endpoint.x+out.x*radius,z:endpoint.z+out.z*radius};
  let ok=true,minGround=Infinity,maxGround=-Infinity;
  for(let x=-1.5;x<=1.51;x+=.5)for(let z=-1.5;z<=1.51;z+=.5){
   const X=anchor.x+out.x*x+side.x*z,Z=anchor.z+out.z*x+side.z*z,h=profile.heightAt(X,Z);padProbes++;
   if(!Number.isFinite(h)||wetOrAirport(X,Z)||roadSample(X,Z)||network.reserve(X,Z,.2)||nearTrack.some(q=>D(q,{x:X,z:Z})<2.05)||existing(X,Z).some(q=>q.maxY>h+.05))ok=false;
   minGround=Math.min(minGround,h);maxGround=Math.max(maxGround,h);
  }
  if(!ok||maxGround-minGround>.9)continue;
  const length=radius-1.5,lower=Math.max(maxGround+.05,endpoint.y);
  if(lower-endpoint.y>length*.08||deckY-lower<3.5||deckY-minGround>16)continue;
  for(let d=.0;d<=length+.001;d+=.25)for(const w of [-.8,0,.8]){
   const X=endpoint.x+out.x*d+side.x*w,Z=endpoint.z+out.z*d+side.z*w,y=endpoint.y+(lower-endpoint.y)*d/length,h=profile.heightAt(X,Z);entryProbes++;
   if(!Number.isFinite(h)||h>y+.015||wetOrAirport(X,Z)||roadSample(X,Z)||nearTrack.some(q=>D(q,{x:X,z:Z})<1.95)||existing(X,Z).some(q=>q.maxY>y+.04&&q.minY<y+2.2)||(d>1.5&&network.reserve(X,Z,.1)))ok=false;
  }
  if(ok)sites.push({anchor,out,side,lower,minGround,maxGround,length,radius,endpoint,walk,ground});
 }
 }
 const candidates=[];
 // Branch from one of the two sides of the actual elevated deck. Avoid the
 // lift portals and leave the existing directional bridge intact.
 for(let i=2;i<bridge.rows.length-2;i++){
  const row=bridge.rows[i];
  for(const key of ['left','right'])for(const site of sites){
   const start=row[key],L=D(start,site.anchor);
   if(L<8||L>115)continue;
   const dx=(site.anchor.x-start.x)/L,dz=(site.anchor.z-start.z)/L,normal={x:dz,z:-dx};
   const sideVector={x:start.x-row.c.x,z:start.z-row.c.z};
   // Branch must approach the outside of the parent deck at a reasonable angle.
   if(dx*sideVector.x+dz*sideVector.z<.35)continue;
   candidates.push({start,index:i,key,site,L,dx,dz,normal,score:L+4*(deckY-site.lower)+site.length});
  }
 }
 candidates.sort((a,b)=>a.score-b.score);
 let best=null,attempts=0;
 for(const c of candidates.slice(0,80)){
  attempts++;let ok=true,minRoad=Infinity,minRail=Infinity,groundGap=Infinity;
  for(let i=0;i<=Math.ceil(c.L/.5)&&ok;i++)for(const w of [-1.5,-.75,0,.75,1.5]){
   const p=lerp(c.start,c.site.anchor,i/Math.ceil(c.L/.5)),x=p.x+c.normal.x*w,z=p.z+c.normal.z*w,h=profile.heightAt(x,z);spanProbes++;
   if(!Number.isFinite(h)||wetOrAirport(x,z)){ok=false;break}
   const underside=deckY-.5,r=roadSample(x,z);groundGap=Math.min(groundGap,underside-h);if(underside-h<.7)ok=false;
   if(r){const gap=underside-r.y;minRoad=Math.min(minRoad,gap);if(gap<5.4)ok=false}
   for(const q of nearTrack)if(D(q,{x,z})<2.75){const gap=underside-q.y;minRail=Math.min(minRail,gap);if(gap<4.5)ok=false}
   for(const q of nearWalk)if(D(q,{x,z})<1.7&&underside-q.y<2.8)ok=false;
   if(existing(x,z).some(q=>underside-q.maxY<.7))ok=false;
  }
  if(ok){best={...c,minRoad:Number.isFinite(minRoad)?minRoad:null,minRail:Number.isFinite(minRail)?minRail:null,groundGap,deckY};break}
 }
 return{candidate:true,live:false,accessConnected:false,station:station.id,endpointProof,endpointCount:endpoints.length,sites:sites.length,padProbes,entryProbes,candidates:candidates.length,attempts,spanProbes,best};
}
