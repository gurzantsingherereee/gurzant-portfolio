// Original natural roadside/river meadow colour, limited to the surveyed
// Sylvan and East Reach corridors. Never changes surface elevations,
// vegetation trunks, road plans, water, collision or world coordinates.
const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x));
const smooth=t=>{t=clamp(t);return t*t*(3-2*t)};
const mix=(a,b,t)=>a+(b-a)*t;
function hash(i,j,s){let n=(Math.imul(i,1836311903)^Math.imul(j,2971215073)^s)|0;n=Math.imul(n^(n>>>16),0x45d9f3b);n=Math.imul(n^(n>>>16),0x45d9f3b);return ((n^(n>>>16))>>>0)/4294967296}
function noise(x,z,k,s){const i=Math.floor(x/k),j=Math.floor(z/k),u=smooth(x/k-i),v=smooth(z/k-j);return mix(mix(hash(i,j,s),hash(i+1,j,s),u),mix(hash(i,j+1,s),hash(i+1,j+1,s),u),v)}
const segments=[[-18700,-8020,-29200,-8020],[-29200,-8020,-31000,-8700],[-31000,-8700,-48000,-12000],[21100,19000,75000,-22500]];
export function corridorMeadowWeight(x,z){
 // Fast bounding boxes make all existing city and distant biomes untouched.
 if(!(x< -18500&&x> -49000&&z< -6700&&z> -13300)&&!(x>20800&&x<75300&&z> -23800&&z<20300))return 0;
 let w=0;for(const [ax,az,bx,bz] of segments){const dx=bx-ax,dz=bz-az,l=dx*dx+dz*dz,t=clamp(((x-ax)*dx+(z-az)*dz)/l),d=Math.hypot(x-ax-t*dx,z-az-t*dz);w=Math.max(w,1-smooth((d-360)/900))}return w;
}
export function corridorGroundTone(x,z,s){
 const weight=corridorMeadowWeight(x,z);
 if(!weight||s.distance<4||s.height<=s.level||!['grassland','forest','urban','farmland'].includes(s.biome))return null;
 // Large irregular patches of tall meadow, faded straw and damp alluvium.
 // Secondary finer grain reads at roadway height without another texture.
 const broad=noise(x,z,142,491),mosaic=noise(x,z,48,981),grain=noise(x,z,21,777),shore=1-smooth((s.distance-9)/86);
 return{weight:weight*.86,green:smooth((broad*.66+mosaic*.34-.23)/.48),straw:smooth((mosaic-.47)/.39),grain,shore};
}
