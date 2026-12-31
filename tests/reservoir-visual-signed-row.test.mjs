import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import {createHash} from 'node:crypto';
import {createOrganicTerrain,createOrganicTerrainProfile} from '../assets/drone/planning/organic-terrain.js';
import {ORGANIC_CITY} from '../assets/drone/planning/organic-plan.js';
import {MOUNTAIN_LAKE,LAKE_RESERVOIR_SHORE,RESERVOIR_BOUNDS as B,FOREST_CABIN_SITE,reservoirSigned,mountainRoadHit} from '../assets/drone/planning/mountain-geography.js';
import {reservoirVisualSignedRow,createReservoirDepthField} from '../assets/drone/mountain-reservoir-visual.js';
import {grassMeshHeight} from '../assets/drone/grass-detail.js';
const clamp=v=>Math.max(0,Math.min(1,v)),smooth=v=>{v=clamp(v);return v*v*(3-2*v)};
const bounds={minX:B.minX-10,maxX:B.maxX+10,minZ:B.minZ-10,maxZ:B.maxZ+10},width=224,height=176;
const spanX=bounds.maxX-bounds.minX,spanZ=bounds.maxZ-bounds.minZ;
const xAt=i=>bounds.minX+(i+.5)*spanX/width,zAt=j=>bounds.minZ+(j+.5)*spanZ/height;

// Original visual reference only: same 192-edge physical signed distance,
// same rendered triangle bed, dry mask and quantisation.
function referenceField(profile,ground,grid){
 const bytes=new Uint8Array(width*height*4);let wet=0,maxDepth=0,bank=0;
 function clearDry(x,z,pad=.1){
  const q=mountainRoadHit(x,z);
  if(q&&q.edge<1.35+pad)return false;
  if(profile.waterAt(x,z,pad))return false;
  if(x>=FOREST_CABIN_SITE.minX-2-pad&&x<=FOREST_CABIN_SITE.maxX+2+pad&&z>=FOREST_CABIN_SITE.minZ-2-pad&&z<=FOREST_CABIN_SITE.maxZ+2+pad)return false;
  return true;
 }
 for(let j=0;j<height;j++)for(let i=0;i<width;i++){
  const x=xAt(i),z=zAt(j),d=reservoirSigned(x,z),k=(j*width+i)*4;
  const bed=d<0?grassMeshHeight(ground,grid,x,z):null,depth=d<0&&Number.isFinite(bed)?Math.max(0,MOUNTAIN_LAKE.level-bed):0;
  const isWet=d<0&&depth>0;if(isWet){wet++;maxDepth=Math.max(maxDepth,depth);}
  const allowed=d>=-.1&&d<6.5&&clearDry(x,z),variation=.5+.5*Math.sin(x*.31+z*.22)*Math.cos(z*.46-x*.18),mask=allowed?(1-smooth((d-1.7-2.2*variation)/(2.0+variation)))*(.56+.44*variation):0;if(mask>0)bank++;
  bytes[k]=Math.round(clamp(depth/8)*255);bytes[k+1]=Math.round(clamp(d/16+.5)*255);bytes[k+2]=Math.round(clamp(mask)*255);bytes[k+3]=isWet?255:0;
 }
 return {bytes,stats:{wet,bank,maxDepth}};
}
const median=a=>[...a].sort((x,y)=>x-y)[Math.floor(a.length/2)];
const digest=a=>createHash('sha256').update(a).digest('hex');
test('visual row sampler exactly matches shared physical signed distance for every depth texel, shoreline and far sample',()=>{
 let samples=0,sum=0;
 const baseline=[],fast=[];
 for(let n=0;n<3;n++){
  let t=performance.now();const a=new Float64Array(width*height);
  for(let j=0,k=0;j<height;j++)for(let i=0;i<width;i++)a[k++]=reservoirSigned(xAt(i),zAt(j));
  baseline.push(performance.now()-t);t=performance.now();
  const b=new Float64Array(width*height);
  for(let j=0,k=0;j<height;j++){const f=reservoirVisualSignedRow(zAt(j));for(let i=0;i<width;i++)b[k++]=f(xAt(i));}
  fast.push(performance.now()-t);
  assert.deepEqual(b,a);samples+=a.length;sum+=b[0];
 }
 for(const [x,z] of LAKE_RESERVOIR_SHORE)for(const dz of [-1e-8,0,1e-8]){
  const f=reservoirVisualSignedRow(z+dz);for(const dx of [-1e-8,0,1e-8]){assert(Object.is(f(x+dx),reservoirSigned(x+dx,z+dz)));samples++}
 }
 for(const z of [-2000,-600,-480,-400,0]){const f=reservoirVisualSignedRow(z);for(const x of [-1200,-250,-105,0,500]){assert(Object.is(f(x),reservoirSigned(x,z)));samples++}}
 console.log(JSON.stringify({samples,sum,baselineMs:baseline,optimizedMs:fast,baselineMedian:median(baseline),optimizedMedian:median(fast)}));
});
test('actual Low/High rendered reservoir texture bytes and physical surfaces stay identical to reference visual calculation',()=>{
 for(const lite of [true,false]){
  const scene=new T.Scene(),profile=createOrganicTerrainProfile(ORGANIC_CITY),terrain=createOrganicTerrain(scene,ORGANIC_CITY,{profile,lite,reservoirVisuals:false});
  const ground=terrain.ground,grid=terrain.stats.grid,originalPos=new Float32Array(ground.geometry.attributes.position.array),originalIndex=new ground.geometry.index.array.constructor(ground.geometry.index.array);
  const before=[],after=[];let hash,stats;
  for(let n=0;n<3;n++){
   let t=performance.now();const reference=referenceField(profile,ground,grid);before.push(performance.now()-t);
   t=performance.now();const field=createReservoirDepthField(profile,ground,grid);after.push(performance.now()-t);
   assert.deepEqual(field.bytes,reference.bytes);assert.deepEqual(field.stats,reference.stats);
   assert.deepEqual(field.bounds.toArray(),[bounds.minX,bounds.minZ,spanX,spanZ]);
   assert.deepEqual(field.texture.image.data,reference.bytes);
   hash=digest(field.bytes);stats=field.stats;field.dispose();
  }
  assert.deepEqual(ground.geometry.attributes.position.array,originalPos);assert.deepEqual(ground.geometry.index.array,originalIndex);
  console.log(JSON.stringify({tier:lite?'LOW':'HIGH',bytes:width*height*4,hash,stats,baselineMs:before,optimizedMs:after,baselineMedian:median(before),optimizedMedian:median(after)}));
  terrain.dispose();
 }
});
