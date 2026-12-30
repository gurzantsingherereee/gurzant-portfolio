// Regional roads, sidewalks and new frontage are measured single-level travel
// surfaces. Refuse a mismatched height instead of falling through to terrain
// under visible paving; original city bridge layer logic remains separate.
export function highestRegionalSurface(...records){
 let top=null;
 for(const r of records)if(r&&Number.isFinite(r.y)&&(!top||r.y>top.y))top=r;
 return top;
}
export function matchRegionalRideSurface(surface,expectedY){
 return surface&&(!Number.isFinite(expectedY)||Math.abs(surface.y-expectedY)<.42)?surface:null;
}
export function regionalAirSpawnHint(surface,altitude,fallback){
 // Never teleport a vehicle to a platform above the airborne player's centre.
 return surface&&Number.isFinite(altitude)&&surface.y<=altitude+.04?surface.y:fallback;
}
