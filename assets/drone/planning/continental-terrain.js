// AIR World: deterministic render/surface stream beyond the retained physical city.
// World coordinates are meters; chunks own local coordinates so the caller may
// shift its render origin without changing any geographical/physics data.
import * as T from 'three';
import {ASTRA_PEAK} from '../astra-peak-geography.js';
import {decorateAstraTerrain} from '../astra-peak-visual.js';
import {createContinentalTrunkIndex} from '../continental-trunk-index.js';
import {createForestAtlas,createForestBark} from '../forest-foliage.js';
import {createForestPrototypes,FOREST_PLANT_DIMENSIONS} from '../forest-vegetation.js';
import {regionalTransportVegetationClear} from '../transport-vegetation-clearance.js';
import {mountainForestWeight,woodlandForestWeight,mountainForestSlopeSafe,mountainForestClear,scenicCrownGeometry,createMountainForestAssets} from '../mountain-forest-detail.js';
import {createGroundPBR} from '../ground-materials.js';
import {createRegionalWaterMaterial,regionalWaterUV} from '../regional-water-material.js';
import {mountainCorridorRelief,mountainRockStyle,inMountainDetail,mountainDetailTile,MOUNTAIN_DETAIL_CELL} from '../mountain-corridor-relief.js';
import {desertMesaHeight,desertRockTone} from '../desert-relief.js';
import {sculptCoralCoast,coralCoastDepth} from '../coral-coast-geography.js';
import {sculptSunsetPort} from '../sunset-port-geography.js';
import {createCoralShoreSpray} from '../coral-shore-spray.js';
import {sculptWoodlandRelief,woodlandGroundTone,woodlandLandscapeAt} from '../woodland-relief.js';
import {sylvanGroveWeight,sylvanGroveVicinity,sylvanGroveTile,sylvanGroveCandidate,SYLVAN_GROVE_CELL} from '../sylvan-wooded-verges.js';
import {corridorMeadowWeight,corridorGroundTone,corridorTileFloor} from '../corridor-meadow.js';
import {createCorridorGrassCover} from '../corridor-grass-cover.js';
import {createWoodlandShoreDetail} from '../woodland-shore-detail.js';
import {CONTINENT_BOUNDS,CONTINENT_LAKES,continentGeography,continentBoundsContains} from '../continent-zoning.js';
export {CONTINENT_BOUNDS};
export const CAPITAL_TERRAIN_EDGE=840;
export const CONTINENT_CHUNK_METRES=280;
export const CONTINENT_CELL_METRES=14;
const SEA=-.35, OLD_OCEAN_EDGE=2600, JOIN=1800, CELL=CONTINENT_CELL_METRES, TILE=CONTINENT_CHUNK_METRES;
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t,smooth=t=>{t=clamp(t);return t*t*(3-2*t)};
const finite=(v,d=0)=>Number.isFinite(v)?v:d;
const key=(x,z)=>x+':'+z;
export const inCapitalTerrain=(x,z)=>Math.max(Math.abs(x),Math.abs(z))<=CAPITAL_TERRAIN_EDGE;
function hash(i,j,s=13579){let n=(Math.imul(i,1836311903)^Math.imul(j,2971215073)^s)|0;n=Math.imul(n^(n>>>16),0x45d9f3b);n=Math.imul(n^(n>>>16),0x45d9f3b);return ((n^(n>>>16))>>>0)/4294967296;}
function noise(x,z,scale,seed){const u=x/scale,v=z/scale,i=Math.floor(u),j=Math.floor(v),a=smooth(u-i),b=smooth(v-j);return mix(mix(hash(i,j,seed),hash(i+1,j,seed),a),mix(hash(i,j+1,seed),hash(i+1,j+1,seed),a),b);}
// Relief is intentionally authored as a continuous, gently rolling profile in
// the basin and a higher ridged profile in the forested north. Biome labels do
// not introduce height steps at their boundaries.
function relief(x,z){
 const latitude=smooth((-z+100000)/420000),b=noise(x,z,97000,31),r=1-Math.abs(noise(x,z,31000,98)*2-1);
 const hill=noise(x,z,5100,321),fine=noise(x,z,740,804),grain=noise(x,z,124,288);
 return 14+26*b+(18+27*latitude)*hill+(4+12*latitude)*fine+(1.3+3.5*latitude)*grain+latitude*(300+440*r+100*hill)*(.35+.65*b);
}
function macroSample(x,z,geography){
 const g=geography(x,z),coast=finite(g.coastDistance,1e6),river=finite(g.riverShoreDistance,1e6),distance=finite(g.waterDistance,g.waterKind?-10:Math.min(coast,river));
 const lake=finite(g.lakeShoreDistance,1e6),lakeNear=lake<=river&&lake<=coast&&g.waterKind!=='ocean',riverNear=river<coast&&river<lake&&g.waterKind!=='ocean',ocean=!riverNear&&!lakeNear;
 const elevation=relief(x,z)+(g.biome==='desert'?desertMesaHeight(x,z):0),nearestLake=lakeNear?CONTINENT_LAKES.reduce((a,b)=>Math.hypot((x-a.x)/a.rx,(z-a.z)/a.rz)<Math.hypot((x-b.x)/b.rx,(z-b.z)/b.rz)?a:b):null,level=ocean?SEA:Math.max(SEA,(nearestLake?relief(nearestLake.x,nearestLake.z):elevation)*.66-4),shoreWidth=ocean?3600:1400;
 const bed=ocean?1.6+64*smooth(-distance/13000):.5+9*smooth(-distance/900);
 let height=distance<0?level-bed:mix(level+.045,elevation,smooth(distance/shoreWidth)),surfaceLevel=level;
 // Reauthored ocean bay only. Keep existing road/rail relief exact outside
 // the surveyed narrow bank. Downstream macro river mouths (not the built
 // Sylvan rail crossing in the north) taper naturally to the new sea level.
 if(g.capitalBayBank&&!g.capitalBay){
  const old=macroSample(x,z,continentGeography);
  if(old.kind==='sea'||old.kind==='lake')return old;
  const isEstuary=g.bayShore<8000&&g.riverShoreDistance<1400&&g.riverShoreDistance<g.lakeShoreDistance,
   fall=isEstuary?(SEA-old.level)*(1-smooth(g.bayShore/8000)):0;
  if(old.kind==='river'){
   if(!isEstuary)return old;
   return {...old,level:old.level+fall,height:old.height+fall,estuary:true};
  }
  const bankWidth=180+820*smooth((Math.max(Math.abs(x),Math.abs(z))-6000)/40000),edge=smooth(g.bayShore/bankWidth),
   bankShift=fall*smooth(1-Math.max(0,g.riverShoreDistance)/1400);
  surfaceLevel=Math.min(level,old.level+bankShift);
  height=Math.max(surfaceLevel+.045,mix(SEA+.045,old.height+bankShift,edge));
 }
 const biome=g.biome||'grassland';
 return {height,level:surfaceLevel,distance,kind:g.waterKind==='ocean'?'sea':g.waterKind||null,biome,color:g.color,regionName:g.regionName,regionId:g.regionId,agricultural:g.agricultural};
}
function triangleBlend(a,b,c,d,u,v){return u+v<=1?a+(b-a)*u+(c-a)*v:d+(c-d)*(1-u)+(b-d)*(1-v);}
function capCoord(x,z){return [clamp(x,-CAPITAL_TERRAIN_EDGE,CAPITAL_TERRAIN_EDGE),clamp(z,-CAPITAL_TERRAIN_EDGE,CAPITAL_TERRAIN_EDGE)];}
function bracket(values,q){let lo=0,hi=values.length-1;while(hi-lo>1){const mid=(lo+hi)>>1;if(values[mid]<=q)lo=mid;else hi=mid;}return [lo,hi];}
function capitalGridSampler(ground,grid){
 const a=ground?.geometry?.attributes?.position,[nx,nz]=grid||[];if(!a||!nx||!nz||a.count<nx*nz)return null;
 const xs=Array.from({length:nx},(_,i)=>a.getX(i)),zs=Array.from({length:nz},(_,i)=>a.getZ(i*nx));
 if(xs.some((v,i)=>i&&v<=xs[i-1])||zs.some((v,i)=>i&&v<=zs[i-1]))return null;
 return {xs,zs,height(x,z){const [i,j]=bracket(xs,x),[k,l]=bracket(zs,z),u=(x-xs[i])/(xs[j]-xs[i]),v=(z-zs[k])/(zs[l]-zs[k]);return triangleBlend(a.getY(k*nx+i),a.getY(k*nx+j),a.getY(l*nx+i),a.getY(l*nx+j),u,v);}};
}
function gridCell(extras,q,step=CELL){let lo=Math.floor(q/step)*step,hi=lo+step;
 if(extras?.length&&q>=extras[0]&&q<=extras.at(-1)){const [i,j]=bracket(extras,q);lo=Math.max(lo,extras[i]);hi=Math.min(hi,extras[j]);}
 if(!(hi>lo))hi=lo+step;return [lo,hi];
}

/** Preserve the exact original city query semantics and data objects. Outside
 * the city, heightAt follows the same fixed 14m triangulation as near render
 * tiles, not an unrelated invisible physics plane. Distant LOD has skirts. */
export function createContinentalProfile(base,{geography=continentGeography,capitalGround=null,capitalGrid=null,coastalSculpt=true,mountainDetail=true,woodlandDetail=true,scalarSamples=true,sunsetPortDetail=false}={}){
 if(!base?.heightAt||!base?.waterAt)throw new TypeError('existing capital terrain profile is required');
 const cache=new Map(),detailCache=new Map(),capitalSampler=capitalGridSampler(capitalGround,capitalGrid);
 // Existing geography contains a discontinuous analytical sea bank beyond
 // the old gameplay boundary. The existing renderer already triangulates it.
 // Use that exact outer grid beyond the old playable area, preserving every authored city
 // road/building/forest coordinate while matching the actual visual shoreline.
 const atRetainedEdge=(x,z)=>capitalSampler&&Math.max(Math.abs(x),Math.abs(z))>=620;
 function capitalHeight(x,z){const extent=Math.max(Math.abs(x),Math.abs(z));if(!atRetainedEdge(x,z))return base.heightAt(x,z);const h=capitalSampler.height(x,z);return extent>=700?h:mix(base.heightAt(x,z),h,smooth((extent-620)/80));}
 function capitalWater(x,z,radius=0){if(!atRetainedEdge(x,z))return base.waterAt(x,z,radius);
  const h=capitalHeight(x,z),w=base.waterAt(x,z,radius);if(h<SEA+Math.max(0,radius)*.02)return {kind:'sea',level:SEA};return w?.kind!=='sea'?w:null;}
 function raw(x,z){
  const m=macroSample(x,z,geography),[ex,ez]=capCoord(x,z),d=Math.max(Math.abs(x),Math.abs(z))-CAPITAL_TERRAIN_EDGE;
  if(d>=JOIN){const coast=coastalSculpt?sculptCoralCoast(m,x,z):m;const land=woodlandDetail?sculptWoodlandRelief(coast,x,z):coast;return sunsetPortDetail?sculptSunsetPort(land,x,z):land;}
  const h=capitalHeight(ex,ez),w=capitalWater(ex,ez),wLevel=w?.level??SEA;
  const localSea=finite(base.seaSigned?.(ex,ez),w?-Math.max(.1,wLevel-h):Math.max(.1,h-wLevel));
  const localDistance=w?Math.min(-.001,localSea):Math.max(.001,localSea);
  // Cap only wet-distance for blending. Distances in the macro map are km;
  // an inland capital's existing coast should not suddenly dry at the seam.
  const t=smooth(d/JOIN),dist=mix(clamp(localDistance,-420,420),clamp(m.distance,-420,420),t),level=w?.kind==='sea'&&dist<0&&m.kind===null?SEA:mix(wLevel,m.level,t);
  const blended=mix(h,m.height,t);
  const height=dist<0?Math.min(blended,level-.015):Math.max(blended,level+.02);
  return {...m,height,level,distance:dist,kind:dist<0?(t<.5&&w?w.kind:m.kind||'sea'):null,
   biome:dist<0?'ocean':t<.65?'grassland':m.biome,color:dist<0?undefined:t<.65?undefined:m.color};
 }
 function vertex(x,z){
  const k=key(x,z);let v=cache.get(k);if(v)return v;
  if(inCapitalTerrain(x,z)){
   const h=capitalHeight(x,z),w=capitalWater(x,z),d=finite(base.seaSigned?.(x,z),w?-1:1);
   v={height:h,level:w?.level??SEA,distance:w?Math.min(-.001,d):Math.max(.001,d),kind:w?.kind||null,biome:w?'ocean':'grassland'};
  }else v=raw(x,z);
  if(cache.size>=16000)cache.clear();cache.set(k,v);return v;
 }
 function gridSample(x,z,step,source,mode=0){
  if(inCapitalTerrain(x,z)){const a=vertex(x,z);return mode===1?a.height:a;}
  const [x0,x1]=gridCell(capitalSampler?.xs,x,step),[z0,z1]=gridCell(capitalSampler?.zs,z,step),u=(x-x0)/(x1-x0),v=(z-z0)/(z1-z0);
  const a=source(x0,z0);if(Math.abs(u)<1e-9&&Math.abs(v)<1e-9)return mode===1?a.height:a;
  const b=source(x1,z0),c=source(x0,z1),d=source(x1,z1);
  const height=triangleBlend(a.height,b.height,c.height,d.height,u,v);
  if(mode===1)return height;
  const selected=u<.5?(v<.5?a:c):(v<.5?b:d),
   metric=triangleBlend(a.distance,b.distance,c.distance,d.distance,u,v),level=triangleBlend(a.level,b.level,c.level,d.level,u,v),wet=height<level;
  // Mesh shoreline uses the same interpolated bed-to-level comparison.
  const distance=Math.abs(metric)*(wet?-1:1);
  const kind=wet?selected.kind||[a,b,c,d].find(q=>q.kind)?.kind||'sea':null;
  // Physics/water/material reads need only these scalar fields. Keep the
  // exact full metadata path for rendering/biome and externally exposed
  // samples; avoid cloning metadata on every surveyed road/rail point.
  return mode===2?{height,level,distance,kind,regionId:selected.regionId,biome:selected.biome}:{...selected,height,level,distance,kind};
 }
 const coarseSample=(x,z)=>gridSample(x,z,CELL,vertex);
 function detailVertex(x,z){
  const k=key(x,z);if(detailCache.has(k))return detailCache.get(k);
  const b=coarseSample(x,z),uplift=mountainCorridorRelief(x,z,b);
  // Never modify water/signed shore distances. Forest grows only on the
  // lower talus where slope-aware placement permits it.
  const rel=uplift>0?{...b,height:b.height+uplift,mountainRelief:uplift,biome:uplift>34?'mountain':uplift>3?'forest':b.biome}:b;
  if(detailCache.size>18000)detailCache.clear();detailCache.set(k,rel);return rel;
 }
 function surfaceSample(x,z,mode=0){
  // Fine mountain blending needs the full terrain metadata and still uses
  // the original function unchanged. The scalar fast path never alters the
  // choice of triangle, corner reads, water-level math or physical height.
  const detail=mountainDetail&&inMountainDetail(x,z)&&!inCapitalTerrain(x,z)&&!(x>=-185&&z>=-1360);
  if(!detail&&mode&&scalarSamples)return gridSample(x,z,CELL,vertex,mode);
  const coarse=coarseSample(x,z);
  if(!detail)return mode===1?coarse.height:coarse;
  const fine=gridSample(x,z,MOUNTAIN_DETAIL_CELL,detailVertex);
  // Preserve exact old grade/wet semantics on the original access.
  if(!fine.mountainRelief&&Math.abs(fine.height-coarse.height)<.001)return mode===1?coarse.height:coarse;
  if(mode===1)return fine.height;
  return {...fine,level:coarse.level,distance:coarse.distance,kind:coarse.kind};
 }
 function heightAt(x,z){return inCapitalTerrain(x,z)?capitalHeight(x,z):surfaceSample(x,z,1);}
 function waterAt(x,z,radius=0){
  if(inCapitalTerrain(x,z))return capitalWater(x,z,radius);
  const q=surfaceSample(x,z,2);if(q.distance<radius)return{kind:q.kind||'sea',level:q.level,region:q.regionId||'continental',distance:q.distance};
  return null;
 }
 function surfaceAt(x,z,opts={}){
  if(inCapitalTerrain(x,z)){
   const s=base.surfaceAt?.(x,z,opts);if(s)return s;
   // Original physical dry terrain extends beyond its older gameplay bound.
   if(!capitalWater(x,z,opts.radius||.34)&&!opts.vehicle){return{y:capitalHeight(x,z),kind:'ground'};}
   return null;
  }
  if(!continentBoundsContains(x,z)||waterAt(x,z,opts.radius||.34))return null;
  return {y:heightAt(x,z),kind:'ground'};
 }
 function groundMaterialAt(x,z){
  if(inCapitalTerrain(x,z))return base.groundMaterialAt?base.groundMaterialAt(x,z):'grass';
  const s=surfaceSample(x,z,2);return s.distance<0?null:s.distance<18?'sand':s.biome==='desert'?'sand':s.biome==='mountain'?'gravel':'grass';
 }
 function placeFlight(s,minClearance=2.6){
  if(inCapitalTerrain(s.x,s.z)&&!atRetainedEdge(s.x,s.z)&&base.placeFlight)return base.placeFlight(s,minClearance);
  const floor=Math.max(heightAt(s.x,s.z),waterAt(s.x,s.z)?.level??-Infinity)+minClearance;
  return {...s,y:Math.max(s.y,floor),height:Math.max(s.height??s.y,floor)};
 }
 return {...base,heightAt,waterAt,surfaceAt,groundMaterialAt,placeFlight,
  roadAt:(x,z,opts)=>inCapitalTerrain(x,z)?base.roadAt?.(x,z,opts)??null:null,
  naturalHeightAt:(x,z)=>inCapitalTerrain(x,z)?base.naturalHeightAt?.(x,z)??base.heightAt(x,z):heightAt(x,z),
  playableBounds:CONTINENT_BOUNDS,capitalPlayableBounds:base.playableBounds,continental:true,
  continentSample:(x,z)=>surfaceSample(x,z),continentVertex:vertex,continentGeography:geography,
  mountainDetailTile:r=>mountainDetail&&mountainDetailTile(r),
  continentAxes(min,max,stride,axis){const extras=axis==='x'?capitalSampler?.xs:capitalSampler?.zs;return [...new Set([...axes(min,max,stride),...(extras||[]).filter(v=>v>min&&v<max)])].sort((a,b)=>a-b);},
  clearContinentCache(){cache.clear();detailCache.clear()},
  get continentalCacheSize(){return cache.size;}};
}
const palette={desert:0xd7af77,grassland:0x9eb875,forest:0x749c61,farmland:0xafb967,mountain:0x9caa8b,coast:0xe2cc9a,urban:0x98ae81,ocean:0x9caa88,river:0x728d73,lake:0x748e77};
function landColor(s,x,z){
 if(s.astraRelief>2){const t=noise(x,z,45,719),strata=.5+.5*Math.sin(s.height*.37+noise(x,z,31,681)*5),stone=new T.Color('#707b83').lerp(new T.Color('#b3b3ac'),strata*.65),lichen=new T.Color('#667d51').lerp(new T.Color('#a0a384'),t);
  return lichen.lerp(stone,smooth((s.astraRelief-3)/95)).multiplyScalar(.91+t*.15);}

 if(s.mountainRelief>2){const t=mountainRockStyle(x,z,s.height,s.mountainRelief),stone=new T.Color('#777b79').lerp(new T.Color('#aaa497'),t.stratum*.7),lichen=new T.Color('#73845b').lerp(new T.Color('#989678'),t.grain*.66);return lichen.lerp(stone,t.rock).multiplyScalar(.91+t.grain*.16);}
 if(s.coastStyle==='cliff'){const stripe=.5+.5*Math.sin(s.height*.66+noise(x,z,48,663)*2.4);return new T.Color('#969286').lerp(new T.Color('#d3c8ac'),stripe*.70).multiplyScalar(.9+noise(x,z,43,662)*.22);}
 if(s.coastStyle==='canopy')return new T.Color('#668345').lerp(new T.Color('#98a765'),noise(x,z,45,711)*.75);
 if(s.coastStyle==='sand')return new T.Color('#e6cf9d').lerp(new T.Color('#cdb386'),noise(x,z,27,412)*.25);
 const wt=s.woodlandSite?woodlandGroundTone(x,z,s):null;if(wt&&s.distance>=0){const forest=new T.Color('#5e7643').lerp(new T.Color('#91a16b'),wt.shade),litter=new T.Color('#887c5e').lerp(new T.Color('#b2a485'),wt.grain),stone=new T.Color('#8c9388').lerp(new T.Color('#b8b2a0'),wt.moss);return forest.lerp(litter,.36*wt.grain).lerp(stone,wt.rock).lerp(litter,wt.shore*.89).multiplyScalar(.87+wt.moss*.25);}
 const c=new T.Color(palette[s.biome]??s.color??palette.grassland);if(s.biome==='ocean'&&s.distance<0)c.setHex(palette.ocean);
 if(s.distance>=0&&s.distance<12)c.lerp(new T.Color(palette.coast),1-smooth(s.distance/12));
 if(s.biome==='desert'&&s.distance>12){const ripples=.5+.5*Math.sin(x*.14+z*.052+noise(x,z,150,221)*3.9);c.lerp(new T.Color(0xe8bf88),ripples*.18);const t=desertRockTone(x,z,s.height);c.lerp(new T.Color(t.layer>.5?0xad704e:0xc38b65),t.rock);c.multiplyScalar(1-t.seam*t.rock*.16);}
 if(s.biome==='forest'&&s.distance>12){const patch=noise(x,z,58,812),moss=new T.Color(0x789c52),litter=new T.Color(0xa29b6c);c.lerp(patch>.28?moss:litter,.34);}
 if(s.biome==='farmland'&&s.distance>30){const row=Math.floor((x+z*.14)/44),col=Math.floor((z-x*.14)/70),v=hash(row,col,777);c.lerp(new T.Color(v<.4?0xb8ae64:v<.7?0x83934b:0xb4a46a),.54);}
 const meadow=corridorGroundTone(x,z,s);if(meadow){const tint=new T.Color('#a1a064').lerp(new T.Color('#658448'),meadow.green).lerp(new T.Color('#aa9460'),meadow.straw*.65).lerp(new T.Color('#8d866a'),meadow.shore*.74);c.lerp(tint,meadow.weight).multiplyScalar(.90+meadow.grain*.21);}
 const grove=sylvanGroveWeight(x,z);if(grove&&s.distance>10&&['grassland','forest'].includes(s.biome)){const t=noise(x,z,42,591);c.lerp(new T.Color('#526f39').lerp(new T.Color('#7f945b'),t),grove*.87);}
 return c.multiplyScalar(.84+noise(x,z,70,555)*.20+noise(x,z,480,334)*.13);
}
// Clip a triangle against wet distance and the old ocean rectangle. This
// prevents both dry-land water polygons and coplanar sea double draws.
const interp=(a,b,t)=>({x:mix(a.x,b.x,t),z:mix(a.z,b.z,t),level:mix(a.level,b.level,t),height:mix(a.height,b.height,t),distance:mix(a.distance,b.distance,t),kind:a.kind||b.kind});
function clip(poly,value){const out=[];if(!poly.length)return out;let a=poly.at(-1),da=value(a);for(const b of poly){const db=value(b);if((da>=0)!==(db>=0))out.push(interp(a,b,da/(da-db)));if(db>=0)out.push(b);a=b;da=db;}return out;}
function outsideOldOcean(poly){
 if(!poly.length)return [];
 const mid=clip(clip(poly,p=>p.x+OLD_OCEAN_EDGE),p=>OLD_OCEAN_EDGE-p.x);
 return [clip(poly,p=>-OLD_OCEAN_EDGE-p.x),clip(poly,p=>p.x-OLD_OCEAN_EDGE),clip(mid,p=>-OLD_OCEAN_EDGE-p.z),clip(mid,p=>p.z-OLD_OCEAN_EDGE)].filter(p=>p.length>=3);
}
// Preserve the original polygon clipping sequence on every boundary case.
// Strictly interior legacy sea adds no vertices; wholly wet triangles need
// no wet-distance clipping; only a single original exterior strip can bypass
// the rectangle clips without changing polygon order or triangulation.
export function clipContinentalWaterTriangle(tri){
 const E=OLD_OCEAN_EDGE,L=SEA+.02,e=1e-7;
 const bounded=tri.every(p=>Math.abs(p.x)<1e8&&Math.abs(p.z)<1e8&&
  Math.abs(p.height)<1e6&&Math.abs(p.level)<1e6);
 if(bounded&&tri.every(p=>p.x>-E+e&&p.x<E-e&&p.z>-E+e&&p.z<E-e&&p.level<L-e))return [];
 const wet=bounded&&tri.every(p=>p.level-p.height>=0)?tri:clip(tri,p=>p.level-p.height);
 if(wet.length<3)return [];
 if(bounded&&(wet.every(p=>p.x<-E)||wet.every(p=>p.x>E)||
  (wet.every(p=>p.x>-E&&p.x<E)&&(wet.every(p=>p.z<-E)||wet.every(p=>p.z>E)))))return [wet];
 const inner=clip(clip(clip(clip(wet,p=>p.x+E),p=>E-p.x),p=>p.z+E),p=>E-p.z),raised=clip(inner,p=>p.level-L);
 return [...outsideOldOcean(wet),...(raised.length>=3?[raised]:[])];
}
function geometry(p,c,i){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));if(c)g.setAttribute('color',new T.Float32BufferAttribute(c,3));if(i)g.setIndex(i);g.computeVertexNormals();g.computeBoundingSphere();return g;}
const TIERS={low:{radius:3,detail:1,trees:1,builds:1},medium:{radius:4,detail:1,trees:1,builds:1},high:{radius:5,detail:2,trees:1,builds:2}};
const tierName=t=>TIERS[t]?t:'low';
function tileRect(i,j){return {minX:Math.max(CONTINENT_BOUNDS.minX,i*TILE),maxX:Math.min(CONTINENT_BOUNDS.maxX,(i+1)*TILE),minZ:Math.max(CONTINENT_BOUNDS.minZ,j*TILE),maxZ:Math.min(CONTINENT_BOUNDS.maxZ,(j+1)*TILE)};}
const validRect=r=>r.maxX>r.minX&&r.maxZ>r.minZ;
const capitalTile=(i,j)=>i>=-3&&i<3&&j>=-3&&j<3;
// The peak is the only location whose steep slopes made equal-LOD skirt
// overlaps visibly z-fight. Keep all ordinary/horizon skirt topology exact.
const astraSkirtTile=(profile,r,visualOnly)=>profile.astraPeak&&(visualOnly?!!r.astraFine:Math.hypot(Math.max(r.minX-ASTRA_PEAK.x,0,ASTRA_PEAK.x-r.maxX),Math.max(r.minZ-ASTRA_PEAK.z,0,ASTRA_PEAK.z-r.maxZ))<=ASTRA_PEAK.radius+TILE);
const ASTRA_NEIGHBORS=[[0,-1],[1,0],[0,1],[-1,0]];

function axes(min,max,stride){const a=[min];for(let v=(Math.floor(min/stride)+1)*stride;v<max-1e-8;v+=stride)a.push(v);if(max>min)a.push(max);return a;}
function makeChunk(profile,i,j,lod,groundMat,waterMat,{rect=null,visualOnly=false}={}){
 const r=rect??tileRect(i,j),stride=(!visualOnly&&profile.mountainDetailTile?.(r)?MOUNTAIN_DETAIL_CELL:CELL)*lod,xs=visualOnly?axes(r.minX,r.maxX,stride):profile.continentAxes?.(r.minX,r.maxX,stride,'x')??axes(r.minX,r.maxX,stride),zs=visualOnly?axes(r.minZ,r.maxZ,stride):profile.continentAxes?.(r.minZ,r.maxZ,stride,'z')??axes(r.minZ,r.maxZ,stride),n=xs.length,ox=(r.minX+r.maxX)/2,oz=(r.minZ+r.maxZ)/2;
 const astraSkirt=astraSkirtTile(profile,r,visualOnly),astraStitch=astraSkirt&&stride>CELL,pointIndices=astraStitch?new Map():null;
 const pos=[],colors=[],styles=[],ind=[],points=[],water=[],depth=[],root=new T.Group();root.name=visualOnly?`Continental aerial horizon strip ${i}`:`Continental physical tile ${i},${j} L${lod}`;
 function appendPoint(x,z){
  const k=astraStitch?key(x,z):null;if(astraStitch&&pointIndices.has(k))return pointIndices.get(k);
  const s=profile.continentSample(x,z),col=landColor(s,x,z),i=points.length;pos.push(x-ox,s.height,z-oz);colors.push(col.r,col.g,col.b);styles.push(s.coastStyle==='cliff'?1:0,s.coastStyle==='sand'?1:0,s.coastStyle==='canopy'?1:0);points.push({...s,x,z});if(astraStitch)pointIndices.set(k,i);return i;
 }
 for(const z of zs)for(const x of xs)appendPoint(x,z);
 function extraEdge(a,b,out){
  const p=points[a],q=points[b],horizontal=p.z===q.z,coords=horizontal?axes(Math.min(p.x,q.x),Math.max(p.x,q.x),CELL):axes(Math.min(p.z,q.z),Math.max(p.z,q.z),CELL);
  if(horizontal?p.x>q.x:p.z>q.z)coords.reverse();
  for(const d of coords.slice(1,-1))out.push(horizontal?appendPoint(d,p.z):appendPoint(p.x,d));
 }

 function emitWater(tri){
  for(const poly of clipContinentalWaterTriangle(tri))for(let k=1;k<poly.length-1;k++)for(const p of [poly[0],poly[k],poly[k+1]]){water.push(p.x-ox,p.level+.004,p.z-oz);depth.push(coralCoastDepth(p.x,p.z,p.height,p.level));}
 }
 for(let jz=0;jz<zs.length-1;jz++)for(let ix=0;ix<xs.length-1;ix++){
  const a=jz*n+ix,b=a+n,c=a+1,d=b+1;
  if(astraStitch&&(ix===0||jz===0||ix===xs.length-2||jz===zs.length-2)){
   // Exact fine-lattice edge vertices shared across different visual LODs.
   // Fan only the coarse edge cell. L1 physical triangles never change.
   const polygon=[a];if(ix===0)extraEdge(a,b,polygon);polygon.push(b);if(jz===zs.length-2)extraEdge(b,d,polygon);polygon.push(d);if(ix===xs.length-2)extraEdge(d,c,polygon);polygon.push(c);if(jz===0)extraEdge(c,a,polygon);
   const m=appendPoint((xs[ix]+xs[ix+1])/2,(zs[jz]+zs[jz+1])/2);
   for(let k=0;k<polygon.length;k++)ind.push(m,polygon[k],polygon[(k+1)%polygon.length]);
  }else ind.push(a,b,c,c,b,d);
  // Water retains the prior exact coarse-triangle emission, even on a
  // dry alpine tile. No new water surfaces or wet-distance changes.
  if(points[a].height<points[a].level||points[b].height<points[b].level||points[c].height<points[c].level)emitWater([points[a],points[b],points[c]]);
  if(points[c].height<points[c].level||points[b].height<points[b].level||points[d].height<points[d].level)emitWater([points[c],points[b],points[d]]);
 }
 // Downward edge skirts are render-only. They eliminate LOD T-junction
 // cracks without putting any collision obstacles on the walkable terrain.
 const rim=[];
 if(astraStitch){const bx=axes(r.minX,r.maxX,CELL),bz=axes(r.minZ,r.maxZ,CELL);
  for(const x of bx)rim.push(appendPoint(x,r.minZ));
  for(const z of bz.slice(1))rim.push(appendPoint(r.maxX,z));
  for(const x of bx.slice(0,-1).reverse())rim.push(appendPoint(x,r.maxZ));
  for(const z of bz.slice(1,-1).reverse())rim.push(appendPoint(r.minX,z));
 }else{for(let a=0;a<n;a++)rim.push(a);for(let j=1;j<zs.length;j++)rim.push(j*n+n-1);for(let a=n-2;a>=0;a--)rim.push((zs.length-1)*n+a);for(let j=zs.length-2;j>0;j--)rim.push(j*n);}
 const start=pos.length/3,skirt=visualOnly?65:lod===1?5:20,surfaceIndexCount=ind.length;
 // Keep skirts physically coincident but topologically separate. Previously
 // vertical skirt normals were averaged into shared top vertices, creating
 // intensely visible light checkerboard strips on flat terrain and at LODs.
 for(const ix of rim){pos.push(pos[ix*3],pos[ix*3+1]-(astraSkirt?.025:0),pos[ix*3+2]);colors.push(colors[ix*3],colors[ix*3+1],colors[ix*3+2]);styles.push(styles[ix*3],styles[ix*3+1],styles[ix*3+2]);}
 const skirtStart=pos.length/3;
 for(const ix of rim){pos.push(pos[ix*3],pos[ix*3+1]-skirt,pos[ix*3+2]);const shade=astraSkirt?1:.77;colors.push(colors[ix*3]*shade,colors[ix*3+1]*shade,colors[ix*3+2]*shade);styles.push(styles[ix*3],styles[ix*3+1],styles[ix*3+2]);}
 for(let k=0;k<rim.length;k++){const next=(k+1)%rim.length;ind.push(start+k,skirtStart+k,start+next,start+next,skirtStart+k,skirtStart+next);}
 const groundGeo=geometry(pos,colors,ind),uv=[];for(let n=0;n<pos.length;n+=3){uv.push((pos[n]+ox%40)/40,(pos[n+2]+oz%40)/40);}
 // At common edge sample the exact same deterministic physical slope from
 // both tiles, including differing LOD. Stable across origin rebase and tier.
 const normals=groundGeo.attributes.normal,normal=new T.Vector3();
 for(let k=0;k<rim.length;k++){const ix=rim[k],x=points[ix].x,z=points[ix].z,H=profile.heightAt,dx=H(x+CELL,z)-H(x-CELL,z),dz=H(x,z+CELL)-H(x,z-CELL);if(!Number.isFinite(dx)||!Number.isFinite(dz))continue;normal.set(-dx,2*CELL,-dz).normalize();normals.setXYZ(ix,normal.x,normal.y,normal.z);if(astraSkirt){normals.setXYZ(start+k,normal.x,normal.y,normal.z);normals.setXYZ(skirtStart+k,normal.x,normal.y,normal.z);}}
 // Mountain edges share the exact 14m lattice at every visual LOD.
 // A redundant skirt can be omitted only beside a loaded stitched neighbor;
 // keep full skirts at all other edges.
 if(astraSkirt){const edges=[];for(let k=0;k<rim.length;k++){const a=points[rim[k]],b=points[rim[(k+1)%rim.length]];edges.push(a.z===r.minZ&&b.z===r.minZ?0:a.x===r.maxX&&b.x===r.maxX?1:a.z===r.maxZ&&b.z===r.maxZ?2:3);}
  groundGeo.userData.astraSkirt={edges,suffix:groundGeo.index.array.slice(surfaceIndexCount),mask:0};groundGeo.index.setUsage(T.DynamicDrawUsage);}

 normals.needsUpdate=true;groundGeo.userData.surfaceVertexCount=start;groundGeo.userData.surfaceIndexCount=surfaceIndexCount;
 groundGeo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));groundGeo.setAttribute('airCoastStyle',new T.Float32BufferAttribute(styles,3));if(profile.astraPeak){const alpine=new Float32Array(pos.length/3*2);for(let i=0,j=0;i<pos.length;i+=3){alpine[j++]=pos[i]+ox-ASTRA_PEAK.x;alpine[j++]=pos[i+2]+oz-ASTRA_PEAK.z;}groundGeo.setAttribute('airAstraCoord',new T.BufferAttribute(alpine,2));}
 const ground=new T.Mesh(groundGeo,groundMat);ground.name=visualOnly?'Continental aerial horizon (render only)':'Continental terrain (sampled physical floor)';ground.receiveShadow=false;root.add(ground);
 let wetMesh=null;if(water.length){const wetGeometry=geometry(water,null,null),waveUV=[];for(let k=0;k<water.length;k+=3)waveUV.push(...regionalWaterUV(water[k],water[k+2],ox,oz));wetGeometry.setAttribute('airWaterUV',new T.Float32BufferAttribute(waveUV,2));wetGeometry.setAttribute('airCoastDepth',new T.Float32BufferAttribute(depth,1));wetMesh=new T.Mesh(wetGeometry,waterMat);wetMesh.name=visualOnly?'Continental aerial water horizon (render only)':'Continental water surface';root.add(wetMesh);}
 return {root,ground,water:wetMesh,ox,oz,i,j,lod,r,treeSites:[],triangles:ind.length/3+water.length/9};
}
// Use the project's original botanical alpha atlas and tapered real branch
// prototypes. A global instanced selection keeps forest density independent
// of draw count (not one tree draw or per-tile material for each species).
const TREE_CELL=12, TREE_KINDS=['pine','fir','broadleaf'], DETAIL_BUDGET={
 low:{near:8,mid:24,far:850,under:40,radius:570},medium:{near:12,mid:38,far:1250,under:65,radius:760},high:{near:18,mid:52,far:1750,under:92,radius:1000}
};
function treeSites(tile,profile){
 const {r,lod}=tile,out=[];for(let giz=Math.floor(r.minZ/TREE_CELL);giz<=Math.floor(r.maxZ/TREE_CELL);giz++)for(let gix=Math.floor(r.minX/TREE_CELL);gix<=Math.floor(r.maxX/TREE_CELL);gix++){
  // Same deterministic world lattice at every LOD: lower-density far tiles
  // are subsets and cannot relocate trunks when walking approaches them.
  if(lod>1&&(gix%lod!==0||giz%lod!==0))continue;
  const x=(gix+.5+(hash(gix,giz,271)-.5)*.60)*TREE_CELL,z=(giz+.5+(hash(gix,giz,994)-.5)*.60)*TREE_CELL;
  if(x<r.minX||x>=r.maxX||z<r.minZ||z>=r.maxZ||profile.capitalDevelopmentNear?.(x,z,3)||profile.continentalRoadNear?.(x,z,3)||profile.roadAt?.(x,z,{radius:3})||profile.astraVegetationBlocked?.(x,z,3))continue;
  const s=profile.continentSample(x,z);if(s.distance<8||s.biome==='farmland'||s.biome==='desert'||s.biome==='coast'||s.height>1000)continue;
  const coastalCanopy=s.coastStyle==='canopy',scenic=mountainForestWeight(x,z),woodland=scenic<=.05&&!s.coastStyle?woodlandForestWeight(profile,x,z,s):0,density=coastalCanopy?1.2:scenic>.05?(.25+1.10*scenic):s.biome==='forest'?.94:s.biome==='mountain'?.52:s.biome==='urban'?.075:.16,cluster=noise(x,z,240,811);if(hash(gix,giz,91)>density*(.56+.44*cluster)||(scenic>.05||s.woodlandRelief>3||s.astraRelief>3)&&!mountainForestSlopeSafe(profile,x,z))continue;
  const v=hash(gix,giz,68),kind=coastalCanopy?'broadleaf':scenic>.05?(v<.40?'pine':v<.68?'fir':'broadleaf'):s.biome==='forest'?(v<.46?'pine':v<.76?'fir':'broadleaf'):(v<.26?'pine':'broadleaf');
  const scale=(.65+Math.pow(hash(gix,giz,98),.8)*.80)*(coastalCanopy?1.25:scenic>.05?1.15:1),angle=hash(gix,giz,44)*Math.PI*2;
  out.push({id:`${gix}:${giz}`,x,z,y:s.height,kind,scale,angle,radius:.34*scale,height:FOREST_PLANT_DIMENSIONS[kind].height*scale});
  // Local second slot on actual dry surveyed valley floor. Far LOD uses
  // the same cell and never invents different trunk coordinates.
  if(scenic>.28&&hash(gix,giz,698)<scenic*.83){
   const xx=(gix+.18+hash(gix,giz,698)*.14)*TREE_CELL,zz=(giz+.70+hash(gix,giz,699)*.15)*TREE_CELL;
   if(xx>=r.minX&&xx<r.maxX&&zz>=r.minZ&&zz<r.maxZ&&Math.hypot(xx-x,zz-z)>3.0&&mountainForestClear(profile,xx,zz,3.3)){
    const q=profile.continentSample(xx,zz),a=hash(gix,giz,701),sk=a<.44?'pine':a<.71?'fir':'broadleaf',sc=.80+hash(gix,giz,702)*.55;
    out.push({id:gix+':'+giz+':mountain',x:xx,z:zz,y:q.height,kind:sk,scale:sc,angle:a*Math.PI*2,radius:.34*sc,height:FOREST_PLANT_DIMENSIONS[sk].height*sc});
   }
  }
  // Second canopy layer only on physically dry dense woodland. It uses
  // an immutable lattice and exact terrain roots; no relocation on LOD.
  if(woodland>.55&&hash(gix,giz,189)<woodland*.83){
   const xx=(gix+.14+hash(gix,giz,194)*.16)*TREE_CELL,zz=(giz+.77+hash(gix,giz,198)*.12)*TREE_CELL;
   if(xx>=r.minX&&xx<r.maxX&&zz>=r.minZ&&zz<r.maxZ&&Math.hypot(xx-x,zz-z)>3.5&&mountainForestClear(profile,xx,zz,4.5)){
    const q=profile.continentSample(xx,zz);if(woodlandForestWeight(profile,xx,zz,q)>.55){const a=hash(gix,giz,195),kind=a<.38?'pine':a<.68?'fir':'broadleaf',sc=.70+Math.pow(hash(gix,giz,197),.65)*.95;out.push({id:gix+':'+giz+':woodland',x:xx,z:zz,y:profile.heightAt(xx,zz),kind,scale:sc,angle:a*Math.PI*2,radius:.34*sc,height:FOREST_PLANT_DIMENSIONS[kind].height*sc});}
   }
  }
  // Dense coastal canopy uses a deterministic second broadleaf slot only in
  // actual local wooded crowns. The normal forest LOD and collision budget
  // still select the identical physical trunks, no full-country density rise.
  if(coastalCanopy){const xx=(gix+.19)*TREE_CELL,zz=(giz+.81)*TREE_CELL,t=profile.continentSample(xx,zz);if(Math.hypot(xx-x,zz-z)>2.4&&xx>=r.minX&&xx<r.maxX&&zz>=r.minZ&&zz<r.maxZ&&t.coastStyle==='canopy'&&t.distance>8&&!profile.continentalRoadNear?.(xx,zz,3)&&!profile.capitalDevelopmentNear?.(xx,zz,3)){const sc=.9+.6*hash(gix,giz,771);out.push({id:`${gix}:${giz}:coastal`,x:xx,z:zz,y:t.height,kind:'broadleaf',scale:sc,angle:hash(gix,giz,956)*Math.PI*2,radius:.34*sc,height:FOREST_PLANT_DIMENSIONS.broadleaf.height*sc});}}
 }
 // Physically surveyed additional trees only inside the authored woodland
 // pocket. Identical IDs/position across LOD and no replacement of old sites.
 if(sylvanGroveTile(r)){const C=SYLVAN_GROVE_CELL,oldSlot=(i,j)=>({x:(i+.5+(hash(i,j,271)-.5)*.60)*TREE_CELL,z:(j+.5+(hash(i,j,994)-.5)*.60)*TREE_CELL});
  for(let j=Math.floor(r.minZ/C);j<=Math.floor(r.maxZ/C);j++)for(let i=Math.floor(r.minX/C);i<=Math.floor(r.maxX/C);i++){
   if(lod>1&&(i%lod!==0||j%lod!==0))continue;const q=sylvanGroveCandidate(i,j,oldSlot);if(!q)continue;const {x,z,kind,scale,angle}=q;
   if(x<r.minX||x>=r.maxX||z<r.minZ||z>=r.maxZ||profile.continentalRoadNear?.(x,z,52)||profile.capitalDevelopmentNear?.(x,z,9)||profile.roadAt?.(x,z,{radius:9})||profile.waterAt(x,z,9))continue;
   const t=profile.continentSample(x,z);if(t.distance<10||!['grassland','forest'].includes(t.biome)||!mountainForestSlopeSafe(profile,x,z))continue;
   out.push({id:`${i}:${j}:sylvan-grove`,x,z,y:profile.heightAt(x,z),kind,scale,angle,radius:.34*scale,height:FOREST_PLANT_DIMENSIONS[kind].height*scale});
  }
 }return out.filter(site=>regionalTransportVegetationClear(profile,site));
}
export {treeSites as surveyContinentalTreeSites};
function createRegionalForest(root,{photoFoliage=true}={}){
 const group=new T.Group();group.name='Continental botanical forest LOD';root.add(group);
 const atlas=createForestAtlas(),barkMap=createForestBark(),prototypes=createForestPrototypes({richCanopy:photoFoliage});
 const leaf=new T.MeshStandardMaterial({map:atlas,alphaTest:.31,side:T.DoubleSide,roughness:.94,vertexColors:true,transparent:false}),wood=new T.MeshStandardMaterial({map:barkMap,vertexColors:true,roughness:1});
 // Restrained sky transmission is proportional to the existing live hemi
 // light; it adds no glowing leaves at night and no extra render pass.
 leaf.onBeforeCompile=shader=>{shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_end>',`#include <lights_fragment_end>
#if NUM_HEMI_LIGHTS > 0
 reflectedLight.indirectDiffuse += diffuseColor.rgb * hemisphereLights[0].skyColor * .24;
#endif`);};leaf.customProgramCacheKey=()=> 'air-continental-leaf-transmission';
 const kinds=[...TREE_KINDS,'fern','shrub'],batches=[];let barkState='idle',barkTextures=[],closed=false;
 // Actual photo-derived and 3D-baked CC0 foliage atlas, fetched only on an
 // active forest view. Low uses a 512×256 image, Medium/High 1024×512. The
 // same atlas layout and UVs preserve existing batching, LOD and collisions.
 const photoURLs={low:new URL('../woodland/woodland-photo-foliage-low.webp',import.meta.url).href,high:new URL('../woodland/woodland-photo-foliage-high.webp',import.meta.url).href};let photo=null,photoQuality='',photoPending='',photoGeneration=0;
 function releasePhoto(){photoGeneration++;photoPending='';if(leaf.map!==atlas){leaf.map=atlas;leaf.needsUpdate=true;}photo?.dispose();photo=null;photoQuality='';}
 function loadPhoto(tier){const q=tier==='low'?'low':'high';if(typeof document==='undefined')return;if(photoQuality===q){if(photoPending&&photoPending!==q){photoGeneration++;photoPending='';}return;}if(photoPending===q)return;photoPending=q;const n=++photoGeneration;new T.TextureLoader().loadAsync(photoURLs[q]).then(t=>{if(closed||n!==photoGeneration){t.dispose();return;}t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.ClampToEdgeWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.anisotropy=q==='low'?1:2;t.needsUpdate=true;const old=photo;photo=t;photoQuality=q;photoPending='';if(old&&leaf.map===old){leaf.map=t;leaf.needsUpdate=true;}old?.dispose();signature='';}).catch(()=>{if(n===photoGeneration)photoPending='';});}

 const barkSources=[new URL('../woodland/pine-bark-diffuse.webp',import.meta.url).href,new URL('../woodland/pine-bark-nor_gl.webp',import.meta.url).href,new URL('../woodland/pine-bark-arm.webp',import.meta.url).href];
 function loadBark(){if(barkState!=='idle'||typeof document==='undefined')return;barkState='loading';const loader=new T.TextureLoader();Promise.allSettled(barkSources.map(u=>loader.loadAsync(u))).then(r=>{if(closed||!r.every(q=>q.status==='fulfilled')){r.forEach(q=>{if(q.status==='fulfilled')q.value.dispose()});barkState='failed';return;}barkTextures=r.map(q=>q.value);barkTextures[0].colorSpace=T.SRGBColorSpace;for(const t of barkTextures){t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=2;t.needsUpdate=true;}barkState='ready';signature='';});}
 function applyBark(active,tier){const detail=active&&barkState==='ready',map=detail?barkTextures[0]:barkMap,normal=detail&&tier!=='low'?barkTextures[1]:null,arm=detail&&tier!=='low'?barkTextures[2]:null;if(wood.map===map&&wood.normalMap===normal&&wood.roughnessMap===arm)return;wood.map=map;wood.normalMap=normal;wood.roughnessMap=arm;wood.aoMap=arm;wood.vertexColors=!detail;wood.normalScale.set(.58,.58);wood.needsUpdate=true;}
 for(const kind of kinds){for(const lod of kind==='fern'||kind==='shrub'?['under']:['near','mid','far']){
  const source=prototypes.get(kind)[lod],capacity=DETAIL_BUDGET.high[lod];for(const [part,geo] of Object.entries(source)){
   const mesh=new T.InstancedMesh(geo,part==='wood'?wood:leaf,capacity);mesh.name=`Continental forest ${kind} ${lod} ${part}`;mesh.count=0;mesh.visible=false;mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);group.add(mesh);batches.push({mesh,kind,lod,part});
  }
 }}
 const crowns=TREE_KINDS.map(kind=>{const g=scenicCrownGeometry(kind),mesh=new T.InstancedMesh(g,leaf,DETAIL_BUDGET.high.near+DETAIL_BUDGET.high.mid);mesh.name='Northern approach layered '+kind+' crown';mesh.count=0;mesh.visible=false;mesh.frustumCulled=false;group.add(mesh);return {kind,mesh}});
 const mountainAssets=createMountainForestAssets(group);
 const dummy=new T.Object3D(),tint=new T.Color();let signature='',visibleIds=new Set(),stats={active:0,triangles:0,draws:0,near:0,mid:0,far:0,under:0,shadowTriangles:0,shadowDraws:0};
 function update(tiles,p,profile,tier,originX,originZ,epoch){
  const height=Math.max(0,(p.y??profile.heightAt(p.x,p.z)+3)-profile.heightAt(p.x,p.z)),aerial=height>=27,qual=DETAIL_BUDGET[tier],nextSignature=[Math.floor(p.x/5),Math.floor(p.z/5),aerial,tier,originX,originZ,epoch,mountainAssets.version].join(':');if(signature===nextSignature)return;signature=nextSignature;const localWood=woodlandForestWeight(profile,p.x,p.z)>.08,meadowView=corridorMeadowWeight(p.x,p.z)>.5;if((localWood||meadowView&&tier!=='low')&&!aerial)loadBark();applyBark(localWood||meadowView&&tier!=='low',tier);
  const photoActive=photoFoliage&&(localWood||meadowView||aerial&&!!woodlandLandscapeAt(p.x,p.z));if(photoActive)loadPhoto(tier);const wantedLeaf=photoActive&&photo?photo:atlas;if(leaf.map!==wantedLeaf){leaf.map=wantedLeaf;leaf.needsUpdate=true;}leaf.alphaTest=photoActive&&photo?.isTexture? .22:.31;
  const groveView=sylvanGroveVicinity(p.x,p.z),scenicAerial=aerial&&(groveView||!!woodlandLandscapeAt(p.x,p.z)),list=[];for(const tile of tiles.values())for(const s of tile.treeSites){const d=Math.hypot(s.x-p.x,s.z-p.z);if(d<(scenicAerial?Math.max(qual.radius,850):qual.radius))list.push({s,d});}list.sort((a,b)=>a.d-b.d||a.s.id.localeCompare(b.s.id));
  const selected={near:[],mid:[],far:[],under:[]};
  if(scenicAerial){
   // Keep the same total aerial cap, but distribute actual surveyed trunks
   // over hill depth bands instead of exhausting every slot in foreground.
   // Near safety trees remain first; a stable cell hash selects farther crowns.
   const used=new Set();for(const {s,d} of list){if(d>=105||selected.far.length>=qual.far)break;selected.far.push(s);used.add(s.id);}
   const bins=[[105,280,.33],[280,510,.36],[510,Math.max(qual.radius,850),.31]],available=qual.far-selected.far.length;
   for(const [lo,hi,weight] of bins){const pool=list.filter(q=>q.d>=lo&&q.d<hi&&!used.has(q.s.id));pool.sort((a,b)=>{const seed=q=>hash(Math.floor(q.s.x),Math.floor(q.s.z),863);return seed(a)-seed(b)||a.d-b.d;});for(const {s} of pool.slice(0,Math.floor(available*weight))){selected.far.push(s);used.add(s.id);}}
   for(const {s} of list){if(selected.far.length>=qual.far)break;if(!used.has(s.id)){selected.far.push(s);used.add(s.id);}}
  }else for(const {s,d} of list){
   if(!aerial&&d<27&&selected.near.length<qual.near)selected.near.push(s);else if(!aerial&&d<76&&selected.mid.length<qual.mid)selected.mid.push(s);else if(selected.far.length<qual.far){
    // Full forest density close, progressively thinner same canopy at the horizon.
    const [ix,iz]=s.id.split(':').map(Number);if(d<105||groveView&&s.id.endsWith(':sylvan-grove')&&tier!=='low'&&(d<390||hash(ix,iz,841)>.18)||d<250&&hash(ix,iz,841)>.54||d>=250&&hash(ix,iz,841)>.83)selected.far.push(s);
   }
  }
  if(!aerial&&(meadowView||['forest','mountain'].includes(profile.continentSample(p.x,p.z).biome)||woodlandForestWeight(profile,p.x,p.z)>.08)){
   const r=meadowView?37:25,step=woodlandForestWeight(profile,p.x,p.z)>.08?3.1:4.5;for(let iz=Math.floor((p.z-r)/step);iz<=Math.floor((p.z+r)/step);iz++)for(let ix=Math.floor((p.x-r)/step);ix<=Math.floor((p.x+r)/step);ix++){
    const x=(ix+.15+hash(ix,iz,73)*.70)*step,z=(iz+.15+hash(ix,iz,49)*.70)*step,d=Math.hypot(x-p.x,z-p.z);if(d>r||profile.capitalDevelopmentNear?.(x,z,1.2)||profile.continentalRoadNear?.(x,z,1.2)||profile.roadAt?.(x,z,{radius:1.2})||profile.waterAt(x,z,.5)||profile.astraVegetationBlocked?.(x,z,1.2))continue;const s=profile.continentSample(x,z);const meadow=meadowView&&corridorMeadowWeight(x,z)>.5&&['grassland','forest','farmland','urban'].includes(s.biome)&&!profile.capitalDevelopmentNear?.(x,z,3.0)&&!profile.continentalRoadNear?.(x,z,2.5)&&s.distance>3;if(meadowView&&!meadow||!meadow&&!['forest','mountain'].includes(s.biome)&&mountainForestWeight(x,z)<.10||hash(ix,iz,52)>.82||meadow&&hash(ix,iz,10)<.3||woodlandForestWeight(profile,x,z,s)>.08&&!mountainForestSlopeSafe(profile,x,z,.8))continue;
    const y=meadow?corridorTileFloor(tiles.get(key(Math.floor(x/TILE),Math.floor(z/TILE))),x,z):profile.heightAt(x,z);if(!Number.isFinite(y))continue;selected.under.push({id:`u:${ix}:${iz}`,x,z,y,kind:hash(ix,iz,61)>.54?'fern':'shrub',scale:meadow?.70+hash(ix,iz,284)*.45:.55+hash(ix,iz,284)*.70,angle:hash(ix,iz,99)*Math.PI*2,d});
   }selected.under.sort((a,b)=>a.d-b.d);selected.under.length=Math.min(qual.under,selected.under.length);
  }
  const used=mountainAssets.update(selected.under,p,profile,tier,originX,originZ,height);if(used.size)selected.under=selected.under.filter(s=>!used.has(s.id));
  visibleIds=new Set([...selected.near,...selected.mid,...selected.far].map(s=>s.id));
  let tris=0,draws=0,shadowTriangles=0,shadowDraws=0;for(const b of batches){if(b.lod==='far')b.mesh.geometry=prototypes.get(b.kind)[aerial?'farAerial':'far'].leaf;
   let n=0;for(const s of selected[b.lod]){if(s.kind!==b.kind)continue;dummy.position.set(s.x-originX,s.y,s.z-originZ);dummy.scale.setScalar(s.scale);dummy.rotation.y=b.lod==='far'&&!aerial?Math.atan2(p.x-s.x,p.z-s.z):s.angle;dummy.updateMatrix();b.mesh.setMatrixAt(n,dummy.matrix);
    const h=hash(Math.floor(s.x),Math.floor(s.z),27),v=.88+.14*h;tint.setRGB(v,v*(.96+.05*h),v*(.91+.12*h));b.mesh.setColorAt(n,tint);n++;
   }b.mesh.count=n;b.mesh.visible=n>0;
   // Directional shadows come from the existing live scene key. Only the
   // bounded, physically close detailed trees may cast in High. Far cards
   // and undergrowth never pay shadow draws; Low receives/casts nothing.
   b.mesh.castShadow=tier==='high'&&b.lod==='near';b.mesh.receiveShadow=tier!=='low'&&b.lod==='near';
   if(n){b.mesh.instanceMatrix.needsUpdate=true;b.mesh.instanceColor.needsUpdate=true;draws++;const count=n*(b.mesh.geometry.index?.count??b.mesh.geometry.attributes.position.count)/3;tris+=count;if(b.mesh.castShadow){shadowTriangles+=count;shadowDraws++;}}
  }
  for(const b of crowns){let n=0;for(const s of [...selected.near,...selected.mid]){if(s.kind!==b.kind||!s.id.endsWith(':sylvan-grove')&&woodlandForestWeight(profile,s.x,s.z)<.08)continue;dummy.position.set(s.x-originX,s.y,s.z-originZ);dummy.scale.setScalar(s.scale);dummy.rotation.y=s.angle;dummy.updateMatrix();b.mesh.setMatrixAt(n,dummy.matrix);b.mesh.setColorAt(n,new T.Color(.96,1,.93));n++;}
   b.mesh.count=n;b.mesh.visible=n>0;b.mesh.castShadow=tier==='high'&&mountainForestWeight(p.x,p.z)>.08;b.mesh.receiveShadow=tier!=='low';if(n){b.mesh.instanceMatrix.needsUpdate=true;b.mesh.instanceColor.needsUpdate=true;draws++;tris+=n*b.mesh.geometry.attributes.position.count/3;if(b.mesh.castShadow){shadowDraws++;shadowTriangles+=n*b.mesh.geometry.attributes.position.count/3;}}}
  const detail=mountainAssets.stats;tris+=detail.fernTriangles+detail.floorTriangles;draws+=detail.draws;
  stats={active:Object.values(selected).reduce((n,v)=>n+v.length,0)+detail.ferns,triangles:tris,draws,near:selected.near.length,mid:selected.mid.length,far:selected.far.length,under:selected.under.length+detail.ferns,shadowTriangles,shadowDraws,mountain:detail,licensedBark:barkState==='ready'&&localWood,photoFoliage:leaf.map===photo&&!!photo,photoFoliageQuality:leaf.map===photo&&!!photo?photoQuality:null,woodlandSecondSlots:list.filter(a=>a.s.id.endsWith(':woodland')).length,sylvanGroveSites:list.filter(a=>a.s.id.endsWith(':sylvan-grove')).length,sylvanGroveVisible:[...selected.near,...selected.mid,...selected.far].filter(s=>s.id.endsWith(':sylvan-grove')).length};
 }
 return {update,leafMaterial:leaf,hasVisible:id=>group.visible&&visibleIds.has(id),get stats(){return stats},hide(){group.visible=false;mountainAssets.hide();releasePhoto();visibleIds.clear();signature='';},show(){group.visible=true;},dispose(){closed=true;releasePhoto();barkTextures.forEach(t=>t.dispose());mountainAssets.dispose();for(const b of crowns){b.mesh.dispose();b.mesh.geometry.dispose();}group.removeFromParent();for(const b of batches)b.mesh.dispose();for(const lods of prototypes.values())for(const geos of Object.values(lods))for(const g of Object.values(geos))g.dispose();atlas.dispose();barkMap.dispose();leaf.dispose();wood.dispose();}};
}
function disposeTile(tile){tile.root.removeFromParent();tile.ground.geometry.dispose();tile.water?.geometry.dispose();}
/** Chunk stream for the existing scene. The current and next-nearest tile are
 * prioritized; first arrival/teleport always builds the actual current tile
 * synchronously. No whole-country mesh or asset array is constructed. */
export function createContinentalTerrain(scene,{profile,cityTerrain,base=cityTerrain,tier='low',indexedTrunkQueries=true,photoFoliage=true}={}){
 profile??=createContinentalProfile(base);if(!profile.continental)profile=createContinentalProfile(profile);
 const root=new T.Group();root.name='AIR continuous continental terrain stream';scene.add(root);const coralSpray=createCoralShoreSpray(root),woodlandShore=createWoodlandShoreDetail(root),corridorCover=createCorridorGrassCover(root);
 const groundMat=new T.MeshStandardMaterial({vertexColors:true,roughness:.96,side:T.DoubleSide}),horizonMat=new T.MeshStandardMaterial({vertexColors:true,roughness:1,side:T.DoubleSide}),waterKit=createRegionalWaterMaterial(scene),waterMat=waterKit.material;
 const coastSurface=m=>{
 m.customProgramCacheKey=()=> profile.astraPeak?'air-regional-ground-coral-astra-style-v1':'air-regional-ground-coral-style-v1';
 m.onBeforeCompile=s=>{
  s.vertexShader='attribute vec3 airCoastStyle; varying vec3 airCoastal; varying vec3 airCliffLocal;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n airCoastal=airCoastStyle; airCliffLocal=vec3(uv.x*40.,position.y,uv.y*40.);');
  s.fragmentShader='varying vec3 airCoastal; varying vec3 airCliffLocal;\n'+s.fragmentShader.replace('#include <map_fragment>',`#ifdef USE_MAP
   vec4 sampledDiffuseColor=texture2D(map,vMapUv);
   #ifdef DECODE_VIDEO_TEXTURE
    sampledDiffuseColor=sRGBTransferEOTF(sampledDiffuseColor);
   #endif
   float coastMask=clamp(airCoastal.x+airCoastal.y+airCoastal.z,0.,1.);
   sampledDiffuseColor.rgb=mix(sampledDiffuseColor.rgb,mix(sampledDiffuseColor.rgb,vec3(1.),.75),coastMask);
   diffuseColor*=sampledDiffuseColor;
  #endif
  // Fine limestone beds and crevices at true elevation; no extra texture draw.
  if(airCoastal.x>.0001){float strata=sin(airCliffLocal.y*1.7+.6*sin(.15707963*(airCliffLocal.x+airCliffLocal.z)));
  float gap=pow(max(0.,strata),12.);
  float fine=.5+.5*sin(.4712389*(airCliffLocal.x+airCliffLocal.z)+sin(airCliffLocal.y*2.2));
  diffuseColor.rgb*=mix(1.,.91+.15*fine-.22*gap,airCoastal.x);}
  `);if(profile.astraPeak)decorateAstraTerrain(s);
 };
 };coastSurface(groundMat);coastSurface(horizonMat);
 const tiles=new Map(),pending=[],horizonTiles=[],horizonPending=[];let horizonKey='',horizonActive=false;let current=tierName(tier),originX=0,originZ=0,lastKey='',closed=false,built=0,disposed=0,forest=null,groundPBR=null,lastPlayer=null;
 const scheduling={frames:0,prepares:0,updates:0,regularBuilds:0,essentialBuilds:0,horizonBuilds:0,lastRegular:0,lastEssential:0,lastHorizon:0,maxRegular:0,maxEssential:0,maxDiscretionary:0};let frameToken=null,frameBudget=0,firstFrame=true;
 function resources(){if(!groundPBR){
  // Share the existing original, tileable procedural soil/turf PBR kit. UVs
  // are world-metre aligned across chunks (40m UV period, 8m texture repeat).
  // The albedo is sRGB; normal and packed AO(R)/roughness(G) are linear data.
  // Three's StandardMaterial inherits the scene's actual PMREM/HDRI map.
  // Low uses only albedo and vertex biome/noise colour; medium/high activate
  // normal and packed ARM without allocating extra geometries or passes.
  groundPBR=createGroundPBR({tier:current,geometryTileMetres:40,photo:true});groundPBR.bind(groundMat);
  groundMat.name='AIR continental turf: procedural albedo + tiered normal/roughness/AO';
  groundMat.userData.pbr={source:'Original deterministic soil/turf',tileMetres:8,aoChannel:'R',roughnessChannel:'G',normal:'tangent-space',environment:'inherited scene PMREM/HDRI when enabled'};
 }}
 function position(tile){tile.root.position.set(tile.ox-originX,0,tile.oz-originZ);}
 function syncAstraSkirt(i,j){
  const t=tiles.get(key(i,j)),g=t?.ground?.geometry,data=g?.userData?.astraSkirt;if(!data)return;
  let mask=0;for(let side=0;side<4;side++){const [dx,dz]=ASTRA_NEIGHBORS[side],other=tiles.get(key(i+dx,j+dz));if(other?.ground.geometry.userData.astraSkirt)mask|=1<<side;}
  if(mask===data.mask)return;data.mask=mask;
  const start=g.userData.surfaceIndexCount,a=g.index.array;let end=start;
  for(let k=0;k<data.edges.length;k++){if(mask&(1<<data.edges[k]))continue;a.set(data.suffix.subarray(k*6,k*6+6),end);end+=6;}
  g.setDrawRange(0,end);g.index.needsUpdate=true;t.triangles=end/3+(t.water?.geometry?.attributes.position.count??0)/3;
 }
 function syncAstraNeighborhood(i,j){if(!profile.astraPeak)return;syncAstraSkirt(i,j);for(const [dx,dz] of ASTRA_NEIGHBORS)syncAstraSkirt(i+dx,j+dz);}
 function request(i,j,lod,trees){const k=key(i,j),old=tiles.get(k);if(old&&old.lod===lod&&old.treeBudget===trees)return old;if(old){disposeTile(old);tiles.delete(k);disposed++;}const r=tileRect(i,j);if(!validRect(r)||capitalTile(i,j))return null;
  resources();const tile=makeChunk(profile,i,j,lod,groundMat,waterMat);tile.treeBudget=trees;tile.treeSites=trees?treeSites(tile,profile):[];tile.trunkIndex=indexedTrunkQueries?createContinentalTrunkIndex(tile.treeSites):null;tile.ground.receiveShadow=current!=='low'&&tile.lod===1;position(tile);root.add(tile.root);tiles.set(k,tile);built++;syncAstraNeighborhood(i,j);return tile;
 }
 function rebuildPlan(x,z){const i0=Math.floor(x/TILE),j0=Math.floor(z/TILE),b=TIERS[current],wanted=new Map();pending.length=0;
  for(let j=j0-b.radius;j<=j0+b.radius;j++)for(let i=i0-b.radius;i<=i0+b.radius;i++){
   if(capitalTile(i,j)||!validRect(tileRect(i,j)))continue;
   const d=Math.max(Math.abs(i-i0),Math.abs(j-j0)),lod=d<=b.detail?1:d<=b.detail+1?2:4,treeBudget=b.trees;
   const k=key(i,j),t={i,j,lod,treeBudget,d,distance:Math.hypot(i-i0,j-j0)};wanted.set(k,t);
  }
  for(const [k,o] of tiles)if(!wanted.has(k)){disposeTile(o);tiles.delete(k);disposed++;syncAstraNeighborhood(o.i,o.j);}
  for(const [k,t] of wanted){const old=tiles.get(k);if(!old||old.lod!==t.lod||old.treeBudget!==t.treeBudget)pending.push(t);}
  pending.sort((a,b)=>a.d-b.d||a.distance-b.distance||a.i-b.i||a.j-b.j);
  // Safety requests are processed by both stages below. Do not spend a
  // second discretionary budget when the player crosses a tile boundary.
 }
 // Aerial-only coarse annulus. Its interior is the exact rectangle covered
 // by the normal physical chunk plan. At the national boundary the visual
 // sea can extend past the logical playable rectangle; it never registers a
 // physical tile, collision or landing target. Four strips = at most eight
 // draw calls incl water, with a shared simple distant material, 280m far
 // sampling, and skirts. The long north/south strips stay CPU-bounded.
 function clearHorizon(){for(const t of horizonTiles)disposeTile(t);horizonTiles.length=0;horizonPending.length=0;horizonKey='';}
 function planHorizon(p,alt,k){
  const active=horizonActive?alt>65:alt>90;if(!active){if(horizonActive)clearHorizon();horizonActive=false;return;}
  horizonActive=true;if(horizonKey===k)return;clearHorizon();horizonKey=k;
  const i=Math.floor(p.x/TILE),j=Math.floor(p.z/TILE),rad=TIERS[current].radius,centerX=(i+.5)*TILE,centerZ=(j+.5)*TILE,R=4200;
  const inner={minX:Math.max(CONTINENT_BOUNDS.minX,(i-rad)*TILE),maxX:Math.min(CONTINENT_BOUNDS.maxX,(i+rad+1)*TILE),minZ:Math.max(CONTINENT_BOUNDS.minZ,(j-rad)*TILE),maxZ:Math.min(CONTINENT_BOUNDS.maxZ,(j+rad+1)*TILE)};
  const outer={minX:centerX-R,maxX:centerX+R,minZ:centerZ-R,maxZ:centerZ+R};
  const strips=[{id:'north',minX:outer.minX,maxX:outer.maxX,minZ:outer.minZ,maxZ:inner.minZ},{id:'south',minX:outer.minX,maxX:outer.maxX,minZ:inner.maxZ,maxZ:outer.maxZ},
   {id:'west',minX:outer.minX,maxX:inner.minX,minZ:inner.minZ,maxZ:inner.maxZ},{id:'east',minX:inner.maxX,maxX:outer.maxX,minZ:inner.minZ,maxZ:inner.maxZ}];
  for(const strip of strips)if(validRect(strip)){
   const M=ASTRA_PEAK,near=profile.astraPeak&&Math.hypot(p.x-M.x,p.z-M.z)<M.radius;
   if(!near){horizonPending.push(strip);continue;}
   // Replace only the mountain-intersecting part of this existing annulus
   // with a finer nonoverlapping subrectangle. Boundaries align to the
   // existing 280m lattice, so low detail outside the peak stays exact.
   const r={minX:Math.max(strip.minX,Math.floor((M.x-M.radius-TILE)/TILE)*TILE),maxX:Math.min(strip.maxX,Math.ceil((M.x+M.radius+TILE)/TILE)*TILE),minZ:Math.max(strip.minZ,Math.floor((M.z-M.radius-TILE)/TILE)*TILE),maxZ:Math.min(strip.maxZ,Math.ceil((M.z+M.radius+TILE)/TILE)*TILE)};
   if(!validRect(r)){horizonPending.push(strip);continue;}
   const parts=[{minX:strip.minX,maxX:strip.maxX,minZ:strip.minZ,maxZ:r.minZ},{minX:strip.minX,maxX:strip.maxX,minZ:r.maxZ,maxZ:strip.maxZ},{minX:strip.minX,maxX:r.minX,minZ:r.minZ,maxZ:r.maxZ},{minX:r.maxX,maxX:strip.maxX,minZ:r.minZ,maxZ:r.maxZ}];
   horizonPending.push({...r,id:strip.id+'-astra',astraFine:true,lod:current==='low'?4:2});
   parts.forEach((q,i)=>{if(validRect(q))horizonPending.push({...q,id:strip.id+'-outer-'+i});});
  }
 }
 function requestHorizon(){const r=horizonPending.shift();if(!r)return;const tile=makeChunk(profile,r.id,0,r.lod||20,r.astraFine?groundMat:horizonMat,waterMat,{rect:r,visualOnly:true});position(tile);root.add(tile.root);horizonTiles.push(tile);scheduling.horizonBuilds++;scheduling.lastHorizon++;}
 function beginFrame(token){
  // The accepted RAF timestamp is supplied to both prepare and update. A
  // caller without a token gets a single-call logical frame for compatibility.
  if(token===undefined||token===null||firstFrame||token!==frameToken){firstFrame=false;frameToken=token;frameBudget=TIERS[current].builds;scheduling.frames++;scheduling.lastRegular=0;scheduling.lastEssential=0;scheduling.lastHorizon=0;}
 }
 function safetyTiles(p){
  // Fixed-step camera/collision queries extend up to 24m beyond the player.
  // Any neighboring tile intersecting that guard radius must have the full
  // L1 tree lattice before crossing. Only a new arrival/corner can require
  // more than one synchronous tile; ordinary roaming is already prewarmed.
  const R=24,ix=Math.floor(p.x/TILE),iz=Math.floor(p.z/TILE),essential=[];
  for(let j=Math.floor((p.z-R)/TILE);j<=Math.floor((p.z+R)/TILE);j++)for(let i=Math.floor((p.x-R)/TILE);i<=Math.floor((p.x+R)/TILE);i++){
   const r=tileRect(i,j);if(capitalTile(i,j)||!validRect(r))continue;
   if(Math.hypot(Math.max(r.minX-p.x,0,p.x-r.maxX),Math.max(r.minZ-p.z,0,p.z-r.maxZ))>R)continue;
   const t=tiles.get(key(i,j));if(t?.lod===1&&t.treeBudget===TIERS[current].trees)continue;
   essential.push({i,j,lod:1,treeBudget:TIERS[current].trees,d:Math.hypot(i-ix,j-iz)});
  }essential.sort((a,b)=>a.d-b.d||a.i-b.i||a.j-b.j);let count=0;
  for(const t of essential){const k=key(t.i,t.j),index=pending.findIndex(q=>key(q.i,q.j)===k);if(index>=0)pending.splice(index,1);
   if(request(t.i,t.j,t.lod,t.treeBudget)){count++;scheduling.essentialBuilds++;scheduling.lastEssential++;}
  }
  if(count){frameBudget=0;scheduling.maxEssential=Math.max(scheduling.maxEssential,scheduling.lastEssential);}return count;
 }
 function step(p,options={},pre=false){if(closed||!Number.isFinite(p?.x)||!Number.isFinite(p?.z))return;
  if(options.tier)setTier(options.tier);if(!pre)waterKit.update(Number.isFinite(options.frameToken)?options.frameToken*.001:0,current);beginFrame(options.frameToken);if(pre)scheduling.prepares++;else scheduling.updates++;
  // Original city central startup remains entirely on its existing meshes.
  const alt=Number.isFinite(p.y)?Math.max(0,p.y-profile.heightAt(p.x,p.z)):0,warm=Math.max(Math.abs(p.x),Math.abs(p.z))>CAPITAL_TERRAIN_EDGE-420||alt>(horizonActive?65:90);
  if(!warm){coralSpray.hide();woodlandShore.hide();corridorCover.hide();if(lastKey!=='capital-only'){lastKey='capital-only';for(const tile of tiles.values()){disposeTile(tile);disposed++;}tiles.clear();pending.length=0;forest?.hide();}if(horizonActive){clearHorizon();horizonActive=false;}return;}
  const k=key(Math.floor(p.x/TILE),Math.floor(p.z/TILE))+':'+current;if(k!==lastKey){lastKey=k;rebuildPlan(p.x,p.z);}
  planHorizon(p,alt,k);
  const essential=safetyTiles(p);
  // Pre-physics is deliberately not a second background-loading tick. All
  // discretionary work occurs post-physics, once per accepted rendered frame.
  while(!pre&&frameBudget>0&&(pending.length||horizonPending.length)){
   if(horizonPending.length&&(!pending.length||scheduling.frames%2===0))requestHorizon();
   else{const t=pending.shift();if(request(t.i,t.j,t.lod,t.treeBudget)){scheduling.regularBuilds++;scheduling.lastRegular++;scheduling.maxRegular=Math.max(scheduling.maxRegular,scheduling.lastRegular);}}
   scheduling.maxDiscretionary=Math.max(scheduling.maxDiscretionary,scheduling.lastRegular+scheduling.lastHorizon);frameBudget--;
  }
  lastPlayer=p;if(!forest&&[...tiles.values()].some(t=>t.treeSites.length))forest=createRegionalForest(root,{photoFoliage});
  // Before physics only refresh rendered trunk selection if safety tiles
  // changed. On a normal frame the previous rendered selection is already
  // valid; post-physics refreshes once and the LOD signature suppresses repeats.
  if(forest&&(!pre||essential)){forest.show();forest.update(tiles,p,profile,current,originX,originZ,built+disposed);}
  if(!pre){coralSpray.update(tiles,p,current,Number.isFinite(options.frameToken)?options.frameToken*.001:0,built+disposed);corridorCover.update(tiles,p,profile,current,built+disposed);woodlandShore.update(p,profile,current,(x,z)=>tiles.get(key(Math.floor(x/TILE),Math.floor(z/TILE)))?.lod===1);}
 }
 function prepare(p,options={}){return step(p,options,true);}
 function update(p,z,tier){if(typeof p==='number')return step({x:p,z},{tier},false);return step(p,typeof z==='object'&&z!==null?z:{tier},false);}
 function setTier(t){t=tierName(t);if(t!==current){current=t;if(current==='low'){coralSpray.hide();corridorCover.hide();}groundPBR?.setTier(t);for(const tile of tiles.values())tile.ground.receiveShadow=current!=='low'&&tile.lod===1;lastKey='';if(forest&&lastPlayer)forest.update(tiles,lastPlayer,profile,current,originX,originZ,built+disposed);}}
 function setOrigin(x=0,z=0){if(typeof x==='object'){z=x.z||0;x=x.x||0;}originX=finite(x);originZ=finite(z);coralSpray.setOrigin(originX,originZ);woodlandShore.setOrigin(originX,originZ);corridorCover.setOrigin(originX,originZ);for(const tile of tiles.values())position(tile);for(const tile of horizonTiles)position(tile);if(forest&&lastPlayer)forest.update(tiles,lastPlayer,profile,current,originX,originZ,built+disposed);}
 function trunkBoxes(x,z,r=12,planned=false){const boxes=[];for(let i=Math.floor((x-r)/TILE);i<=Math.floor((x+r)/TILE);i++)for(let j=Math.floor((z-r)/TILE);j<=Math.floor((z+r)/TILE);j++){
  const tile=tiles.get(key(i,j));if(!tile)continue;
  const candidates=tile.trunkIndex?.candidates(x,z,r)||tile.treeSites;
  for(const s of candidates){
   if(Math.hypot(x-s.x,z-s.z)>r+s.radius||!planned&&!forest?.hasVisible(s.id))continue;
   boxes.push({minX:s.x-s.radius,maxX:s.x+s.radius,minZ:s.z-s.radius,maxZ:s.z+s.radius,minY:s.y,maxY:s.y+s.height,id:`continent-tree:${i}:${j}:${s.x}:${s.z}`});
  }
 }return boxes;}
 // Physics must never collide with a tree omitted by LOD. Placement surveys
 // intentionally use every deterministic tree so future visible forest cannot
 // intersect a farmhouse or lane just because it was outside the last view.
 function nearObstacles(x,z,r=12){return trunkBoxes(x,z,r,false);}
 function nearPlannedObstacles(x,z,r=12){return trunkBoxes(x,z,r,true);}

 return {root,profile,heightAt:profile.heightAt,waterAt:profile.waterAt,renderedHeightAt:(x,z)=>corridorTileFloor(tiles.get(key(Math.floor(x/TILE),Math.floor(z/TILE))),x,z),update,prepare,setTier,setOrigin,nearObstacles,nearPlannedObstacles,get foliageMaterial(){return closed?null:forest?.leafMaterial??null;},hasTileAt:(x,z)=>tiles.has(key(Math.floor(x/TILE),Math.floor(z/TILE))),
  // Only physically streamed near L1 tiles are eligible for swimmer queries.
  // Distant terrain/horizon cannot be treated as collision or a swim surface.
  physicalTileAt(x,z){const t=tiles.get(key(Math.floor(x/TILE),Math.floor(z/TILE)));return t?.lod===1?{hasWater:!!t.water}:null;},
  get regionalWaterMaterial(){return closed?null:waterMat},get coralSprayCount(){return coralSpray.count},
  get stats(){const values=[...tiles.values()];return {tier:current,loaded:tiles.size,pending:pending.length,built,disposed,triangles:values.reduce((a,t)=>a+t.triangles,0)+(tiles.size?forest?.stats.triangles||0:0)+woodlandShore.stats.triangles+corridorCover.stats.triangles+horizonTiles.reduce((a,t)=>a+t.triangles,0),horizon:{active:horizonActive,loaded:horizonTiles.length,pending:horizonPending.length,draws:horizonTiles.reduce((n,t)=>n+1+(t.water?1:0),0),triangles:horizonTiles.reduce((n,t)=>n+t.triangles,0),radius:4200,renderOnly:true},trees:values.reduce((a,t)=>a+t.treeSites.length,0),visibleForest:tiles.size?forest?.stats:null,woodlandShore:woodlandShore.stats,corridorCover:corridorCover.stats,scheduling:{...scheduling},terrainPBR:groundPBR&&!closed?{...groundPBR.stats,albedoSRGB:groundMat.map?.colorSpace===T.SRGBColorSpace,normalLinear:!!groundMat.normalMap&&groundMat.normalMap.colorSpace===T.NoColorSpace,roughnessLinear:!!groundMat.roughnessMap&&groundMat.roughnessMap.colorSpace===T.NoColorSpace,aoLinear:!!groundMat.aoMap&&groundMat.aoMap.colorSpace===T.NoColorSpace,packedAOAndRoughness:!!groundMat.aoMap&&groundMat.aoMap===groundMat.roughnessMap,sceneEnvironment:!!scene.environment}:null,tileMetres:TILE,lodCell:CELL,keys:[...tiles.keys()]};},
  dispose(){if(closed)return;closed=true;for(const tile of tiles.values())disposeTile(tile);tiles.clear();pending.length=0;clearHorizon();horizonActive=false;profile.clearContinentCache();coralSpray.dispose();woodlandShore.dispose();corridorCover.dispose();root.removeFromParent();groundMat.dispose();horizonMat.dispose();waterKit.dispose();forest?.dispose();groundPBR?.dispose();}};
}
