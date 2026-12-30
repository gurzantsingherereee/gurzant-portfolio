// Real country railway: deliberately independent service and genuine transfer
// by roadway from East Country. It follows the existing surveyed road's dry
// parallel corridor on distinct dual tracks with dynamically loaded geometry.
import {createMountainRail} from './mountain-rail.js';
import {sampleCountryRailRows as at,countryRailSide as side,countryRailTangents as tangents,planCountryRailRamp as ramp} from './east-rail-corridor.js';
export const SANDSTONE_RAIL_SERVICE='east-country-sandstone-rail';
const STEP=2.5,MAX_GRADE=.045,STATION_RISE=.91,DWELL=7;
const clamp=(v,a,b)=>Math.max(a,Math.min(b,v)),hit=(x,z,b,r=0)=>x>=b.minX-r&&x<=b.maxX+r&&z>=b.minZ-r&&z<=b.maxZ+r;
export function proposeCountryRailSegment({profile,roadSample,road,existingShuttle,solids,firstD,lastD,offset,approachIntent=false,service=null}){
 const pts=[],first=at(road,firstD+34),firstQ=side(first,offset),last=at(road,lastD-34),lastQ=side(last,offset);
 for(let d=0;d<=34;d+=2)pts.push({x:firstQ.x+first.dx*(d-34),z:firstQ.z+first.dz*(d-34)});
 const span=lastD-firstD-68,count=Math.ceil(span/STEP);for(let i=1;i<count;i++)pts.push(side(at(road,firstD+34+i*span/count),offset));
 for(let d=0;d<=34;d+=2)pts.push({x:lastQ.x+last.dx*d,z:lastQ.z+last.dz*d});
 const rows=tangents(pts),L=rows.at(-1).d;let probes=0;
 for(const p of rows){let h=-Infinity;for(const o of [-5.8,-3.92,0,3.92,5.8]){const q=side({...p,y:0},o);if(profile.waterAt(q.x,q.z,.35)||roadSample(q.x,q.z)||existingShuttle.reserve(q.x,q.z,.3)||solids.some(b=>hit(q.x,q.z,b,.4)))return null;
  const y=profile.heightAt(q.x,q.z);if(!Number.isFinite(y))return null;h=Math.max(h,y);probes++;
 }p.floor=h;p.y=h+.95;}
 // The rail bed stays above natural surveyed ground; conservative
 // propagation, never invisible embankment or terrain edits.
 const ends=[rows.filter(p=>p.d<=32),rows.filter(p=>p.d>=L-32)];
 for(const group of ends){const y=Math.max(...group.map(p=>p.y));for(const p of group)p.y=y;}
 for(let pass=0;pass<4;pass++){for(let i=1;i<rows.length;i++){const a=rows[i-1],b=rows[i];b.y=Math.max(b.y,a.y-MAX_GRADE*(b.d-a.d))}for(let i=rows.length-2;i>=0;i--){const a=rows[i],b=rows[i+1];a.y=Math.max(a.y,b.y-MAX_GRADE*(b.d-a.d))}for(const group of ends){const y=Math.max(...group.map(p=>p.y));for(const p of group)p.y=y;}}
 let maxGrade=0,maxSupport=0,minClear=Infinity,maxCurvature=0;for(let i=0;i<rows.length;i++){const p=rows[i];maxSupport=Math.max(maxSupport,p.y-profile.heightAt(p.x,p.z));minClear=Math.min(minClear,p.y-p.floor);if(i){const a=rows[i-1],d=p.d-a.d;maxGrade=Math.max(maxGrade,Math.abs(p.y-a.y)/d);maxCurvature=Math.max(maxCurvature,Math.acos(clamp(a.dx*p.dx+a.dz*p.dz,-1,1))/d);}}
 if(maxGrade>.046||maxSupport>8||minClear<.8||maxCurvature>1/55)return null;
 const approaches=[];for(const [i,p] of [rows[0],rows.at(-1)].entries()){const dir=i?1:-1,tie=side(at(road,i?lastD+14:firstD-14),Math.sign(offset)*3.65),surface=roadSample(tie.x,tie.z);if(!surface)return null;
 const a=ramp({profile,roadSample,solids,controls:[tie,{x:p.x+p.dx*14*dir,z:p.z+p.dz*14*dir},{x:p.x+p.dx*2.7*dir,z:p.z+p.dz*2.7*dir}],startY:surface.y,endY:p.y+STATION_RISE});
 if(!a)return null;for(const q of a.points)if(existingShuttle.reserve(q.x,q.z,.25))return null;approaches.push(a);
 }
 const pierDs=[];for(let d=4;d<L;d+=7.5){const q=at(rows,d);for(const dx of [-1.05,0,1.05])for(const dz of [-1.05,0,1.05])if(profile.waterAt(q.x+dx,q.z+dz,.15)||roadSample(q.x+dx,q.z+dz)||solids.some(b=>hit(q.x+dx,q.z+dz,b,.1)))return null;pierDs.push(d)}
 const complete=approachIntent&&road.at(-1).d-lastD<=560,names=service?[service.startName,complete?service.endName:service.milepostName]:['East Country onward interchange',complete?'Sandstone South approach rail station':'East Country milepost rail station'],ids=service?[service.startId,complete?service.endId:service.milepostId]:['rail-east-country-onward',complete?'rail-sandstone-approach':'rail-east-country-milepost'];
 const stations=[14,L-14].map((d,i)=>{const p=at(rows,d),s=i?rows.at(-1):rows[0];return {...p,id:ids[i],zone:ids[i],name:names[i],index:i,arrival:{x:p.x,z:p.z,y:p.y+.935,yaw:Math.atan2(-p.dx,-p.dz)+(i?Math.PI:0),walking:true,rideMode:'walk'},access:approaches[i].start,platformY:s.y+STATION_RISE,y:s.y+STATION_RISE}});
 const travel=Math.ceil((L-28)/(service?.meanSpeed||44));return {rootName:service?.rootName||'AIR East Country onward dual railway · physical streamed route',serviceId:service?.id||SANDSTONE_RAIL_SERVICE,rows,stations,approaches,pierDs,chunkMetres:480,streamRail:true,length:L,serviceLength:L-28,travel,period:2*(DWELL+travel),firstD,lastD,offset,roadDistanceRemaining:road.at(-1).d-lastD,maxGrade,maxSupport,minClear,maxCurvature,scenery:0,probes,complete};
}
export function planSandstoneRail({profile,roadSample,countryCorridor,existingShuttle,solidBounds=[],eastReach=null}){
 if(!countryCorridor?.sections?.length||!existingShuttle?.stations.find(s=>s.id==='rail-east-country-railhead'))return null;
 const started=Date.now(),road=countryCorridor.sections,L=road.at(-1).d,solids=solidBounds.filter(b=>b.maxX>1800&&b.maxZ>-500&&b.minX<20100&&b.minZ<20100);
 // Full approach first; if no fully dry, physically supported route exists,
 // return a genuine intermediate with explicitly labelled incomplete scope.
 const junction=eastReach?.sections?.[0],tie=junction&&countryCorridor.nearest?.(junction.x,junction.z,12),end=tie?Math.min(L-220,tie.d-100):L-220;
 // Actual East Reach junction remains intact: stop south of it, including
 // distance for the rail buffers and roadway-connected station approach.
 let attempts=0;for(const [lastD,approachIntent] of [[end,true],[end-40,true],[end-80,true],[10000,false],[6000,false],[4000,false]])for(const offset of [35,42,50])for(const firstD of [1550,1580,1620]){attempts++;const q=proposeCountryRailSegment({profile,roadSample,road,existingShuttle,solids,firstD,lastD,offset,approachIntent});if(q)return {...q,surveyMs:Date.now()-started,attempts,junctionDistance:tie?.d??null}}
 return null;
}
export function createSandstoneRail(scene,opts){const plan=planSandstoneRail(opts);if(!plan)return null;const line=createMountainRail(scene,{...opts,plan});
 // Geometry QA reads the actual chosen station and approach from the same
 // survey that builds them; no stale coordinates or injected game state.
 line.root.userData.railSurvey={stations:plan.stations,approaches:plan.approaches.map(a=>a.points),length:plan.length,serviceLength:plan.serviceLength,travel:plan.travel,roadDistanceRemaining:plan.roadDistanceRemaining,complete:plan.complete,surveyMs:plan.surveyMs,attempts:plan.attempts,maxGrade:plan.maxGrade,maxSupport:plan.maxSupport,minRadius:1/plan.maxCurvature,probes:plan.probes,junctionDistance:plan.junctionDistance};
 return line;
}
