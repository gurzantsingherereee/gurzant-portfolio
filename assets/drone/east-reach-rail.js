// Real, locally streamed dual-track route adjoining the already surveyed
// Sandstone–East Reach highway. The South station remains a separate line;
// a genuine walk/road transfer connects independently boarded services.
import {createMountainRail} from './mountain-rail.js';
import {proposeCountryRailSegment} from './sandstone-rail.js';
import {sampleCountryRailRows as at} from './east-rail-corridor.js';
export const EAST_REACH_RAIL_SERVICE='sandstone-east-reach-rail';
const SERVICE={id:EAST_REACH_RAIL_SERVICE,rootName:'AIR Sandstone to East Reach dual railway · physical streamed route',
 startId:'rail-sandstone-east-interchange',startName:'Sandstone East interchange rail station',
 endId:'rail-east-reach-approach',endName:'East Reach approach rail station',
 milepostId:'rail-east-reach-milepost',milepostName:'East Reach corridor milepost rail station',meanSpeed:52};
export function planEastReachRail({profile,roadSample,eastReach,existingShuttle,solidBounds=[]}){
 if(!eastReach?.sections?.length||!existingShuttle?.stations.find(s=>s.id==='rail-sandstone-approach'))return null;
 const started=Date.now(),road=eastReach.sections,L=road.at(-1).d;
 // Physical approaches stay clear of both highway junctions. Full approach
 // preferred, then explicitly incomplete surveyed mileposts if needed.
 const solids=solidBounds.filter(b=>b.maxX>=19900&&b.minX<=76200&&b.maxZ>=-23200&&b.minZ<=19800);
 let attempts=0;
 for(const [lastD,approachIntent] of [[L-300,true],[L-400,true],[L-500,true],[50000,false],[30000,false],[12000,false]])for(const offset of [35,42,50])for(const firstD of [180,220,260]){
  attempts++;const p=proposeCountryRailSegment({profile,roadSample,road,existingShuttle,solids,firstD,lastD,offset,approachIntent,service:SERVICE});
  if(p)return {...p,attempts,surveyMs:Date.now()-started};
 }
 return null;
}
export function createEastReachRail(scene,opts){
 const plan=planEastReachRail(opts);if(!plan)return null;const line=createMountainRail(scene,{...opts,plan});
 const exit=plan.approaches[1].start,tie=opts.eastReach.nearest(exit.x,exit.z,10),gatewayWalk=[];
 if(plan.complete&&tie){for(let d=tie.d;d<opts.eastReach.length;d+=2)gatewayWalk.push(at(opts.eastReach.sections,d));gatewayWalk.push(opts.eastReach.sections.at(-1))}
 line.root.userData.railSurvey={gatewayWalk,stations:plan.stations,approaches:plan.approaches.map(a=>a.points),length:plan.length,serviceLength:plan.serviceLength,travel:plan.travel,roadDistanceRemaining:plan.roadDistanceRemaining,complete:plan.complete,surveyMs:plan.surveyMs,attempts:plan.attempts,maxGrade:plan.maxGrade,maxSupport:plan.maxSupport,minRadius:1/plan.maxCurvature,probes:plan.probes};
 return line;
}
