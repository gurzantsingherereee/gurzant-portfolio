// Original V3 geography in playable world coordinates (meters). Pure; graph and renderer share these exact constraints.
export const WEST_COAST=[[-330,-230],[-280,-258],[-265,-263],[-200,-258],[-135,-247],[-75,-253],[-8,-263],[52,-255],[85,-244],[125,-233],[175,-213],[220,-193],[280,-163],[330,-140],[550,-90],[900,-50]];
export const SOUTH_COAST=[[-400,420],[-200,370],[-100,350],[35,330],[100,315],[160,286],[205,257],[245,235],[285,216],[325,202],[380,190],[500,180],[900,160]];
const OLD_NORTH_CHANNEL=[[147,-134,14.5],[148,-151,14.5],[154,-169,14],[171,-191,15],[193,-210,16],[225,-238,18],[251,-262,19],[285,-290,21],[320,-325,24],[430,-420,30]];
export const SOUTH_CHANNEL=[[147,-46,14.5],[155,-43,9],[170,-37,9],[190,-28,10],[203,-7,11],[213,26,12],[225,65,13],[246,105,14],[258,148,15],[271,188,16],[293,235,19],[325,275,24]];
export const MARINA={minX:-271,maxX:-229,minZ:67,maxZ:96,entrance:[-272,81],piers:[[{x:-246,z:70},{x:-268,z:70}],[{x:-240,z:82},{x:-261,z:82}],[{x:-234,z:94},{x:-266,z:94}]]};
export const GREENBELT={minX:76,maxX:223,minZ:140,maxZ:236};
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const lerp=(a,b,t)=>a+(b-a)*t;
function catmull(a,b,c,d,t){const t2=t*t,t3=t2*t;return .5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t2+(-a+3*b-3*c+d)*t3);}
function smoothTable(table,x){
 const a=table[0],z=table.at(-1);if(x<=a[0])return a[1];if(x>=z[0])return z[1];
 let i=1;while(i<table.length&&table[i][0]<x)i++;const p=table[Math.max(0,i-2)],q=table[i-1],r=table[i],s=table[Math.min(table.length-1,i+1)];
 const u=(x-q[0])/(r[0]-q[0]);return catmull(p[1],q[1],r[1],s[1],u);
}
export const coastX=z=>smoothTable(WEST_COAST,z);
export const coastZ=x=>smoothTable(SOUTH_COAST,x);
export const seaSigned=(x,z)=>Math.min(x-coastX(z),coastZ(x)-z);
// Use exact sampled spline for channel water mesh, signed mask and road/parcel audit.
export function sampleChannel(points){
 const result=[];
 for(let i=1;i<points.length;i++){
  const p=points[Math.max(0,i-2)],a=points[i-1],b=points[i],q=points[Math.min(points.length-1,i+1)],n=Math.ceil(Math.hypot(b[0]-a[0],b[1]-a[1])/2.5);
  for(let j=0;j<n;j++){const t=j/n;result.push([catmull(p[0],a[0],b[0],q[0],t),catmull(p[1],a[1],b[1],q[1],t),lerp(a[2],b[2],t)]);}
 }
 result.push(points.at(-1));return result;
}
// Extend the real lower reach without changing any authored city-side samples.
export const NORTH_REACH=[[430,-420,30],[460,-441,27],[490,-463,21],[505,-485,18],[518,-507,14],[528,-518,18],[540,-529,14],[550,-537,6],[553,-540,1]];
export const NORTH_CHANNEL=[...OLD_NORTH_CHANNEL,...NORTH_REACH.slice(1)];
const oldSamples=sampleChannel(OLD_NORTH_CHANNEL);
const addedSamples=sampleChannel([OLD_NORTH_CHANNEL.at(-2),...NORTH_REACH]);
const joint=addedSamples.findIndex(p=>p[0]===430&&p[1]===-420);
if(joint<0)throw new Error('North river extension lost its surveyed joint');

export const NORTH_UPPER_ORIGIN=[550,-537];
const UL=Math.hypot(10,8),UX=10/UL,UZ=-8/UL;
export const upperAlong=(x,z)=>(x-550)*UX+(z+537)*UZ;
export const upperAcross=(x,z)=>(x-550)*-UZ+(z+537)*UX;
export const upperPoint=(s,w=0)=>[550+s*UX-w*UZ,-537+s*UZ+w*UX];
export const UPPER_SECTIONS=[[0,6],[8,6],[14,7],[20,9],[28,17],[40,24],[52,21],[62,12],[70,1]];
// A physical 5.34 m drop over 6 m horizontal distance, then the 5.3m pool.
export const upperLevelAt=s=>-.04+5.34*Math.max(0,Math.min(1,(s-14)/6));
export function northRiverLevel(x,z){return upperAlong(x,z)>0&&x>540&&z<-520?upperLevelAt(upperAlong(x,z)):riverLevel(z);}
export const upperScope=(x,z,pad=0)=>{const s=upperAlong(x,z),w=Math.abs(upperAcross(x,z));return s>=-18-pad&&s<=84+pad&&w<=44+pad;};
const upperSamples=[];
for(let i=1;i<UPPER_SECTIONS.length;i++){
 const [a,wa]=UPPER_SECTIONS[i-1],[b,wb]=UPPER_SECTIONS[i],n=Math.ceil((b-a)/2);
 for(let j=1;j<=n;j++){const t=j/n,s=a+(b-a)*t,w=wa+(wb-wa)*t;upperSamples.push([...upperPoint(s),w]);}
}
const lowerSamples=[...oldSamples,...addedSamples.slice(joint+1)];
const poolJoint=lowerSamples.findIndex(p=>p[0]===550&&p[1]===-537);
if(poolJoint<0)throw new Error('North upper pool lost its surveyed joint');
export const NORTH_SAMPLES=[...lowerSamples.slice(0,poolJoint+1),...upperSamples],SOUTH_SAMPLES=sampleChannel(SOUTH_CHANNEL);

export const NORTH_SEAM_INDEX=146;
export const NORTH_REACH_BOUNDS=Object.freeze({minX:345,maxX:615,minZ:-609,maxZ:-328});
const seam=NORTH_SAMPLES[NORTH_SEAM_INDEX],sa=NORTH_SAMPLES[NORTH_SEAM_INDEX-1],sb=NORTH_SAMPLES[NORTH_SEAM_INDEX+1];
const sl=Math.hypot(sb[0]-sa[0],sb[1]-sa[1]),sx=(sb[0]-sa[0])/sl,sz=(sb[1]-sa[1])/sl;
export const northReachSide=(x,z)=>(x-seam[0])*sx+(z-seam[1])*sz;
export const inNorthReach=(x,z,pad=0)=>{const b=NORTH_REACH_BOUNDS;return x>=b.minX-pad&&x<=b.maxX+pad&&z>=b.minZ-pad&&z<=b.maxZ+pad&&northReachSide(x,z)>=-pad;};
export function channelBanks(samples){
 const left=[],right=[];
 for(let i=0;i<samples.length;i++){
  const p=samples[Math.max(0,i-1)],q=samples[i],r=samples[Math.min(samples.length-1,i+1)],dx=r[0]-p[0],dz=r[1]-p[1],len=Math.hypot(dx,dz)||1,ux=-dz/len,uz=dx/len;
  // Downtown mouth edges stay exact, perpendicular to existing north/south rectangular river.
  const nx=i===0?1:ux,nz=i===0?0:uz;
  left.push([q[0]+nx*q[2],q[1]+nz*q[2]]);right.push([q[0]-nx*q[2],q[1]-nz*q[2]]);
 }
 // Orient first sample relative to second to avoid a twist at southern river mouth.
 if(Math.hypot(left[0][0]-left[1][0],left[0][1]-left[1][1])>Math.hypot(right[0][0]-left[1][0],right[0][1]-left[1][1])){[left[0],right[0]]=[right[0],left[0]];}
 return {left,right,polygon:[...left,...right.slice().reverse()]};
}
export const LOWER_NORTH_BANK=channelBanks(lowerSamples),NORTH_BANK=channelBanks(NORTH_SAMPLES),SOUTH_BANK=channelBanks(SOUTH_SAMPLES);
export const riverLevel=z=>-.04-.31*clamp((z-98)/137,0,1);
export const WEST_COAST_SAMPLES=Array.from({length:486},(_,i)=>{const z=-450+i*2;return [coastX(z),z];});
export const SOUTH_COAST_SAMPLES=Array.from({length:486},(_,i)=>{const x=-450+i*2;return [x,coastZ(x)];});
export const MARINA_DECKS=MARINA.piers.map(p=>({z:p[0].z,minX:coastX(p[0].z)-11,maxX:coastX(p[0].z)+2,width:2.1,y:.08}));
export const geographySpec={version:3,westCoast:WEST_COAST,southCoast:SOUTH_COAST,westCoastSamples:WEST_COAST_SAMPLES,southCoastSamples:SOUTH_COAST_SAMPLES,marinaDecks:MARINA_DECKS,northChannel:[...NORTH_SAMPLES],southChannel:SOUTH_CHANNEL,northPolygon:NORTH_BANK.polygon,southPolygon:SOUTH_BANK.polygon,marina:MARINA,greenbelt:GREENBELT,seaLevel:-.35,riverLevelAtDowntown:-.04,notes:['Do not route ordinary road or parcel footprint into water; reserve actual bridge decks at every crossing.','Marina pier footprint reserved; no boat model unless licensed.','Existing authored Downtown rectangular river and Palm quay retain coordinates.']};
