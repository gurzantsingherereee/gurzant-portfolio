// Surveyed, original named locality within the existing Central Agricultural
// Basin. These are world metres, not latitude/longitude or a second game scene.
export const HARVEST_VILLAGE = Object.freeze({id:'central-basin',name:'Harvest Village · Central Agricultural Basin',x:-416923,z:-78462});
export const HARVEST_VILLAGE_RADIUS=170;
export const inHarvestVillage=(x,z)=>Math.hypot(x-HARVEST_VILLAGE.x,z-HARVEST_VILLAGE.z)<HARVEST_VILLAGE_RADIUS;
const raw=[[[0,0],[-6,3],[-11,5]],[[0,0],[9,-1],[18,-2]],[[0,0],[3,18],[5,34],[5,44],[8,54]],[[0,0],[-6,-8],[-12,-15.4]],[[0,0],[10,-10],[18,-18]],[[3,18],[-5,25],[-14,29.8]]];
export const HARVEST_WALK_PATHS=raw.map(path=>path.map(([x,z])=>Object.freeze({x:x+HARVEST_VILLAGE.x,z:z+HARVEST_VILLAGE.z})));
export const namedHarvestDestination=d=>d.id===HARVEST_VILLAGE.id?{...d,...HARVEST_VILLAGE}:d;
