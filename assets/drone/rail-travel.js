// Real railway travel helpers. Never create a remote board or cross-service
// ticket; an interrupted disembark follows the same train's actual timetable.
import {metroNearestStation} from './metro-service.js';
import {METRO_STATIONS} from './metro-network.js';
const finite=p=>[p?.x,p?.y,p?.z].every(Number.isFinite);
export const REGIONAL_DWELL=7;
export function regionalJourneyStage(ride,train,clock){
 if(clock<ride.boardAt)return 'waiting';
 return clock>=ride.arriveAt-1e-7&&train.station===ride.to.index&&train.dwell&&train.door>=.2?'arrived':'aboard';
}
export function retryRegionalArrival(ride,clock){
 // Retry only after the physical destination dwell ended. Some services
 // have 58-second cycles, others several minutes; never assume one period.
 const period=ride.period??ride.config?.CYCLE;
 if(!Number.isFinite(clock)||!Number.isFinite(ride.stopAt)||!Number.isFinite(period)||period<=REGIONAL_DWELL||clock<ride.stopAt+REGIONAL_DWELL)return false;
 const n=Math.floor((clock-(ride.stopAt+REGIONAL_DWELL))/period)+1;
 ride.stopAt+=n*period;ride.arriveAt+=n*period;return true;
}
export function regionalDisembarkPoint(ride,journey,{floorAt,clear=()=>true}={}){
 if(journey?.stage!=='arrived'||!journey.train?.dwell||journey.train.station!==ride.to.index||journey.train.door<.2||typeof floorAt!=='function')return null;
 const s=ride.to;let p=s.arrival;
 if(!finite(p))return null;
 // A longer Cedar consist stops inward of the retained station centre.
 // Its real middle-car doorway faces the island. Exit on that surveyed
 // platform centreline, not the former short-train nose position.
 const t=journey.train,coach=t.coaches?.[1],side=t.lane===0?-1:1;
 if(coach&&[coach.x,coach.z,coach.dx,coach.dz,coach.trackOffset].every(Number.isFinite))p={...p,x:coach.x-coach.dz*side*coach.trackOffset,z:coach.z+coach.dx*side*coach.trackOffset};
 // Actual island platform centerline. Alternate exits are limited to a
 // narrow band on this same deck (never track, roof, street, or nearby stop).
 const dx=Number.isFinite(s.dx)?s.dx:1,dz=Number.isFinite(s.dz)?s.dz:0;
 for(const along of [0,.7,-.7,1.4,-1.4,2.1,-2.1])for(const side of [0,.45,-.45,.8,-.8]){
  const x=p.x+dx*along+dz*side,z=p.z+dz*along-dx*side,floor=floorAt(x,z,{priorY:p.y});
  if(floor?.kind!=='regional rail platform'||!Number.isFinite(floor.y)||Math.abs(floor.y+.025-p.y)>.08)continue;
  if(coach&&Math.abs((x-s.arrival.x)*dx+(z-s.arrival.z)*dz)>6.8)continue;
  const q={...p,x,z,y:floor.y+.025};
  if(clear(q))return q;
 }
 return null;
}
export function nearestRailAccess(p,regionalStations=[]){
 if(!Number.isFinite(p?.x)||!Number.isFinite(p?.z))return null;
 const city=metroNearestStation(p),rows=[{...city,regional:false,access:city.station.access}];
 for(const s of regionalStations){const a=s.access;if(!Number.isFinite(a?.x)||!Number.isFinite(a?.z))continue;rows.push({station:s,access:a,distance:Math.hypot(p.x-a.x,p.z-a.z),regional:true});}
 return rows.sort((a,b)=>a.distance-b.distance)[0];
}
export function nearbyRailTransfers(spot,regionalShuttle,maxDistance=1600){
 const from=spot?.station?.access;if(!from||!regionalShuttle?.stations)return [];
 const served=new Set([spot.station.id,...(regionalShuttle.destinationsFor?.(spot)||[]).map(d=>d.id)]);
 const candidates=spot.station.id?.startsWith('rail-')?[...regionalShuttle.stations,...METRO_STATIONS]:regionalShuttle.stations;
 return candidates.filter(s=>s.access&&!served.has(s.id)).map(s=>({station:s,distance:Math.hypot(s.access.x-from.x,s.access.z-from.z)})).filter(s=>Number.isFinite(s.distance)&&s.distance<=maxDistance).sort((a,b)=>a.distance-b.distance).slice(0,3);
}
