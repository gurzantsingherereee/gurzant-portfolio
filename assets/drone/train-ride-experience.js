// Voluntary alighting only at the doors of the same real scheduled vehicle.
// An exit request never changes position, route, time, train or destination.
import {metroDisembarkPoint} from './metro-service.js';
import {regionalDisembarkPoint} from './rail-travel.js';

export function setJourneyExitRequest(ride,regionalNetwork=null){
 if(!ride?.aboard)return false;
 ride.exitRequested=!ride.exitRequested;
 if(ride.exitRequested&&ride.line==='regional-shuttle'){
  // The network owns the active through service, including merged lines.
  // Restrict indices to it; different lines reuse station index numbers.
  ride.exitStations=[ride.from,...(regionalNetwork?.destinationsFor?.({station:ride.from})||[])];
 }
 return ride.exitRequested;
}
export function requestedRegionalExit(ride,journey,opts){
 if(!ride?.aboard||!ride.exitRequested||!journey?.train?.dwell||journey.train.door<.2||!Number.isInteger(journey.train.station))return null;
 const station=ride.exitStations?.find(s=>s.index===journey.train.station);
 if(!station)return null;
 // Normal destination checks lifted only for this actual current open stop.
 // The exact same surveyed deck and pedestrian-clearance checks still apply.
 return regionalDisembarkPoint({...ride,to:station},{...journey,stage:'arrived'},opts);
}
export function requestedMetroExit(ride,journey,opts){
 const station=journey?.station;
 if(!ride?.aboard||!ride.exitRequested||!station||!journey.train?.open||journey.train.station!==station.zone||station.side!==ride.track.direction)return null;
 return metroDisembarkPoint({...ride,to:station},{...journey,atDestinationDoors:true},opts);
}
// Prioritise only authored portfolio mounts in the visitor's immediate
// neighbourhood, using existing bounded image streaming; no duplicate
// media loader, invented portfolio artwork or new billboard geometry.
export function prioritizeTransitArt(stream,mounts,state){
 if(!stream||!state||!Number.isFinite(state.x)||!Number.isFinite(state.z))return [];
 const nearby=(mounts||[]).map(m=>({id:m.id,d:Math.hypot(m.x-state.x,m.z-state.z)}))
  .filter(m=>m.d<120&&stream.textures?.has(m.id)).sort((a,b)=>a.d-b.d);
 const ids=[...new Set(nearby.map(m=>m.id))].slice(0,6);
 if(ids.length)stream.prioritize(ids,{front:true});
 // Existing district image stream preloads the next real street frontage.
 stream.near?.(state);
 return ids;
}
