// Surveyed real woodland copse pocket beside the existing Sylvan country
// highway. Original deterministic site plan; existing trunks are retained.
// All physical roads, buildings, tributaries, rail and soil levels unchanged.
const clamp=(f)=>Math.min(1,Math.max(0,f)),smooth=f=>{f=clamp(f);return f*f*(3-2*f)};
const mix=(a,b,t)=>a+(b-a)*t;
const hash=(x,z,k)=>{let n=Math.imul(x,0x45d9f3b)^Math.imul(z,0x27d4eb2d)^k;n=Math.imul(n^(n>>>16),0x45d9f3b);n=Math.imul(n^(n>>>16),0x45d9f3b);return((n^(n>>>16))>>>0)/4294967296;};
function noise(x,z,s,k){const i=Math.floor(x/s),j=Math.floor(z/s),u=smooth(x/s-i),v=smooth(z/s-j);return mix(mix(hash(i,j,k),hash(i+1,j,k),u),mix(hash(i,j+1,k),hash(i+1,j+1,k),u),v);}
const B=Object.freeze({minX:-42200,maxX:-37100,minZ:-12050,maxZ:-8700});
const groves=[
 // Irregular copses either side of actual 17.3km westbound road segment.
 [-37750,-9750,570,280],[-38330,-10410,655,410],
 [-39040,-9880,670,500],[-39740,-10950,820,550],
 [-40100,-10100,670,480],[-40950,-11180,720,430],
 [-41400,-10230,620,380],[-40650,-11600,380,340],
];
export const SYLVAN_GROVE_CELL=9;
export const sylvanGroveVicinity=(x,z)=>x>B.minX&&x<B.maxX&&z>B.minZ&&z<B.maxZ;
export const sylvanGroveTile=(r)=>r.minX<B.maxX&&r.maxX>B.minX&&r.minZ<B.maxZ&&r.maxZ>B.minZ;
export function sylvanGroveWeight(x,z){if(!sylvanGroveVicinity(x,z))return 0;let value=0;
 for(const [cx,cz,rx,rz] of groves){const d=((x-cx)/rx)**2+((z-cz)/rz)**2;value=Math.max(value,1-smooth((d-.22)/.78));}
 // Frayed copse contours, not rectangular uniform fields.
 return smooth((value*(.63+.37*noise(x,z,58,23983))-.08)/.8);
}
// Separate immutable 9m lattice. Exclusion of original 12m slots before
// profile queries preserves existing crown spacing, regardless of old LOD.
export function sylvanGroveCandidate(i,j,oldSlot){
 const x=(i+.25+hash(i,j,13)*.5)*SYLVAN_GROVE_CELL,z=(j+.25+hash(i,j,67)*.5)*SYLVAN_GROVE_CELL,w=sylvanGroveWeight(x,z);
 if(w<.11||hash(i,j,789)>w*.96)return null;const ix=Math.floor(x/12),iz=Math.floor(z/12);
 for(let dz=-1;dz<=1;dz++)for(let dx=-1;dx<=1;dx++){const a=oldSlot(ix+dx,iz+dz);if(Math.hypot(a.x-x,a.z-z)<3.1)return null;}
 const v=hash(i,j,731),scale=.82+Math.pow(hash(i,j,91),.68)*.68;
 return{x,z,weight:w,kind:v<.52?'broadleaf':v<.78?'fir':'pine',scale,angle:hash(i,j,417)*Math.PI*2};
}
