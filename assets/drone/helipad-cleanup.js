// The original Downtown GLB contains six cosmetic rooftop H decals and
// dark landing rectangles. This removes only the exact authored triangles
// before any distant skyline repositioning or legacy-highway cuts.
// No roadway lane paint, transport meshes, structural roof, planters,
// building colliders, or real campaign assets are removed.
const ROOF_DECAL_REGIONS=Object.freeze([
 [-20.16,-15.84,13.2,17.2,27.530,27.590,27.600,27.625],
 [-20.16,-15.84,-32.8,-28.8,34.530,34.590,34.600,34.625],
 [-58.68,-55.32,33.36,36.56,10.730,10.790,10.800,10.825],
 [-44.641113,-41.358887,-58.792744,-55.697449,16.040468,16.100470,16.110468,16.135470],
 [-4.317992,-1.682008,-66.073257,-63.572445,17.631891,17.691893,17.701891,17.726893],
 [34.941063,39.058937,-65.152985,-62.003212,19.643478,19.703480,19.713478,19.738480]
]);
export {ROOF_DECAL_REGIONS};
export function removeBakedHelipads(mesh){
 const material=mesh.material?.name;
 if(material!=='anthracite'&&material!=='lane paint')return 0;
 const p=mesh.geometry?.attributes?.position;if(!p)return 0;
 const ids=mesh.geometry.index?.array||Array.from({length:p.count},(_,i)=>i),keep=[],eps=.003;
 let removed=0;
 for(let i=0;i<ids.length;i+=3){
  const tri=[ids[i],ids[i+1],ids[i+2]];
  const hit=ROOF_DECAL_REGIONS.some(([x0,x1,z0,z1,base0,base1,paint0,paint1])=>{
   const y0=material==='anthracite'?base0:paint0,y1=material==='anthracite'?base1:paint1;
   return tri.every(k=>p.getX(k)>=x0-eps&&p.getX(k)<=x1+eps&&p.getZ(k)>=z0-eps&&p.getZ(k)<=z1+eps&&p.getY(k)>=y0-eps&&p.getY(k)<=y1+eps);
  });
  if(hit)removed++;else keep.push(...tri);
 }
 if(removed){mesh.geometry.setIndex(keep);mesh.geometry.computeBoundingBox();mesh.geometry.computeBoundingSphere()}
 return removed;
}
