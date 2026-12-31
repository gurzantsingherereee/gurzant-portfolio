// Coordinate ownership follows the actual rendered geometry, not the smaller
// original gameplay rectangle. That rectangle is still used for district
// gameplay and authored road checks; it cannot choose terrain draw ownership.
import {grassMeshHeight} from './grass-detail.js';
import {inCapitalTerrain} from './planning/continental-terrain.js';

export function retainedTravelFloor(x,z,{city=null,continent=null,terrain=null}={}){
 const draw=inCapitalTerrain(x,z)
  ?city?.ground&&city?.stats?.grid?grassMeshHeight(city.ground,city.stats.grid,x,z):null
  :continent?.renderedHeightAt?.(x,z);
 return Number.isFinite(draw)?draw:terrain?.heightAt(x,z);
}

// Only used after actual road/district/hotel/station checks have failed.
// A macro catchment on the atlas is not a built metro district, and the
// actual navigable water mask takes priority over nearest macro region.
export function regionalFallbackZone(x,z,{terrain,geography}={}){
 const water=terrain?.waterAt?.(x,z,0),geo=geography?.(x,z);
 if(water?.kind==='sea')return 'Coastal waters';
 if(water?.kind==='river')return 'River waters';
 if(water?.kind==='lake')return 'Lake waters';
 if(!geo)return 'Continental wilderness';
 if(terrain?.waterAt?.(x,z,8)?.kind==='sea')return 'Coastal shore';
 if(geo.regionId==='capital'){
  const label={coast:'Capital coastal outskirts',forest:'Capital woodland outskirts',mountain:'Capital mountain outskirts',grassland:'Capital countryside',farmland:'Capital farmland'}[geo.biome];
  return label||'Capital outskirts';
 }
 return geo.regionName||'Continental wilderness';
}
