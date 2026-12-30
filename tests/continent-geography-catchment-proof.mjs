// CPU-only geography performance proof. Reference keeps the original
// exhaustive catchment and metro tests; no render/physics changes.
import assert from 'node:assert/strict';
import {CONTINENT_BOUNDS as B,CONTINENT_DESTINATIONS as sites,DESERT_SITE,CONTINENT_PALETTE as palette,continentWater,continentGeography} from '../assets/drone/continent-zoning.js';
const inEllipse=(u,v,cx,cz,rx,rz,angle)=>{
 const x=u-cx,z=v-cz,c=Math.cos(angle),s=Math.sin(angle);
 return ((x*c+z*s)/rx)**2+((-x*s+z*c)/rz)**2<1;
};
const farmMask=(u,v)=>inEllipse(u,v,688,479,192,235,-.28)||inEllipse(u,v,403,584,147,119,.19);
const mountainMask=(u,v)=>inEllipse(u,v,570,134,380,85,-.13)||inEllipse(u,v,305,170,110,105,.2)||inEllipse(u,v,1051,157,120,73,.1);
const weight=r=>50000+Math.min(r.metroRadius,90000)*.35;
function reference(x,z){
 const w=continentWater(x,z),isDesert=Math.hypot(x-DESERT_SITE.x,z-DESERT_SITE.z)<DESERT_SITE.radius;
 let r=sites[0],score=Infinity;
 if(isDesert)r=sites.at(-1);
 else for(const s of sites){const d=Math.hypot(x-s.x,z-s.z)/weight(s);if(s.regionType!=='desert'&&d<score){score=d;r=s}}
 const u=x/(2000000/1300)+966,v=z/(2000000/1300)+455;
 let biome,agricultural=false;
 if(w.kind)biome=w.kind;
 else if(isDesert)biome='desert';
 else if(w.coastDistance<3600)biome='coast';
 else if(sites.some(s=>s.metroRadius&&Math.hypot(x-s.x,z-s.z)<Math.min(s.metroRadius*.13,18000)))biome='urban';
 else if(farmMask(u,v)||r.regionType==='farmland'){biome='farmland';agricultural=true}
 else if(mountainMask(u,v))biome='mountain';
 else if(r.regionType==='forest'||v<285)biome='forest';
 else biome='grassland';
 return {biome,regionId:r.id,regionName:r.name,isLand:!w.kind,isWater:!!w.kind,waterKind:w.kind,waterDistance:w.distance,coastDistance:w.coastDistance,riverDistance:w.riverDistance,riverShoreDistance:w.riverShoreDistance,lakeShoreDistance:w.lakeShoreDistance,waterWidth:w.width,agricultural,color:palette[biome]};
}
let seed=8675309;const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/2**32);
const points=Array.from({length:100000},(_,i)=>i%2?[B.minX+rnd()*B.width,B.minZ+rnd()*B.depth]:[-50000+rnd()*150000,-30000+rnd()*65000]);
for(const s of sites){
 for(let i=0;i<36;i++){const angle=i*Math.PI/18;for(const r of [Math.min(s.metroRadius*.13,18000),DESERT_SITE.radius])for(const delta of [-1e-7,0,1e-7])points.push([s.x+(r+delta)*Math.cos(angle),s.z+(r+delta)*Math.sin(angle)])}
 for(const t of sites){const ratio=weight(s)/(weight(s)+weight(t)),x=s.x+(t.x-s.x)*ratio,z=s.z+(t.z-s.z)*ratio;for(const delta of [-1e-7,0,1e-7])points.push([x+delta,z-delta]);}
}
for(const [x,z] of points)assert.deepEqual(continentGeography(x,z),reference(x,z));
function bench(f){const t=performance.now();let checksum=0;for(const [x,z] of points)checksum+=f(x,z).color;return {ms:performance.now()-t,checksum}}
const timings=[];for(let i=0;i<3;i++){const old=bench(reference),optimized=bench(continentGeography);assert.equal(old.checksum,optimized.checksum);timings.push({oldMs:old.ms,newMs:optimized.ms})}
console.log(JSON.stringify({points:points.length,timings,status:'exact parity'}));
