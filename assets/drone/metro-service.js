// Scheduled city passenger service, tied to actual built rolling stock and
// surveyed station entrances/platforms. No district nearest-neighbour flight
// or off-track arrival is used for passenger journeys.
import {METRO_STATIONS,METRO_TRACKS,METRO_SURFACE,metroWalkSurface,metroTimetable,metroTrain} from './metro-network.js';

const mod=(x,n)=>((x%n)+n)%n;
const PLATFORM_Y=METRO_SURFACE+.21;
const stationPoint=(s,along=0,side=4.7)=>({x:s.x+s.dx*along+s.dz*s.side*side,z:s.z+s.dz*along-s.dx*s.side*side});
export const METRO_STATION_FLOOR=PLATFORM_Y;
export function metroBoardingSpot(p,{floorAt=metroWalkSurface}={}){
 if(!p||p.rideMode!=='walk'||![p.x,p.y,p.z].every(Number.isFinite))return null;
 let best=null;
 for(const station of METRO_STATIONS){
  const dx=p.x-station.x,dz=p.z-station.z,along=dx*station.dx+dz*station.dz,side=(dx*station.dz-dz*station.dx)*station.side;
  // Visitor stands on the only accessible, physically surveyed side platform.
  if(Math.abs(p.y-PLATFORM_Y)<.35&&Math.abs(along)<6.35&&side>3.65&&side<5.7&&floorAt(p.x,p.z,{priorY:p.y})?.kind==='metro platform'){
   return{station,kind:'platform',trackSide:station.side,distance:Math.hypot(dx,dz)};
  }
  const access=station.access,distance=Math.hypot(p.x-access.x,p.z-access.z);
  // A ticket/concourse entry is available only at the actual staircase foot.
  // This represents station access to either scheduled service; no new
  // opposite-side staircase/physical concourse is implied or rendered.
  if(distance<=3.2&&Math.abs(p.y-access.y)<=.6){
   const floor=floorAt(p.x,p.z,{priorY:p.y});
   if(floor&&Math.abs(floor.y-p.y)<.35&&(!best||distance<best.distance))best={station,kind:'entrance',trackSide:null,distance};
  }
 }
 return best;
}
export function metroNearestStation(p){return METRO_STATIONS.map(station=>({station,distance:Math.hypot(p.x-station.access.x,p.z-station.access.z)})).sort((a,b)=>a.distance-b.distance)[0];}
export function metroJourneyOptions(spot){return spot?METRO_STATIONS.filter(s=>s!==spot.station&&(spot.trackSide===null||s.side===spot.trackSide)):[];}
export function planMetroJourney(spot,zone,clock){
 if(!spot||!Number.isFinite(clock)||!METRO_STATIONS.includes(spot.station))return null;
 const to=metroJourneyOptions(spot).find(s=>s.zone===zone);if(!to)return null;
 const track=METRO_TRACKS.find(t=>t.direction===to.side),offset=METRO_TRACKS.indexOf(track)*25;
 const {legs,period}=metroTimetable(track),origin=legs.find(l=>l.a.zone===spot.station.zone),dest=legs.find(l=>l.a.zone===to.zone);
 const now=mod(clock+offset,period);
 // Board within the real door-open interval, with a small dwell margin.
 const already=now>=origin.start+.06&&now<=origin.start+origin.dwell-.25;
 const wait=already?0:mod(origin.start+.06-now,period);
 const boardAt=clock+wait,destStart=mod(dest.start-origin.start,period);
 const departPhase=mod(boardAt+offset,period)-origin.start;
 const arriveAt=boardAt+destStart-departPhase+.06;
 const ordered=[];let k=legs.indexOf(origin);for(let i=0;i<legs.length;i++){k=(k+1)%legs.length;ordered.push(legs[k].a.zone);if(legs[k]===dest)break;}
 return{from:spot.station,to,originKind:spot.kind,track,offset,boardAt,arriveAt,period,stops:ordered};
}
export function metroJourneyPose(journey,clock){
 const train=metroTrain(journey.track,clock,journey.offset);
 const waiting=clock<journey.boardAt-.00001;
 const atOriginDoors=!waiting&&train.open&&train.station===journey.from.zone;
 const atDestinationDoors=clock>=journey.arriveAt-.00001&&train.open&&train.station===journey.to.zone;
 return{train,waiting,atOriginDoors,atDestinationDoors,waitSeconds:Math.max(0,journey.boardAt-clock),remainingSeconds:Math.max(0,journey.arriveAt-clock),station:METRO_STATIONS.find(s=>s.zone===train.station)};
}
export function metroDisembarkPoint(journey,pose,{floorAt=metroWalkSurface,clear=()=>true}={}){
 if(!pose?.atDestinationDoors||!pose.train.open||pose.train.station!==journey.to.zone||journey.track.direction!==journey.to.side)return null;
 const station=journey.to;
 // The central lane is bounded by actual benches/rails. Only accept
 // own-side deck, never street below or any other district fallback.
 for(const along of [0,.85,-.85,1.5,-1.5])for(const side of [4.7,4.35,5.05]){
  const p=stationPoint(station,along,side),floor=floorAt(p.x,p.z,{priorY:PLATFORM_Y+.025});
  if(floor?.kind!=='metro platform'||Math.abs(floor.y-PLATFORM_Y)>.025)continue;
  const result={...p,y:floor.y+.025,yaw:Math.atan2(-station.dx*station.accessDirection,-station.dz*station.accessDirection),kind:floor.kind};
  if(clear(result))return result;
 }
 return null;
}
