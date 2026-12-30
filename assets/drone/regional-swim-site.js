// One explicitly surveyed playable section of the existing continental lake,
// not permission to traverse unbuilt national coastline, rivers or sea.
import {CONTINENT_LAKES} from './continent-zoning.js';
import {createSwimNavigation} from './swim-navigation.js';
const lake=CONTINENT_LAKES.find(l=>l.id==='woodland-lake');
const x=lake.x,z=lake.z+lake.rz+1.5;
export const WOODLAND_SWIM_SITE=Object.freeze({id:'woodland-swim-bank',name:'Great Woodland Lake · swim bank',x,z,yaw:0,
 bounds:Object.freeze({minX:x-100,maxX:x+100,minZ:z-335,maxZ:z+35})});
export function atWoodlandSwimSite(p){const b=WOODLAND_SWIM_SITE.bounds;return Number.isFinite(p?.x)&&Number.isFinite(p?.z)&&p.x>=b.minX&&p.x<=b.maxX&&p.z>=b.minZ&&p.z<=b.maxZ;}
export function woodlandSwimDestination(profile){
 const p=WOODLAND_SWIM_SITE;if(!profile?.continental||profile.waterAt(p.x,p.z,.34))return null;
 const y=profile.heightAt(p.x,p.z);if(!Number.isFinite(y))return null;
 return {...p,regional:true,arrivalY:y+5};
}
export function createWoodlandSwimNavigation(layer,{walkFloor,boxes=()=>[]}={}){
 if(!layer?.profile?.continental||typeof layer.physicalTileAt!=='function')return null;
 const terrain={waterAt(x,z){const tile=layer.physicalTileAt(x,z);if(!tile?.hasWater)return null;const q=layer.profile.waterAt(x,z);return q?.kind==='lake'?q:null;},heightAt:(x,z)=>layer.physicalTileAt(x,z)?layer.profile.heightAt(x,z):NaN};
 return createSwimNavigation({terrain,bounds:WOODLAND_SWIM_SITE.bounds,bedAt:terrain.heightAt,walkFloor,boxes,minWetDepth:.035});
}
