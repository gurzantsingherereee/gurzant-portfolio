// Regional swimming uses the same near L1 terrain/water triangulation that is
// rendered. Named banks below are surveyed dry arrival waypoints; they are
// optional navigation hints, not an invisible fence around valid water.
import {CONTINENT_BOUNDS,CONTINENT_LAKES,continentWater} from './continent-zoning.js';
import {createSwimNavigation} from './swim-navigation.js';
const lake=CONTINENT_LAKES.find(l=>l.id==='woodland-lake');
const x=lake.x,z=lake.z+lake.rz+1.5;
export const WOODLAND_SWIM_SITE=Object.freeze({id:'woodland-swim-bank',name:'Great Woodland Lake · swim bank',waterName:'Great Woodland Lake',kind:'lake',x,z,yaw:0,
 bounds:Object.freeze({minX:x-100,maxX:x+100,minZ:z-335,maxZ:z+35})});
export const REGIONAL_SWIM_SITES=Object.freeze([
 WOODLAND_SWIM_SITE,
 // Coordinates are physically surveyed dry approach points on the exact
 // fixed 14m near-mesh triangulation, not cartographic centre/radius guesses.
 {id:'north-ridge-swim-bank',name:'North Ridge Lake · swim bank',waterName:'North Ridge Lake',kind:'lake',x:-496923.07692307694,z:-514122.57692307694,yaw:0},
 {id:'west-valley-swim-bank',name:'West Valley Reservoir · swim bank',waterName:'West Valley Reservoir',kind:'lake',x:-824615.3846153846,z:101863.03846153847,yaw:0},
 {id:'sylvan-swim-bank',name:'Great Sylvan River · swim bank',waterName:'Great Sylvan River',kind:'river',x:-167783.26749562364,z:186656.1690481037,yaw:-2.4487131113119918},
 {id:'thunder-swim-bank',name:'Thunder River · swim bank',waterName:'Thunder River',kind:'river',x:-717723.102594394,z:231999.99012641652,yaw:-1.9379701606131159},
 {id:'coral-haven-swim-bank',name:'Coral Haven coast · swim bank',waterName:'Coral Haven coast',kind:'sea',x:431102.54197708465,z:287979.7971784627,yaw:-2.0176387952806607}
].map(Object.freeze));
export function atWoodlandSwimSite(p){const b=WOODLAND_SWIM_SITE.bounds;return Number.isFinite(p?.x)&&Number.isFinite(p?.z)&&p.x>=b.minX&&p.x<=b.maxX&&p.z>=b.minZ&&p.z<=b.maxZ;}
export function regionalSwimDestination(profile,site){
 if(!site||!profile?.continental||profile.waterAt(site.x,site.z,.34))return null;
 const y=profile.heightAt(site.x,site.z),walk=profile.surfaceAt(site.x,site.z);
 if(!walk||!Number.isFinite(y))return null;
 return {...site,regional:true,swimBank:true,arrivalY:Math.max(y,walk.y)+5};
}
export function regionalSwimDestinations(profile){return REGIONAL_SWIM_SITES.map(site=>regionalSwimDestination(profile,site)).filter(Boolean)}
export function regionalSwimBank(id){return REGIONAL_SWIM_SITES.find(s=>s.id===id)||null}
export function woodlandSwimDestination(profile){return regionalSwimDestination(profile,WOODLAND_SWIM_SITE)}
export function regionalSwimLabel(p){
 const named=REGIONAL_SWIM_SITES.find(s=>Math.hypot(s.x-p.x,s.z-p.z)<1300&&s.kind===p.waterKind);
 const water=continentWater(p.x,p.z);return named?.waterName||water.name||(p.waterKind==='sea'?'Coastal water':p.waterKind==='river'?'River':'Lake');
}
// Same old-ocean clipping rule as makeChunk(): original sea still owns the
// inner square. Only genuinely raised water is emitted there. Do not invent
// a regional swimming surface over a clipped sea triangle when a different
// old capital system owns the physical water. The capital nav stays intact.
export function regionalPhysicalWaterAt(layer,x,z){
 if(!Number.isFinite(x)||!Number.isFinite(z)||!layer?.physicalTileAt(x,z)?.hasWater)return null;
 const q=layer.profile.waterAt(x,z),bed=layer.profile.heightAt(x,z);
 if(!q||!Number.isFinite(q.level)||!Number.isFinite(bed)||bed>=q.level)return null;
 if(Math.max(Math.abs(x),Math.abs(z))<2600&&q.level<-.33)return null;
 return ['lake','river','sea'].includes(q.kind)?q:null;
}
export function createRegionalSwimNavigation(layer,{walkFloor,boxes=()=>[],bounds=CONTINENT_BOUNDS}={}){
 if(!layer?.profile?.continental||typeof layer.physicalTileAt!=='function'||typeof walkFloor!=='function')return null;
 const terrain={waterAt:(x,z)=>regionalPhysicalWaterAt(layer,x,z),
   heightAt:(x,z)=>layer.physicalTileAt(x,z)?layer.profile.heightAt(x,z):NaN};
 // Require a loaded L1 dry floor even for leaving the water; render-only
 // coarse horizon tiles and unloaded terrain cannot be valid exit paths.
 const dryWalk=(x,z,opts)=>layer.physicalTileAt(x,z)?walkFloor(x,z,opts):null;
 return createSwimNavigation({terrain,bounds,bedAt:terrain.heightAt,walkFloor:dryWalk,boxes,minWetDepth:.035});
}
export function createWoodlandSwimNavigation(layer,opts={}){
 // Preserve the originally published Woodland-only proof API, while world.js
 // now calls the generic regional navigator.
 return createRegionalSwimNavigation(layer,{...opts,bounds:WOODLAND_SWIM_SITE.bounds});
}
