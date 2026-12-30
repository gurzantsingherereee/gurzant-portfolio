// First actual rail extension along the surveyed Cedar–Sandstone land
// corridor. The distant regional route has reconnaissance only; this
// passenger service terminates at a real roadside railhead, not Sandstone.
import * as T from 'three';
import {createMountainRail} from './mountain-rail.js';
export const EAST_RAIL_SERVICE='cedar-east-country-rail';
const STEP=1.5,MAX_GRADE=.045,WIDTH=5.6,STATION_RISE=.91,PLAT=1.75,DWELL=7;
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n)),mix=(a,b,t)=>a+(b-a)*t,dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
const hit=(x,z,b,r=0)=>x>=b.minX-r&&x<=b.maxX+r&&z>=b.minZ-r&&z<=b.maxZ+r;
const side=(p,o,y=0)=>({x:p.x+p.dz*o,z:p.z-p.dx*o,y:p.y+y});
function tangentRows(points){let d=0;return points.map((p,i)=>{const a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)],l=dist(a,b)||1;if(i)d+=dist(points[i-1],p);return {...p,d,dx:(b.x-a.x)/l,dz:(b.z-a.z)/l}})}
function at(rows,d){let a=0,b=rows.length-1;d=clamp(d,rows[a].d,rows[b].d);while(a+1<b){const m=(a+b)>>1;if(rows[m].d<=d)a=m;else b=m}const p=rows[a],q=rows[b],t=(d-p.d)/(q.d-p.d||1),dx=mix(p.dx,q.dx,t),dz=mix(p.dz,q.dz,t),l=Math.hypot(dx,dz)||1;return{x:mix(p.x,q.x,t),z:mix(p.z,q.z,t),y:mix(p.y,q.y,t),dx:dx/l,dz:dz/l,d};}
function strip(rows,lo,hi){const tris=[];for(let i=1;i<rows.length;i++){const a=rows[i-1],b=rows[i],al=side(a,lo),ar=side(a,hi),bl=side(b,lo),br=side(b,hi);tris.push([al,bl,ar],[ar,bl,br])}return tris}
function polyline(controls,step=1){const pts=[controls[0]];for(let i=1;i<controls.length;i++){const a=controls[i-1],b=controls[i],n=Math.ceil(dist(a,b)/step);for(let j=1;j<=n;j++)pts.push({x:mix(a.x,b.x,j/n),z:mix(a.z,b.z,j/n)})}return tangentRows(pts)}
function roundControls(pts){const out=[pts[0]];for(let i=1;i<pts.length-1;i++){const a=pts[i-1],c=pts[i],b=pts[i+1],r=Math.min(4,dist(a,c)*.38,dist(c,b)*.38),p={x:mix(c.x,a.x,r/dist(a,c)),z:mix(c.z,a.z,r/dist(a,c))},q={x:mix(c.x,b.x,r/dist(c,b)),z:mix(c.z,b.z,r/dist(c,b))};for(let j=0;j<=8;j++){const t=j/8,u=1-t;out.push({x:u*u*p.x+2*u*t*c.x+t*t*q.x,z:u*u*p.z+2*u*t*c.z+t*t*q.z})}}out.push(pts.at(-1));return out}
function ramp({profile,roadSample,solids,controls,startY,endY}){
 const points=polyline(roundControls(controls)),length=points.at(-1).d;if(Math.abs(startY-endY)>length*.19||length<2)return null;
 for(const p of points){let floor=-Infinity;for(const dx of [-1.12,0,1.12])for(const dz of [-1.12,0,1.12]){
  const x=p.x+dx,z=p.z+dz;if(profile.waterAt(x,z,.15)||solids.some(b=>hit(x,z,b,.1)))return null;floor=Math.max(floor,profile.heightAt(x,z)+.13);
 }if(p.d>3.3&&roadSample(p.x,p.z))return null;const ideal=mix(startY,endY,clamp(p.d/(length-2.5),0,1));p.y=p.d<2?mix(startY,Math.max(ideal,floor),p.d/2):Math.max(ideal,floor)}
 points[0].y=startY+.003;points.at(-1).y=endY;
 for(let i=points.length-2;i>0;i--)points[i].y=Math.max(points[i].y,points[i+1].y-(points[i+1].d-points[i].d)*.19);
 for(let i=1;i<points.length-1;i++)points[i].y=Math.max(points[i].y,points[i-1].y-(points[i].d-points[i-1].d)*.19);
 if(points.some((p,i)=>i&&Math.abs(p.y-points[i-1].y)>.19*(p.d-points[i-1].d)+.045))return null;
 return {points,triangles:strip(points,-1.10,1.10),start:points[0],end:points.at(-1),length,kind:'regional rail approach'};
}
function routePoints(old,road,joinD,endD,offset){
 const x0=old.maxX+19.5,z0=old.z,first={x:x0,z:z0},straightEnd={x:x0+34,z:z0},join=at(road,joinD),j=side(join,offset),v=(x,z)=>new T.Vector2(x,z);
 const curve=new T.CubicBezierCurve(v(straightEnd.x,straightEnd.z),v(straightEnd.x+105,straightEnd.z),v(j.x-join.dx*100,j.z-join.dz*100),v(j.x,j.z));
 curve.arcLengthDivisions=600;curve.updateArcLengths();const pts=polyline([first,straightEnd],STEP).map(p=>({x:p.x,z:p.z})),n=Math.ceil(curve.getLength()/STEP);
 for(let i=1;i<=n;i++){const p=curve.getPointAt(i/n);pts.push({x:p.x,z:p.y})}
 for(let d=joinD+STEP;d<endD-35;d+=STEP){const q=side(at(road,d),offset);pts.push({x:q.x,z:q.z})}
 const base=at(road,endD-35),q=side(base,offset),nEnd=Math.ceil(35/STEP);for(let i=0;i<=nEnd;i++)pts.push({x:q.x+base.dx*35*i/nEnd,z:q.z+base.dz*35*i/nEnd});
 return tangentRows(pts);
}
function propose({profile,roadSample,road,existingShuttle,old,solids,joinD,endD,offset}){
 const rows=routePoints(old,road,joinD,endD,offset),L=rows.at(-1).d;let probes=0;
 for(const p of rows){let floor=-Infinity;
  for(const o of [-WIDTH,-3.6,0,3.6,WIDTH]){
   const q=side({...p,y:0},o);if(profile.waterAt(q.x,q.z,.35)||roadSample(q.x,q.z)||existingShuttle.reserve(q.x,q.z,.2)||solids.some(b=>hit(q.x,q.z,b,.25)))return null;
   const h=profile.heightAt(q.x,q.z);if(!Number.isFinite(h))return null;floor=Math.max(floor,h);probes++;
  }p.floor=floor;p.y=floor+.87;
 }
 // Start close to the original Cedar deck elevation and keep the station
 // platforms level. A conservative grade envelope goes ABOVE existing land.
 for(const [i,group] of [rows.filter(p=>p.d<=30),rows.filter(p=>p.d>=L-30)].entries()){
  const y=Math.max(...group.map(p=>p.y),i===0?old.y-STATION_RISE:-Infinity);for(const p of group)p.y=y;
 }
 for(let pass=0;pass<3;pass++){for(let i=1;i<rows.length;i++){const a=rows[i-1],b=rows[i];b.y=Math.max(b.y,a.y-MAX_GRADE*(b.d-a.d))}for(let i=rows.length-2;i>=0;i--){const a=rows[i],b=rows[i+1];a.y=Math.max(a.y,b.y-MAX_GRADE*(b.d-a.d))}}
 for(const group of [rows.filter(p=>p.d<=28),rows.filter(p=>p.d>=L-28)]){const y=Math.max(...group.map(p=>p.y));for(const p of group)p.y=y}
 // Since propagation uses discrete gradients the final level sections can
 // raise their first neighbour; reject anything above the verified grade.
 const maxGrade=Math.max(...rows.slice(1).map((q,i)=>Math.abs(q.y-rows[i].y)/(q.d-rows[i].d)));
 let maxSupport=0,minClear=Infinity,maxCurvature=0;for(let i=0;i<rows.length;i++){const p=rows[i];maxSupport=Math.max(maxSupport,p.y-profile.heightAt(p.x,p.z));minClear=Math.min(minClear,p.y-p.floor);if(i){const a=rows[i-1],angle=Math.acos(clamp(a.dx*p.dx+a.dz*p.dz,-1,1));maxCurvature=Math.max(maxCurvature,angle/(p.d-a.d))}}
 if(maxGrade>.049||minClear<.80||maxSupport>8||maxCurvature>1/55)return null;
 // Actual Cedar walking transfer is entirely beyond the old terminus buffer.
 const start=rows[0],oldStart={x:old.maxX-.05,z:old.z},oldFloor=existingShuttle.walkSurface(oldStart.x,oldStart.z);
 if(!oldFloor)return null;
 const west=ramp({profile,roadSample,solids,controls:[oldStart,{x:start.x-2.7,z:start.z}],startY:oldFloor.y,endY:start.y+STATION_RISE});
 // Opposite end is a genuine road-accessible future railhead. Approach
 // comes from BEYOND the buffers, never crosses live rails or need teleport.
 const end=rows.at(-1),roadTie=at(road,endD+14),tie=side(roadTie,3.65),tieFloor=roadSample(tie.x,tie.z);
 if(!tieFloor)return null;
 const east=ramp({profile,roadSample,solids,controls:[tie,{x:end.x+end.dx*14,z:end.z+end.dz*14},{x:end.x+end.dx*2.7,z:end.z+end.dz*2.7}],startY:tieFloor.y,endY:end.y+STATION_RISE});
 if(!west||!east)return null;
 const approaches=[west,east],pierDs=[];for(let d=4;d<L;d+=7.5){const q=at(rows,d);for(const dx of [-1.1,0,1.1])for(const dz of [-1.1,0,1.1])if(profile.waterAt(q.x+dx,q.z+dz,.15)||roadSample(q.x+dx,q.z+dz)||solids.some(b=>hit(q.x+dx,q.z+dz,b,.1)))return null;pierDs.push(d)}
 const stations=[14,L-14].map((d,i)=>{const p=at(rows,d),s=i?end:start,id=i?'rail-east-country-railhead':'rail-cedar-country-interchange';return {...p,id,zone:i?'east-country-railhead':'cedar-country-interchange',name:i?'East Country railhead':'Cedar Country interchange',index:i,arrival:{x:p.x,z:p.z,y:p.y+.935,yaw:Math.atan2(-p.dx,-p.dz)+(i?Math.PI:0),walking:true,rideMode:'walk'},access:approaches[i].start,platformY:s.y+STATION_RISE,y:s.y+STATION_RISE}});
 const travel=Math.ceil((L-28)/18);
 return{rootName:'AIR Cedar–East Country regional railway · first physical segment',serviceId:EAST_RAIL_SERVICE,rows,stations,approaches,pierDs,chunkMetres:240,length:L,serviceLength:L-28,travel,period:2*(DWELL+travel),maxGrade,maxSupport,minClear,maxCurvature,scenery:0,probes,joinD,endD,offset,roadDistanceRemaining:road.at(-1).d-endD,scope:'First physical segment, not Sandstone or East Reach'};
}
export function planEastRailCorridor({profile,roadSample,countryCorridor,existingShuttle,solidBounds=[]}){
 if(!profile?.heightAt||!profile?.waterAt||!countryCorridor?.sections?.length||!existingShuttle)return null;
 const old=existingShuttle.stations.find(s=>s.id==='rail-cedar-junction');if(!old)return null;
 const solids=solidBounds.filter(b=>b.maxX>=770&&b.minX<=2600&&b.maxZ>=-1320&&b.minZ<=600),road=countryCorridor.sections;
 for(const endD of [1450,1200,1600,1000])for(const offset of [35,42,50])for(const joinD of [320,400,250]){const plan=propose({profile,roadSample,road,existingShuttle,old,solids,joinD,endD,offset});if(plan)return plan}
 return null;
}
export function createEastRailCorridor(scene,opts){const plan=planEastRailCorridor(opts);return plan?createMountainRail(scene,{...opts,plan}):null}

// Shared exact polyline/ramp geometry for continued surveyed country lines.
export {at as sampleCountryRailRows,side as countryRailSide,tangentRows as countryRailTangents,ramp as planCountryRailRamp};
