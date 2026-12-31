// Original surveyed western reservoir outlet. The existing six-metre scenic
// road is the crest: no changed route points or grading outside this crossing.
import {LAKE_RESERVOIR_SHORE} from './mountain-geography.js';
export const DAM_CREST=Object.freeze({id:'mountain-reservoir-dam',name:'Mountain reservoir dam · scenic crest road',x:-176.7230432540531,z:-391.38254493315054,y:7.975122693599305,nx:-.7264453101998456,nz:.6872242801943556,regional:true});
export const DAM_APPROACH=Object.freeze({id:'mountain-reservoir-dam',name:'Mountain Reservoir · dam crest road',x:-191.15656390352882,z:-407.5472984610992,y:8.314240097282527,regional:true});
export const DAM_SECTIONS=Object.freeze([[-24,6],[-8,6],[-3,5.7],[8,5.7],[18,4.8],[30,3.75],[44,2.45],[55,1.4],[67.5,-.35],[79,-.35]]);
export const DAM_WATER_HALF=3, DAM_CUT_HALF=14;
const {x:X,z:Z,nx:DX,nz:DZ}=DAM_CREST;
export function damLocal(x,z){return [(x-X)*DX+(z-Z)*DZ,-(x-X)*DZ+(z-Z)*DX]}
export function damPoint(s,n=0){return [X+s*DX-n*DZ,Z+s*DZ+n*DX]}
export function damScope(x,z,pad=0){if(x< -247-pad||x> -145+pad||z< -425-pad||z> -325+pad)return false;const [s,n]=damLocal(x,z);return s>=-24-pad&&s<=79+pad&&Math.abs(n)<=DAM_CUT_HALF+pad}
export function damLevel(s){for(let i=1;i<DAM_SECTIONS.length;i++){const a=DAM_SECTIONS[i-1],b=DAM_SECTIONS[i];if(s<=b[0])return a[1]+(b[1]-a[1])*Math.max(0,(s-a[0])/(b[0]-a[0]));}return -.35}
export const DAM_RESERVOIR_EDGE=Object.freeze(LAKE_RESERVOIR_SHORE.slice(66,81).map(p=>damLocal(...p)));
export function damReservoirEdge(n){for(let i=1;i<DAM_RESERVOIR_EDGE.length;i++){const a=DAM_RESERVOIR_EDGE[i-1],b=DAM_RESERVOIR_EDGE[i];if(n<=b[1])return a[0]+(b[0]-a[0])*(n-a[1])/(b[1]-a[1]);}return DAM_RESERVOIR_EDGE.at(-1)[0]}
export function damSigned(x,z){if(!damScope(x,z,3))return Infinity;const [s,n]=damLocal(x,z);return Math.max(Math.abs(n)-DAM_WATER_HALF,-22-s,s-79)}
// A source-water trough, real eroded gorge and sea mouth. Dry earth is
// reshaped only inside the surveyed corridor; rail/capital routes untouched.
const smooth=t=>{t=Math.max(0,Math.min(1,t));return t*t*(3-2*t)};
export function damTerrainHeight(x,z,old){if(!damScope(x,z))return old;const [s,n]=damLocal(x,z),d=Math.abs(n),water=damLevel(s),bed=water-1.2;
 if(s<damReservoirEdge(n)-.05)return old;
 if(s>78)return old;
 const shore=water+.24;
 if(d<=3)return bed+(shore-bed)*smooth((d-2.0)/1.0);
 if(d<6){const wall=Math.max(shore,Math.min(old,water+2.2+(s>11?1.8:0)));return shore+(wall-shore)*smooth((d-3)/3)}
 return d<DAM_CUT_HALF?old+(Math.max(shore,Math.min(old,water+4.0))-old)*(1-smooth((d-6)/(DAM_CUT_HALF-6))):old;
}
export function isDamCrestCrossing(id,x,z,y,water){if(id!=='mountain-south-lakeshore'||water?.region!=='mountain-dam-outlet')return false;const [s,n]=damLocal(x,z);return Math.abs(s)<3.6&&Math.abs(n)<6&&y>=water.level+1.2}

// A short engineered inlet bank, flaring beside the channel, anchors the
// lake shore against mesh interpolation. Existing reservoir remains intact
// except for this narrow actual cut-side return.
export function damInletBank(x,z,old){if(!damScope(x,z))return old;const [s,n]=damLocal(x,z),d=Math.abs(n),offset=s-damReservoirEdge(n);if(d<=3.5||d>=12||offset< -4||offset>6)return old;const lateral=smooth((d-3.5)/1.2)*(1-smooth((d-10)/2)),long=smooth((offset+4)/1.8)*(1-smooth((offset-3.5)/2.5));return Math.max(old,old+(6.55-old)*lateral*long)}
