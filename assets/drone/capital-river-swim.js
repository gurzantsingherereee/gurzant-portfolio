// The retained northern capital river crosses the original city limits.
// Extend only this actual river's swim domain, not unrelated regional water.
import {NORTH_REACH_BOUNDS} from './planning/organic-geography-v3.js';
export const CAPITAL_NORTH_RIVER_BANK=Object.freeze({id:'upper-capital-river-bank',name:'Upper Capital River · natural swim bank',x:427.35457682421196,z:-379.3064013770198,regional:true});
export const CAPITAL_UPPER_POOL_BANK=Object.freeze({id:'capital-upper-mountain-pool',name:'Capital mountain pool · cascade overlook',x:561.74,z:-568.75,regional:true});
export const CAPITAL_TRIBUTARY_POOL_BANK=Object.freeze({id:'capital-tributary-spring',name:'High mountain spring · river tributary',x:280,z:-461,regional:true});
export function capitalRiverSwimArea(x,z,terrain,limits){
 return Number.isFinite(x)&&Number.isFinite(z)&&x>limits.maxX&&x<=NORTH_REACH_BOUNDS.maxX&&z<=-273&&z>=NORTH_REACH_BOUNDS.minZ&&
  (terrain?.waterAt(x,z)?.kind==='river'||Number.isFinite(terrain?.riverSigned?.(x,z))&&terrain.riverSigned(x,z)<=6);
}
export function capitalRiverSwimTerrain(terrain,limits){
 const inside=(x,z)=>x>=limits.minX&&x<=limits.maxX&&z>=limits.far&&z<=limits.near;
 return {bounds:{minX:limits.minX,maxX:Math.max(limits.maxX,NORTH_REACH_BOUNDS.maxX),minZ:Math.min(limits.far,NORTH_REACH_BOUNDS.minZ),maxZ:limits.near},
  terrain:{heightAt:terrain.heightAt,waterAt(x,z,r=0){const w=terrain.waterAt(x,z,r);return inside(x,z)?w:capitalRiverSwimArea(x,z,terrain,limits)&&w?.kind==='river'?w:null;}}};
}
