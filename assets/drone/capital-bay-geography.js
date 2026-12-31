// Candidate continental reauthoring: one true ocean bay from the south shore
// toward the retained Capital's original local waterfront. In world metres.
// No GPS, invented teleport, separate map, canal/trench, or relocated city.
import {CONTINENT_COAST,continentGeography} from './continent-zoning.js';
const km=1000;
// Original south coast vertices 31 (-62km,+385km), 32 (-160km,+469km),
// 33 (-303km,+526km). Carve a broad, curved gulf; leave Riverfront port
// east of the bay and Southern canopy rainforest west of it.
export const CAPITAL_BAY_INNER=Object.freeze([
 [-93,355],[-102,325],[-91,280],[-67,215],[-47,151],[-30,95],[-15,53],[-7,27],[-3,12],[-1.4,4],[-.15,1.9],[-.35,.85],[-.72,.43],[-1.1,.65],[-2.2,1.45],[-4.8,4.5],[-10,12],[-23,25],[-42,44],[-69,72],[-98,110],[-137,156],[-170,213],[-205,273],[-235,335],[-263,408]
].map(q=>Object.freeze(q.map(v=>v*km))));
export const CAPITAL_BAY_COAST=Object.freeze([...CONTINENT_COAST.slice(0,32),...CAPITAL_BAY_INNER,...CONTINENT_COAST.slice(33)]);
const boundary=[CONTINENT_COAST[31],...CAPITAL_BAY_INNER,CONTINENT_COAST[33]],edges=boundary.slice(1).map((b,i)=>{const a=boundary[i],dx=b[0]-a[0],dz=b[1]-a[1];return{a,b,dx,dz,d:dx*dx+dz*dz};});
const poly=[...boundary,CONTINENT_COAST[32]];
const inPolygon=(x,z,p)=>p.reduce((yes,a,i)=>{const b=p[(i+1)%p.length];return ((a[1]>z)!==(b[1]>z))&&x<(b[0]-a[0])*(z-a[1])/(b[1]-a[1])+a[0]?!yes:yes},false);
const edgeDistance=(x,z)=>Math.min(...edges.map(({a,dx,dz,d})=>{const t=Math.max(0,Math.min(1,((x-a[0])*dx+(z-a[1])*dz)/d));return Math.hypot(x-a[0]-t*dx,z-a[1]-t*dz);}));
export function capitalBayInfo(x,z){
 if(x<-305000||x>5000||z<-3000||z>530000)return null;
 const d=edgeDistance(x,z),inside=inPolygon(x,z,poly);
 return {inside,shore:inside?-d:d};
}
export function capitalBayGeography(x,z){
 const old=continentGeography(x,z),bay=capitalBayInfo(x,z);if(!bay)return old;
 if(bay.inside)return {...old,biome:'ocean',isLand:false,isWater:true,waterKind:'ocean',waterDistance:Math.min(old.waterDistance,bay.shore),coastDistance:Math.min(old.coastDistance,bay.shore),waterWidth:0,agricultural:false,color:0x174954,capitalBay:true,bayShore:bay.shore};
 if(bay.shore<old.coastDistance){
  const coastDistance=bay.shore,waterDistance=Math.min(old.waterDistance,coastDistance);
  return {...old,coastDistance,waterDistance,capitalBayBank:true,bayShore:bay.shore,biome:!old.waterKind&&coastDistance<200?'coast':old.biome};
 }
 return old;
}
