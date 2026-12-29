// V497 actual original far vista + bounded coast lookup / cloud asset checks.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from 'three';
import {COAST_LOOKUP,createCoastLookup,createDistantVista,vistaElevation,loadCumulusPanorama} from '../assets/drone/environment-vista.js';
import {coastX,coastZ} from '../assets/drone/planning/organic-geography-v3.js';
import {createOrganicTerrainProfile} from '../assets/drone/planning/organic-terrain.js';
import graph from '../assets/drone/planning/organic-city-graph.json' with{type:'json'};
const cloud=fs.readFileSync(new URL('../assets/drone/environment/cumulus.webp',import.meta.url));assert.equal(cloud.toString('ascii',0,4),'RIFF');assert.equal(cloud.toString('ascii',8,12),'WEBP');assert(cloud.length<80*1024,'optional cloud asset too large');
assert.equal(await loadCumulusPanorama(null),null,'headless/Low should not start image decoding');
const previousLoad=T.TextureLoader.prototype.loadAsync;let texture;
try{T.TextureLoader.prototype.loadAsync=async()=>new T.Texture();texture=await loadCumulusPanorama({capabilities:{isWebGL2:true}});
 assert(texture?.isTexture&&texture.minFilter===T.LinearFilter&&texture.generateMipmaps===false,'cloud loader must return the actual seam-safe texture');
}finally{T.TextureLoader.prototype.loadAsync=previousLoad;texture?.dispose();}
const f=createCoastLookup(),q=COAST_LOOKUP,a=f.texture.image.data;let error=0,min=Infinity,samples=0;
for(let v=q.lo+.001;v<q.lo+q.span-.001;v+=.067){
 const s=(v-q.lo)/q.span*(q.size-1),i=Math.floor(s),t=s-i,k=i*4;
 for(let c=0;c<2;c++){const a0=a[k+c*2]*256+a[k+c*2+1],a1=a[k+4+c*2]*256+a[k+4+c*2+1],e=q.valueLo+(a0+(a1-a0)*t)/65535*q.valueSpan;error=Math.max(error,Math.abs(e-(c?coastZ(v):coastX(v))));samples++;}
}
assert(f.bytes===4096&&error<.13);f.texture.dispose();
const profile=createOrganicTerrainProfile(graph);let testedWater=0;
for(let z=-820;z<=260;z+=5)for(let x=-260;x<=820;x+=5){
 const h=vistaElevation(profile,x,z);assert(h>=0&&Number.isFinite(h));
 if(x<=350&&z>=-305)assert.equal(h,0,'vista must not change physical city');
 if(profile.waterAt(x,z)){assert.equal(h,0,'mountain over water');testedWater++}
}
const stats=[];
for(const lite of [true,false]){
 const scene=new T.Scene(),vista=createDistantVista(scene,profile,{lite}),pos=vista.mesh.geometry.attributes.position,idx=vista.mesh.geometry.index;
 assert(vista.stats.maxElevation>120&&vista.stats.maxElevation<160);assert(vista.stats.triangles< (lite?6000:11500));assert(!vista.mesh.castShadow&&!vista.mesh.receiveShadow);
 for(let i=0;i<idx.count;i++){const j=idx.getX(i),x=pos.getX(j),z=pos.getZ(j);assert(x>=350||z<=-305);}
 assert(vista.mesh.geometry.attributes.normal.array.every(Number.isFinite));stats.push({tier:lite?'low':'high',...vista.stats});vista.dispose();assert.equal(scene.children.length,0);
}
console.log(JSON.stringify({cloudBytes:cloud.length,coastTableBytes:f.bytes,coastSplineSamples:samples,maxCoastErrorM:+error.toFixed(4),waterVertexProbes:testedWater,stats}));
