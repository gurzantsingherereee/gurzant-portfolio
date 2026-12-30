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

// Exact rendered height from near tile mesh; height modifiers at road cuts
// are not necessarily the same as the triangle mesh's interpolated surface.
// Geometry starts with the rectangular surface vertices then its skirts.
export function corridorTileFloor(tile,x,z){
 if(!tile||tile.lod!==1)return null;
 const g=tile.ground.geometry,a=g.attributes.position.array,lim=g.userData.surfaceVertexCount;
 let nx=1;while(nx<lim&&a[nx*3+2]===a[2])nx++;
 const nz=lim/nx;if(nx<2||!Number.isInteger(nz)||nz<2)return null;
 const localX=x-tile.ox,localZ=z-tile.oz;
 function bound(v,n,get){if(v<get(0)||v>get(n-1))return -1;let lo=0,hi=n-1;while(hi-lo>1){const m=(lo+hi)>>1;if(get(m)<=v)lo=m;else hi=m;}return lo;}
 const X=i=>a[i*3],Z=j=>a[j*nx*3+2],ix=bound(localX,nx,X),iz=bound(localZ,nz,Z);if(ix<0||iz<0)return null;
 const u=(localX-X(ix))/(X(ix+1)-X(ix)),v=(localZ-Z(iz))/(Z(iz+1)-Z(iz)),i=(iz*nx+ix)*3,A=a[i+1],B=a[i+4],C=a[i+nx*3+1],D=a[i+nx*3+4];
 return u+v<=1?A+u*(B-A)+v*(C-A):D+(1-u)*(C-D)+(1-v)*(B-D);
}
