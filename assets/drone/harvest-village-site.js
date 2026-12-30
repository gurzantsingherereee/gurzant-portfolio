// Surveyed, original named locality within the existing Central Agricultural
// Basin. These are world metres, not latitude/longitude or a second game scene.
export const HARVEST_VILLAGE = Object.freeze({id:'central-basin',name:'Harvest Village · Central Agricultural Basin',x:-416923,z:-78462});
export const HARVEST_VILLAGE_RADIUS=170;
export const inHarvestVillage=(x,z)=>Math.hypot(x-HARVEST_VILLAGE.x,z-HARVEST_VILLAGE.z)<HARVEST_VILLAGE_RADIUS;
const raw=[[[0,0],[-6,3],[-11,5]],[[0,0],[9,-1],[18,-2]],[[0,0],[3,18],[5,34],[5,44],[8,54]],[[0,0],[-6,-8],[-12,-15.4]],[[0,0],[10,-10],[18,-18]],[[3,18],[-5,25],[-14,29.8]], // original lane retained
 // Curved courtyard branches inside the existing physical village loop.
 [[-6,-8],[-14,-8.8],[-23,-9.1],[-29,-9.1]],
 [[10,-10],[19,-12.5],[24.4,-15]],
 [[3,18],[-9,17.7],[-20,17.1],[-29,17.3]],
 [[3,18],[13,15.0],[19,13.8],[25.3,18]],
 [[-14,29.8],[-22,29.2],[-26,34],[-29,36.8]],
 [[5,34],[15,31.4],[23,32.2],[29,34.2]],
 [[5,44],[-1,44.8],[-5,47.6],[-7,49.8]],
 // Short approaches from existing outer loop sidewalk, not fake streets.
 [[-47.1,-12],[-50.0,-12]],[[47.1,-13],[50.0,-13]],
 [[-47.1,17],[-50.0,17]],[[47.1,48],[50.0,48]]];
export const HARVEST_WALK_PATHS=raw.map(path=>path.map(([x,z])=>Object.freeze({x:x+HARVEST_VILLAGE.x,z:z+HARVEST_VILLAGE.z})));
export const namedHarvestDestination=d=>d.id===HARVEST_VILLAGE.id?{...d,...HARVEST_VILLAGE}:d;
