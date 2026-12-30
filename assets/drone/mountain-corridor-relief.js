// Original local sculpted granite / slate ridge above Northern Connector.
// The protected route and dry settlements stay precisely at their old
// elevations. New relief exists only on already dry natural terrain.
export const MOUNTAIN_DETAIL_BOUNDS=Object.freeze({minX:-560,maxX:280,minZ:-1680,maxZ:-840});
export const MOUNTAIN_DETAIL_CELL=7;
const B=MOUNTAIN_DETAIL_BOUNDS;
const smooth=v=>{v=Math.max(0,Math.min(1,v));return v*v*(3-2*v);};
const mix=(a,b,t)=>a+(b-a)*t;
const fract=x=>x-Math.floor(x);
const hash=(i,j,seed)=>fract(Math.sin(i*127.1+j*311.7+seed*17.7)*43758.5453);
function noise(x,z,step,seed){const a=Math.floor(x/step),b=Math.floor(z/step),u=smooth(x/step-a),v=smooth(z/step-b);return mix(mix(hash(a,b,seed),hash(a+1,b,seed),u),mix(hash(a,b+1,seed),hash(a+1,b+1,seed),u),v);}
export function inMountainDetail(x,z){return x>=B.minX&&x<=B.maxX&&z>=B.minZ&&z<=B.maxZ;}
export function mountainDetailTile(r){return r.minX>=B.minX&&r.maxX<=B.maxX&&r.minZ>=B.minZ&&r.maxZ<=B.maxZ;}
const ranges=[
 // Eroded spurs climb west of the carriageway. Northern ranges close the
 // low horizon above the existing turnaround, not beneath North Quarter.
 {x:-245,z:-1085,rx:102,rz:143,h:49,a:-.23},
 {x:-275,z:-1254,rx:130,rz:172,h:89,a:-.25},
 {x:-358,z:-1454,rx:176,rz:189,h:120,a:-.51},
 {x:-124,z:-1512,rx:159,rz:133,h:103,a:.12},
 {x:117,z:-1540,rx:150,rz:116,h:90,a:.30}
];
export function mountainCorridorRelief(x,z,base){
 if(!inMountainDetail(x,z)||base.kind||!Number.isFinite(base.height)||!(base.distance>7))return 0;
 // A broad exclusion protects the old 6m road, 24–37m graded edges,
 // new district lots and bridges. Fade is measured on world coordinates.
 const west=smooth((-x-185)/62),north=smooth((-z-1360)/70);
 const protect=Math.max(west,north);
 if(!protect)return 0;
 const wetFade=smooth((base.distance-7)/30),outer=smooth(Math.min(x-B.minX,B.maxX-x,z-B.minZ,B.maxZ-z)/65);
 let h=0;
 for(const r of ranges){
  const du=x-r.x,dv=z-r.z,c=Math.cos(r.a),s=Math.sin(r.a),u=(du*c+dv*s)/r.rx,v=(-du*s+dv*c)/r.rz;
  const a=Math.atan2(v,u),warped=Math.hypot(u,v)*(1+.14*(noise(x,z,52,67)-.5)+.07*Math.sin(a*5+r.x));
  // Rounded talus shoulders and steep irregular ridgeline, with erosion
  // channels at two distinct scales rather than symmetric cone peaks.
  const shoulder=smooth((1.10-warped)/.78)*.5,spine=smooth((.73-warped)/.59)*.5;
  const grooves=.72+.28*noise(x,z,44,17),gully=Math.pow(Math.abs(Math.sin(x*.060+z*.024+(noise(x,z,43,89)-.5)*4.8)),6);
  const mountain=r.h*(shoulder+spine)*grooves*(1-.16*gully);
  h=Math.max(h,mountain);
 }
 const finer=(noise(x,z,19,47)-.5)*3.0+(noise(x,z,8,22)-.5)*.85;
 return Math.max(0,h+finer*smooth(h/12))*protect*wetFade*outer;
}
export function mountainRockStyle(x,z,height,relief){
 const h=Math.max(0,relief),rock=smooth((h-7)/30),stratum=.5+.5*Math.sin(height*.71+noise(x,z,42,18)*4.5);
 return {rock,grain:noise(x,z,22,33),stratum};
}
