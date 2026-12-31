// Original Sunset Surf cargo harbour, exact canonical metres from the surveyed
// eastern shore. No national highway or railway is implied by this local build.
export const SUNSET_PORT = Object.freeze({
 id:'sunset-cargo-harbour', name:'Sunset Cargo Harbour',
 shoreX:24584.572824101877, shoreZ:-1494882.2012089563,
 ux:.3483285379711564, uz:.9373725138038113,
 vx:-.9373725138038113, vz:.3483285379711564,
 sea:-.35, apronY:3.5
});
const P=SUNSET_PORT,clamp=t=>Math.max(0,Math.min(1,t)),smooth=t=>{t=clamp(t);return t*t*(3-2*t);};
export function sunsetPortCoord(u,v){return{x:P.shoreX+P.ux*u+P.vx*v,z:P.shoreZ+P.uz*u+P.vz*v};}
export function sunsetPortLocal(x,z){const dx=x-P.shoreX,dz=z-P.shoreZ;return{u:dx*P.ux+dz*P.uz,v:dx*P.vx+dz*P.vz};}
const corners=[sunsetPortCoord(-760,-4650),sunsetPortCoord(760,-4650),sunsetPortCoord(-760,800),sunsetPortCoord(760,800)];
export const SUNSET_PORT_BOUNDS=Object.freeze({minX:Math.min(...corners.map(p=>p.x)),maxX:Math.max(...corners.map(p=>p.x)),minZ:Math.min(...corners.map(p=>p.z)),maxZ:Math.max(...corners.map(p=>p.z))});
export function inSunsetPort(x,z){const b=SUNSET_PORT_BOUNDS;return x>=b.minX&&x<=b.maxX&&z>=b.minZ&&z<=b.maxZ;}
function feather(x,a,b,f){return smooth((x-a)/f)*smooth((b-x)/f);}
function grade(v){return v<230?P.apronY:v<400?P.apronY+(v-230)*.036:9.62+(v-400)*.037;}
// The renderer and the collision/water height sampler read the same sculpted
// canonical terrain grid. No new land on water: dredge applies only to wet
// samples, grading only to dry ones; all outside samples keep identity.
export function sculptSunsetPort(sample,x,z){
 if(!inSunsetPort(x,z)||!sample)return sample;
 const {u,v}=sunsetPortLocal(x,z);
 if(sample.kind==='ocean'||sample.kind==='sea'||sample.distance<0){
  if(v>=-20||v<=-4650)return sample;
  const basin=feather(u,-570,570,65)*feather(v,-450,-20,65);
  const channel=feather(u,-180,180,60)*feather(v,-4650,-240,90);
  const w=Math.max(basin,channel);
  if(!w)return sample;
  const target=Math.min(sample.height,P.sea-12);
  if(target===sample.height)return sample;
  return {...sample,height:sample.height+(target-sample.height)*w,portEarthwork:'dredged'};
 }
 if(v<45||v>800||Math.abs(u)>760)return sample;
 const w=feather(u,-760,760,110)*feather(v,45,800,120);
 if(!w)return sample;
 const y=sample.height+(grade(v)-sample.height)*w;
 return {...sample,height:Math.max(sample.level+.02,y),portEarthwork:'terrace'};
}
