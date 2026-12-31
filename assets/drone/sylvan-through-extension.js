// Real continuation of the original Sylvan east-bank service. The original
// line stays untouched unless all current terrain/road/water and access
// acceptance gates pass. Independent West Ridge market connection remains
// a walking transfer. No claim of a closed country circuit.
import {surveySylvanRailBridge} from './sylvan-through-bridge-survey.js';
import {surveySylvanThroughAccess} from './sylvan-through-access-survey.js';
import {planCountryRailRamp as ramp,sampleCountryRailRows as at} from './east-rail-corridor.js';
import {makeMultiStopSchedule} from './multi-stop-rail.js';
const box=(x,y,z,w,h,l,kind)=>({kind,minX:x-w/2,maxX:x+w/2,minY:y-h/2,maxY:y+h/2,minZ:z-l/2,maxZ:z+l/2});
const intersects=(a,b)=>a.minX<b.maxX&&a.maxX>b.minX&&a.minY<b.maxY&&a.maxY>b.minY&&a.minZ<b.maxZ&&a.maxZ>b.minZ;
const isInside=(b,x,z,r=0)=>x>=b.minX-r&&x<=b.maxX+r&&z>=b.minZ-r&&z<=b.maxZ+r;
export function planSylvanThroughExtension(old,opts){
 const {profile,roadSample,sylvanRoad,existingShuttle}=opts;
 const solidBounds=(opts.solidBounds||[]).filter(b=>b.maxX>=-29220&&b.minX<=-23670&&b.maxZ>=-8040&&b.minZ<=-7960);
 const b=surveySylvanRailBridge({eastPlan:old,sylvanRoad,profile,roadSample,solidBounds,railReserve:(x,z,r)=>existingShuttle.reserve(x,z,r)});
 if(!b)return null;
 const a=surveySylvanThroughAccess({bridgePlan:b,eastPlan:old,roadSample,profile,solidBounds});if(!a)return null;
 // Replace the dangerous terminal ramp with the surveyed high overpass.
 // Flatten the final 32m (very small correction to final shallow slope)
 // physically, including the same actual guideway and supports.
 const ext=b.rows.map(p=>({...p,y:p.d>=b.stats.length-32?b.endEndpoint.y:p.y}));
 const end=ext.at(-1),start=ext[0],length=old.length+b.stats.length;
 const tie={x:end.x-14,z:end.z-31.35},tieY=roadSample(tie.x,tie.z)?.y;
 if(!Number.isFinite(tieY))return null;
 const westAccess=ramp({profile,roadSample,solids:solidBounds,controls:[tie,{x:end.x-14,z:end.z},{x:end.x-2.7,z:end.z}],startY:tieY,endY:end.y+.91});if(!westAccess)return null;
 const rows=[...old.rows,...ext.slice(1).map(p=>({...p,d:old.length+p.d}))],maxGrade=Math.max(...rows.slice(1).map((p,i)=>Math.abs(p.y-rows[i].y)/(p.d-rows[i].d)));
 if(maxGrade>.045001)return null;
 const eastAccess={points:a.samples,triangles:[...a.parts,...a.landings].flatMap(p=>p.triangles),start:a.controls[0],end:a.controls.at(-1),length:a.stats.length,kind:'regional rail approach',manualSupports:true,supportBoxes:[],guardBoxes:[],guardSegments:[]};
 // Every actual overpass column remains outside both running train lanes.
 // Include grade-separated approach supports in the actual collision mesh.
 for(let i=8;i<a.samples.length-6;i+=10){const p=a.samples[i],g=profile.heightAt(p.x,p.z)-.12,h=p.y-.25-g;
  if(h<.15||roadSample(p.x,p.z)||Math.abs(Math.abs(p.z-start.z)-3.2)<1.7)continue;
  const q=box(p.x,g+h/2,p.z,.42,h,.42,'Sylvan walk support');
  if(solidBounds.some(b=>intersects(q,b)))return null;
  eastAccess.supportBoxes.push(q);
 }
 // Low handrails following the actual paved approach. Use each sampled
 // strip tangent, no beam across its entrance/exit or central walkway.
 for(let i=2;i<a.samples.length-3;i++){const p=a.samples[i-1],q=a.samples[i],dx=q.x-p.x,dz=q.z-p.z,l=Math.hypot(dx,dz);if(l<.01)continue;
  if(a.controls.slice(1,-1).some(c=>Math.min(Math.hypot(p.x-c.x,p.z-c.z),Math.hypot(q.x-c.x,q.z-c.z))<2.05))continue;
  // Avoid separate conservative rails in tight corners, whose landing
  // square remains fully covered by the neighbouring approach.
  if(i>2){const prev=a.samples[i-2],L=Math.hypot(p.x-prev.x,p.z-prev.z)||1;if((dx*(p.x-prev.x)+dz*(p.z-prev.z))/(l*L)<.95)continue}
  for(const sign of [-1,1]){const o=sign*1.10,A={x:p.x+dz/l*o,y:p.y+.86,z:p.z-dx/l*o},B={x:q.x+dz/l*o,y:q.y+.86,z:q.z-dx/l*o};eastAccess.guardSegments.push({a:A,b:B});eastAccess.guardBoxes.push({kind:'Sylvan elevated walkway guardrail',minX:Math.min(A.x,B.x)-.045,maxX:Math.max(A.x,B.x)+.045,minY:Math.min(p.y,q.y)+.02,maxY:Math.max(A.y,B.y)+.05,minZ:Math.min(A.z,B.z)-.045,maxZ:Math.max(A.z,B.z)+.045});}
 }
 // The centerline landing beyond the old end lies over the deck, not
 // through a running lane. Its central columns are distinct from rails.
 const stations=[old.stations[0],{...old.stations[1],access:eastAccess.start}],p=at(rows,length-14);
 stations.push({...p,id:'rail-sylvan-west-bank',zone:'rail-sylvan-west-bank',name:'Sylvan west bank rail station',index:2,arrival:{x:p.x,z:p.z,y:p.y+.935,yaw:Math.atan2(-p.dx,-p.dz)+Math.PI,walking:true,rideMode:'walk'},access:westAccess.start,platformY:p.y+.91,y:p.y+.91});
 const platformRanges=[[0,28],[old.length-28,old.length+3.7],[length-28,length]];
 const bridgePiers=b.supports.map(q=>{const p=at(ext,start.x-(q.minX+q.maxX)/2);return {...q,maxY:p.y-.64}});
 // Original piers same world coordinates, width and depth. The surveyed
 // larger bridge piers exactly follow the road's navigation span.
 const trainTravel=[old.travel,Math.ceil((stations[2].d-stations[1].d)/32)],period=2*(trainTravel.reduce((n,x)=>n+x,0)+14)+14;
 const multiStop=makeMultiStopSchedule(stations,trainTravel,period);
 const parts=b.structures.filter(s=>s.kind!=='survey rail stay'),cables=b.stays,railStructures={parts,cables,colliders:b.structures};
 return {...old,rootName:'AIR West Ridge – Sylvan east and west bank through railway',rows,stations,approaches:[old.approaches[0],eastAccess,westAccess],platformRanges,length,serviceLength:length-28,travel:trainTravel.reduce((n,x)=>n+x,0)+7,period,multiStop,maxGrade,bridgePiers,railStructures,bridgeSurvey:b.stats,accessSurvey:a.stats,bridgeStart:old.length,westAccessLength:westAccess.length,formerTerminal:{x:start.x,z:start.z},minClear:Math.min(old.minClear,b.stats.minGroundClearance),maxSupport:Math.max(old.maxSupport,b.stats.maxSupport),probes:old.probes+b.stats.widthProbes};
}
