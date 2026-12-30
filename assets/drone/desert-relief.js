// Original local canyon geomorphology. The same terrain vertex field is used
// by render and physics, so mesas are never non-colliding scenery impostors.
// The established cross-shaped settlement access and both approach axes
// remain unchanged, including the terrain under the existing house AABBs.
import {DESERT_SITE} from './continent-zoning.js';
const smooth=v=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v)};
export function desertMesaHeight(x,z){
 const u=x-DESERT_SITE.x,v=z-DESERT_SITE.z;
 if(Math.abs(u)<38||Math.abs(v)<27||Math.abs(u)>430||Math.abs(v)>510)return 0;
 const edge=smooth((Math.abs(u)-38)/46)*smooth((Math.abs(v)-27)/45);
 let h=0;
 // Eroded broad mesas with separated talus shoulders, varied elevations and
 // irregular faces; continuous at edges and sampled by original 14m terrain.
 for(const [cx,cz,rx,rz,peak] of [[-133,-154,104,150,56],[153,-166,112,163,72],[-192,160,132,129,65],[173,166,110,137,49],[-310,120,104,150,87],[305,-105,96,168,81]]){
  const du=(u-cx)/rx,dv=(v-cz)/rz;
  const radial=Math.hypot(du,dv),a=Math.atan2(dv,du);
  const d=radial*(1+.08*Math.sin(a*5+cx)+.065*Math.cos(a*8+cz));
  const shoulder=smooth((1.02-d)/.48)*.23,mesa=smooth((.73-d)/.19)*.77;
  const stratum=.91+.032*Math.cos(u*.08+v*.027)+.035*Math.sin(v*.061-u*.022);
  h=Math.max(h,peak*(shoulder+mesa)*stratum);
 }
 return h*edge;
}
export function desertRockTone(x,z,alt){
 const h=desertMesaHeight(x,z),q=(alt+Math.sin(x*.033+z*.022)*1.3)/5.8;
 const seam=Math.abs(q-Math.round(q)),layer=.5+.5*Math.sin(q*Math.PI*2);
 return {rock:smooth((h-1.2)/7.2),layer,seam:smooth((.17-seam)/.17)};
}
