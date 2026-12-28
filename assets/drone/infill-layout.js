// Five original authored facade types. Min/max measured from the actual optimized GLB.
import {DISTRICTS,CONTACT,LAUNCH,nearestPad} from './flight.js';
export const INFILL_MODELS={
 InfillDecoCafe:{min:[-5.525,0,-4.875],max:[5.590,11.545,6.215]},
 InfillHeritage:{min:[-5.36,0,-4.775],max:[5.36,14.275,5.955]},
 InfillStudio:{min:[-6.235,0,-5.2],max:[6.235,11.175,6.04]},
 InfillOffice:{min:[-7.205,0,-5.525],max:[7.205,16.515,5.92]},
 InfillBalcony:{min:[-5.735,0,-5.1],max:[5.736,13.825,6.425]}
};
const palettes={
 food:['InfillHeritage','InfillDecoCafe','InfillHeritage'],beauty:['InfillBalcony','InfillDecoCafe','InfillBalcony'],
 tech:['InfillOffice','InfillStudio','InfillOffice'],drinks:['InfillDecoCafe','InfillBalcony','InfillStudio'],
 studio:['InfillStudio','InfillOffice','InfillDecoCafe'],village:['InfillHeritage','InfillDecoCafe','InfillBalcony'],
 contact:['InfillBalcony','InfillDecoCafe','InfillHeritage'],launch:['InfillDecoCafe','InfillHeritage','InfillStudio']
};
export function planInfillBuilding(row,index,road=null){
 const [x,z,h,w,d]=row,district=nearestPad({x,z},[LAUNCH,...DISTRICTS,CONTACT]);const options=palettes[district.id]||palettes.launch,model=options[index%options.length],{min,max}=INFILL_MODELS[model];
 const yaw=road&&Math.hypot(road.x-x,road.z-z)>.01?Math.atan2(road.x-x,road.z-z):(index%4)*Math.PI/2;
 const c=Math.cos(yaw),s=Math.sin(yaw),sx=Math.abs(c)*(max[0]-min[0])+Math.abs(s)*(max[2]-min[2]),sz=Math.abs(s)*(max[0]-min[0])+Math.abs(c)*(max[2]-min[2]);
 const scale=Math.min(1.05,w/sx,d/sz),mx=(max[0]+min[0])/2,mz=(max[2]+min[2])/2;
 const px=x-scale*(c*mx+s*mz),pz=z-scale*(-s*mx+c*mz);
 return{model,x:px,y:0,z:pz,yaw,scale,district:district.id,lotX:x,lotZ:z,w:scale*sx,d:scale*sz,h:scale*(max[1]-min[1]),fallbackH:h,fallbackW:w,fallbackD:d};
}
