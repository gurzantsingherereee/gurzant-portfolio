// Original local woodland landscape sculpt on the existing country grid.
// All heights are physical terrain heights, not decorative horizon meshes.
import {WOODLAND_SWIM_SITE} from './regional-swim-site.js';
import {CONTINENT_DESTINATIONS} from './continent-zoning.js';
const deep=CONTINENT_DESTINATIONS.find(s=>s.id==='deepwood');
export const WOODLAND_LANDSCAPES=Object.freeze([
 Object.freeze({id:'woodland-lake-bank',x:WOODLAND_SWIM_SITE.x,z:WOODLAND_SWIM_SITE.z,rx:780,rz:920,site:'lake',
  hills:[[-330,230,235,250,51,-.16],[380,190,250,210,47,.27],[-460,530,280,240,76,-.35],[180,650,340,220,72,.30],[-50,390,240,170,34,-.13]]}),
 Object.freeze({id:'deepwood',x:deep.x,z:deep.z,rx:780,rz:780,site:'forest',
  hills:[[-250,-220,210,250,59,-.5],[280,-260,235,270,67,.4],[-355,210,240,180,43,-.45],[198,300,230,190,55,.10],[-80,-550,250,170,44,.30]]})
]);
const smooth=v=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v)},mix=(a,b,t)=>a+(b-a)*t,fract=v=>v-Math.floor(v);
function hash(x,z,k){return fract(Math.sin(x*127.1+z*311.7+k*85.24)*43758.5453)}
function noise(x,z,step,k){const i=Math.floor(x/step),j=Math.floor(z/step),u=smooth(x/step-i),v=smooth(z/step-j);return mix(mix(hash(i,j,k),hash(i+1,j,k),u),mix(hash(i,j+1,k),hash(i+1,j+1,k),u),v)}
export function woodlandLandscapeAt(x,z){return WOODLAND_LANDSCAPES.find(s=>Math.abs(x-s.x)<s.rx&&Math.abs(z-s.z)<s.rz)||null;}
function ridge(a,b,hill){const [x,z,rx,rz,h,theta]=hill,dx=a-x,dz=b-z,c=Math.cos(theta),s=Math.sin(theta),u=(dx*c+dz*s)/rx,v=(-dx*s+dz*c)/rz;
 const distorted=Math.hypot(u,v)*(1+(noise(a,b,55,3)-.5)*.19)+.036*Math.sin(Math.atan2(v,u)*5.0),fall=smooth((1.3-distorted)/1.3),shoulder=smooth((.88-distorted)/.88);return h*(fall*.58+shoulder*.42);}
export function sculptWoodlandRelief(base,x,z){
 const site=woodlandLandscapeAt(x,z);if(!site)return base;
 const a=x-site.x,b=z-site.z;if(base.kind||base.distance<0)return {...base,woodlandSite:site.id,woodlandRelief:0,woodlandSlopeRock:0};
 // Keep the entire original actual swim launch lane and all shallow water,
 // and a generous clear radius around Deepwood's existing arrival point.
 const arrival=smooth((Math.hypot(a,b)-40)/80),bank=site.site==='lake'?smooth((b-46)/95)*smooth((base.distance-40)/100):smooth((base.distance-30)/80),edge=smooth(Math.min(site.rx-Math.abs(a),site.rz-Math.abs(b))/100);
 if(!arrival||!bank||!edge)return {...base,woodlandSite:site.id,woodlandRelief:0,woodlandSlopeRock:0};
 let h=0;for(const hill of site.hills)h=Math.max(h,ridge(a,b,hill));
 const folds=(noise(a,b,26,5)-.5)*2.4+(noise(a,b,70,7)-.5)*4.0;
 const erosion=.87+.13*noise(a,b,84,8)-.06*Math.pow(Math.abs(Math.sin(a*.053+b*.031+noise(a,b,42,9)*4)),5);
 h=Math.max(0,h*erosion+folds*smooth(h/8))*arrival*bank*edge;
 const rock=smooth((h-10)/45)*smooth((noise(a,b,52,17)-.3)/.55)*.65;
 return {...base,height:base.height+h,woodlandSite:site.id,woodlandRelief:h,woodlandSlopeRock:rock};
}
export function woodlandGroundTone(x,z,s){const site=woodlandLandscapeAt(x,z);if(!site)return null;const a=x-site.x,b=z-site.z;
 const grain=noise(a,b,36,801),shade=noise(a,b,94,802),moss=noise(a,b,14,803);
 return {grain,shade,moss,shore:site.site==='lake'&&s.distance>=0?smooth((25-s.distance)/22):0,rock:s.woodlandSlopeRock||0};
}
