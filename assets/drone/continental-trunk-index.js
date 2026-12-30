// Broad-phase for the existing per-tile, immutable tree survey. This is a
// candidate index only; collision still uses exactly the original radius,
// original visible-trunk decision, and original tree order in the caller.
// No geometry, density, physical bounds or LOD policy changes.
export function createContinentalTrunkIndex(sites,cell=16){
 if(!Array.isArray(sites)||sites.length<40)return null;
 const buckets=new Map();let maxRadius=0;
 const key=(i,j)=>i+','+j;
 for(let i=0;i<sites.length;i++){
  const s=sites[i];maxRadius=Math.max(maxRadius,s.radius||0);
  const k=key(Math.floor(s.x/cell),Math.floor(s.z/cell)),row=buckets.get(k);
  if(row)row.push(i);else buckets.set(k,[i]);
 }
 function candidates(x,z,r){
  // The original query detects a trunk when centre distance <= r+radius.
  // Expand by this tile's maximum actual radius before discretization.
  const pad=r+maxRadius,loX=Math.floor((x-pad)/cell),hiX=Math.floor((x+pad)/cell),loZ=Math.floor((z-pad)/cell),hiZ=Math.floor((z+pad)/cell);
  if((hiX-loX+1)*(hiZ-loZ+1)>=buckets.size||!Number.isFinite(pad))return sites;
  const ids=[];
  for(let ix=loX;ix<=hiX;ix++)for(let iz=loZ;iz<=hiZ;iz++){const row=buckets.get(key(ix,iz));if(row)ids.push(...row);}
  // Preserve the previous ordered linear scan: collision tie precedence
  // and deterministic rural placement cannot change due to cell order.
  ids.sort((a,b)=>a-b);return ids.map(i=>sites[i]);
 }
 return {candidates,cell,buckets:buckets.size,maxRadius};
}
