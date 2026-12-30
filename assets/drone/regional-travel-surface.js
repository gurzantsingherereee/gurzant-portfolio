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

// At-grade road shoulders intentionally sit up to .5m over the sampled
// terrain. Attach explicit dry-support evidence rather than widening a
// generic layer match (which would permit climbing a separate deck).
export const TERRAIN_EDGE_STEP=.62;
export function terrainEdgeRecord(surface,dryY){
 if(!surface||!Number.isFinite(surface.y))return null;
 if(Number.isFinite(dryY)&&Math.abs(surface.y-dryY)<=TERRAIN_EDGE_STEP)return {...surface,terrainEdge:true};
 return surface;
}
export function chooseRegionalTravelSurface(surface,ground,expectedY,{spawnFromY=null,tolerance=.42,water=null}={}){
 const dry=!water&&ground&&Number.isFinite(ground.y)?terrainEdgeRecord(ground,ground.y):null;
 const road=surface&&Number.isFinite(surface.y)&&(!water||surface.y>=water.level+.19)?terrainEdgeRecord(surface,dry?.y):null;
 const candidates=[road,dry].filter(Boolean);
 if(Number.isFinite(spawnFromY))return candidates.filter(q=>q.y<=spawnFromY+.05).sort((a,b)=>b.y-a.y)[0]||null;
 if(!Number.isFinite(expectedY))return road||dry;
 // If the at-grade paving and terrain overlap, stand on the actual higher
 // physical surface. Never walk/drive beneath a visible kerb or soil top.
 if(road?.terrainEdge&&dry&&Math.abs(road.y-dry.y)<=TERRAIN_EDGE_STEP){const top=road.y>=dry.y?road:dry;return Math.abs(top.y-expectedY)<=TERRAIN_EDGE_STEP?top:null;}
 return candidates.filter(q=>Math.abs(q.y-expectedY)<=(q.terrainEdge?TERRAIN_EDGE_STEP:tolerance)).sort((a,b)=>Math.abs(a.y-expectedY)-Math.abs(b.y-expectedY)||b.y-a.y)[0]||null;
}
