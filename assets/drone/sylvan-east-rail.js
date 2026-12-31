// Real dry east-bank approach service. Stops before the river bridge; no
// invented crossing or direct West Ridge platform connection.
import {createMountainRail} from './mountain-rail.js';
import {planSylvanThroughExtension} from './sylvan-through-extension.js';
import {proposeCountryRailSegment} from './sandstone-rail.js';
export const SYLVAN_EAST_SERVICE='west-ridge-sylvan-east-bank';
const SERVICE={id:SYLVAN_EAST_SERVICE,rootName:'AIR West Ridge to Sylvan east-bank dual railway · physical streamed route',startId:'rail-west-ridge-sylvan-interchange',startName:'West Ridge highway interchange rail station',endId:'rail-sylvan-east-approach',endName:'Sylvan east bank rail station',milepostId:'rail-sylvan-east-approach',milepostName:'Sylvan east bank rail station',meanSpeed:32};
export function planSylvanEastRail({profile,roadSample,sylvanRoad,existingShuttle,solidBounds=[]}){
 if(!sylvanRoad?.bridge?.rows?.length||!existingShuttle?.stations.find(s=>s.id==='rail-west-ridge-market'))return null;
 const solids=solidBounds.filter(b=>b.maxX>=-24000&&b.minX<=-18000&&b.maxZ>=-8500&&b.minZ<=-7500),firstD=400,lastD=sylvanRoad.bridge.rows[0].d-200,offset=35;
 return proposeCountryRailSegment({profile,roadSample,road:sylvanRoad.sections,existingShuttle,solids,firstD,lastD,offset,service:SERVICE});
}
export function createSylvanEastRail(scene,opts){
 const oldPlan=planSylvanEastRail(opts);if(!oldPlan)return null;const plan=(opts.through===true&&planSylvanThroughExtension(oldPlan,opts))||oldPlan;const line=createMountainRail(scene,{...opts,plan});
 const old=opts.existingShuttle.lines?.find(l=>l.stations.some(s=>s.id==='rail-west-ridge-market')),market=opts.westMarket,west=opts.westCorridor,road=opts.sylvanRoad,a=plan.approaches[0],oldStop=old?.stations?.find(s=>s.id==='rail-west-ridge-market'),oldRamp=old?.plan?.approaches[oldStop?.index];
 // Real walking transfer follows the surveyed market and existing fork roads.
 // Keep the route reference in the actual scene for QA; it is not a teleport.
 const transferWalk=oldRamp&&market?.paths&&west?.sections?[oldStop,...oldRamp.points.slice().reverse(),{x:-18603,z:-7986},{x:-18603,z:-8020},{x:-18523,z:-8020},...market.paths[1].slice().reverse(),...west.sections.filter(p=>p.x> -18500&&p.x<road.sections[0].x).reverse(),road.sections[0],...road.sections.filter(p=>p.d<380),a.start]:[];
 line.root.userData.railSurvey={length:plan.length,travel:plan.travel,legTravel:plan.multiStop?.travel,stations:plan.stations,approaches:plan.approaches.map(a=>a.points),transferWalk,oldStation:oldStop};
 return line;
}
