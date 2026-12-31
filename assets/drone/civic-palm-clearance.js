// The old eight radial palms were placed before the real Organic V3 graph.
// Keep exactly the free existing locations; do not move or randomly reseed them.
// Actual hand-built crown extends 1.85m horizontally, plus small safety margin.
export function planLegacyCivicPalms(survey){
 const candidates=[];for(let i=0;i<8;i++){const a=(i+.5)*Math.PI/4,x=Math.cos(a)*25*1.2,z=Math.sin(a)*25*1.2,r=1.93,id='legacy-civic-palm-'+i,bounds={minX:x-r,maxX:x+r,minZ:z-r,maxZ:z+r};const conflict=survey?.conflict?.(bounds)||null;candidates.push({id,i,x,z,r,bounds,conflict});}
 return {candidates,accepted:candidates.filter(p=>!p.conflict),rejected:candidates.filter(p=>p.conflict)};
}
