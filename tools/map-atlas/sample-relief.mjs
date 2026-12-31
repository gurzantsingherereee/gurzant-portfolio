// Offline build tool. Uses the actual continental terrain profile; the retained
// Capital's physical local terrain is inserted separately in the live SVG.
import {writeFileSync} from 'node:fs';
import {createContinentalProfile,CONTINENT_BOUNDS as nationalBounds} from '../../assets/drone/planning/continental-terrain.js';
import {southeastGeographyCandidate} from '../../assets/drone/southeast-geography-candidate.js';
const regional=process.argv.includes('--regional'),bounds=regional?{minX:-120000,maxX:120000,minZ:-130000,maxZ:50000,width:240000,depth:180000}:nationalBounds;
const [W,H]=regional?[1024,768]:[1024,1054],biomes=['ocean','river','lake','coast','mountain','desert','forest','farmland','urban','grassland'];
const p=createContinentalProfile({heightAt:()=>0,waterAt:()=>null},{geography:southeastGeographyCandidate,coastalSculpt:regional,mountainDetail:false,woodlandDetail:regional});
const out=new Float32Array(W*H*4);const t=performance.now();
for(let j=0;j<H;j++)for(let i=0;i<W;i++){
 const x=bounds.minX+(i+.5)*bounds.width/W,z=bounds.minZ+(j+.5)*bounds.depth/H,n=(j*W+i)*4;
 const q=p.continentVertex(x,z);
 out[n]=q.height;out[n+1]=q.distance;out[n+2]=biomes.indexOf(q.biome);out[n+3]=q.level;
}
writeFileSync(process.argv[2]||'/tmp/air-atlas-samples.f32',Buffer.from(out.buffer));
console.log(JSON.stringify({width:W,height:H,samples:W*H,milliseconds:performance.now()-t,biomes,bounds}));
