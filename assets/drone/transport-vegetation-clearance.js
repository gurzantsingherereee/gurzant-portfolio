// Conservative world-metre clearance for every streamed regional tree slot.
// Existing authentic authored sites are not relocated or replaced. Use the
// actual composed profile, including surveyed road width and reserved rail.
import {FOREST_PLANT_DIMENSIONS} from './forest-vegetation.js';
export function regionalTransportVegetationClear(profile,site){
 const {x,z,scale=1,kind}=site;if(!Number.isFinite(x)||!Number.isFinite(z)||!Number.isFinite(scale))return false;
 const trunk=Math.max(.45,site.radius??.34*scale)+.30,crown=(FOREST_PLANT_DIMENSIONS[kind]?.radius??.9)*scale+.10;
 if(profile.continentalRoadNear?.(x,z,Math.max(crown,trunk))||profile.capitalDevelopmentNear?.(x,z,trunk)||profile.roadAt?.(x,z,{radius:trunk})||profile.waterAt?.(x,z,.12))return false;
 // Some legacy local floor samplers accept a radius argument but only sample
 // the exact point. Check the actual trunk footprint near a transport reserve,
 // or on a legacy profile lacking a radius-aware road query. Do not pay
 // eight extra route-chain samples deep inside each forest tile.
 if(!profile.continentalRoadNear||profile.continentalRoadNear(x,z,Math.max(crown,trunk)+5)){
  for(let i=0;i<8;i++){const a=i*Math.PI/4,px=x+Math.cos(a)*trunk,pz=z+Math.sin(a)*trunk;if(profile.roadAt?.(px,pz)||profile.capitalDevelopmentNear?.(px,pz,.05))return false;}
 }
 return true;
}
