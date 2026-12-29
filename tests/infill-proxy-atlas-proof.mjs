// CPU and actual-source coverage proof for the shared original proxy atlas.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {createHash} from 'node:crypto';
import * as T from 'three';
import {createServer} from 'vite';
const server=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'});
try{
 const proxy=await server.ssrLoadModule('/assets/drone/infill-proxy.js');
 const {CITY_INFILL_MODELS}=await server.ssrLoadModule('/assets/drone/city-infill.js');
 const {createInfillProxyGeometry,createInfillProxyMaterial,INFILL_PROXY_ATLAS:a,INFILL_PROXY_ATLAS_BYTES,INFILL_PROXY_GPU_MIP_BYTES,INFILL_PROXY_FALLBACK_BYTES,INFILL_PROXY_FALLBACK_GPU_MIP_BYTES,proxyUV}=proxy;
 const rows=[],oldTotal=Object.keys(CITY_INFILL_MODELS).reduce((s,n)=>s+(n.startsWith('EastBank')?64:48),0);
 assert.equal(a.models.length,14);assert.equal(a.columns*a.rows,a.models.length*5);
 // Re-baked 120px faces carry the actual UV material texture; explicit bound 160kB.
 assert(fs.statSync('assets/drone/infill/proxy-atlas.webp').size<160000);
 assert.equal(INFILL_PROXY_ATLAS_BYTES,1200*840*4);
 const signatures=new Set();
 for(const n of a.models){
  const m=CITY_INFILL_MODELS[n],g=createInfillProxyGeometry(n,m),p=g.attributes.position,nn=g.attributes.normal,uv=g.attributes.uv;
  assert(p.count%3===0&&p.count/3<=70);assert(p.count===uv.count&&nn.count===p.count);
  for(let i=0;i<p.count;i++){
   const point=[p.getX(i),p.getY(i),p.getZ(i)],normal=[nn.getX(i),nn.getY(i),nn.getZ(i)];
   assert(Math.abs(Math.hypot(...normal)-1)<1e-5);assert(point.every((v,k)=>v>=m.min[k]-1e-4&&v<=m.max[k]+1e-4));
   const expected=proxyUV(n,point,m,normal);assert(Math.abs(expected[0]-uv.getX(i))<1e-6&&Math.abs(expected[1]-uv.getY(i))<1e-6);
   const x=uv.getX(i)*a.columns*a.tile,y=(1-uv.getY(i))*a.rows*a.tile,slot=Math.floor(y/a.tile)*a.columns+Math.floor(x/a.tile);
   assert.equal(Math.floor(slot/5),a.models.indexOf(n));assert(x%a.tile>=a.pad&&x%a.tile<=a.tile-a.pad);assert(y%a.tile>=a.pad&&y%a.tile<=a.tile-a.pad);
  }
  const cov=a.surfaceCoverage[n];assert.equal(cov.length,5);assert(cov.every(v=>v>.35&&v<=1));
  signatures.add([...p.array].map((v,i)=>Math.round(10000*(v-m.min[i%3])/(m.max[i%3]-m.min[i%3]))).join(','));
  rows.push({model:n,oldTriangles:n.startsWith('EastBank')?64:48,triangles:p.count/3,projectionSurfaceCoverage:cov});
  g.dispose();
 }
 assert(signatures.size>=12,'distinct profile shells');
 const manifest=JSON.parse(fs.readFileSync('assets/drone/infill/proxy-atlas-fallback.json'));
 assert.equal(manifest.sourceSha256,createHash('sha256').update(fs.readFileSync('assets/drone/infill/proxy-atlas.webp')).digest('hex'));
 assert.equal(INFILL_PROXY_FALLBACK_BYTES,112000);assert(INFILL_PROXY_FALLBACK_GPU_MIP_BYTES<150000);
 const texture=new T.Texture({width:1200,height:840});let released=0;texture.addEventListener('dispose',()=>released++);
 const style=createInfillProxyMaterial({loadTexture:()=>texture}),initial=style.material.map;
 assert(!style.material.vertexColors&&initial.isDataTexture&&style.quality==='embedded');assert.equal(initial.image.width,200);assert.equal(initial.image.height,140);
 // Verify actual synchronous texture pixels are source rows bottom-up and
 // include many true window shades. UV points on front +Z face remain in
 // their own projected tile (not an unrelated neighboring building).
 const src=Buffer.from(manifest.indices,'base64'),palette=Buffer.from(manifest.palette,'base64'),pixels=initial.image.data,unique=new Set();
 for(let i=0;i<pixels.length;i+=4){const q=i/4,x=q%200,y=Math.floor(q/200),k=src[(139-y)*200+x]*3;assert.deepEqual([...pixels.subarray(i,i+4)],[palette[k],palette[k+1],palette[k+2],255]);}
 for(let n=0;n<a.models.length;n++){const slot=n*5+2,tx=slot%10*20,ty=139-Math.floor(slot/10)*20,shades=new Set();
  for(let y=2;y<18;y++)for(let x=2;x<18;x++){const k=((ty-y)*200+tx+x)*4;shades.add(pixels.subarray(k,k+3).join(','));}
  assert(shades.size>=9,'front facade source colour variation '+a.models[n]);unique.add(shades.size);
 }
 let fallbackDispose=0;initial.addEventListener('dispose',()=>fallbackDispose++);
 assert(await style.ready);assert.equal(style.quality,'full');assert(!style.material.vertexColors&&style.material.map===texture);
 assert.equal(texture.colorSpace,T.SRGBColorSpace);assert.equal(texture.minFilter,T.LinearMipmapLinearFilter);assert.equal(fallbackDispose,1);
 style.dispose();assert.equal(released,1);
 const rejected=createInfillProxyMaterial({loadTexture:()=>Promise.reject(Error('simulated unavailable'))}),failureMap=rejected.material.map;let failureDispose=0;failureMap.addEventListener('dispose',()=>failureDispose++);
 assert.equal(await rejected.ready,false);assert.equal(rejected.quality,'embedded');assert(!rejected.material.vertexColors&&rejected.material.map===failureMap);rejected.dispose();assert.equal(failureDispose,1);
 const pending=new T.Texture({width:1200,height:840});let disposed=0,earlyDispose=0;pending.addEventListener('dispose',()=>disposed++);const cancel=createInfillProxyMaterial({loadTexture:()=>pending});cancel.material.map.addEventListener('dispose',()=>earlyDispose++);cancel.dispose();assert.equal(await cancel.ready,false);assert.equal(disposed,1);assert.equal(earlyDispose,1);
 console.log(JSON.stringify({models:rows,oldAllModelTriangles:oldTotal,newAllModelTriangles:rows.reduce((s,r)=>s+r.triangles,0),sharedAtlasBytes:fs.statSync('assets/drone/infill/proxy-atlas.webp').size,decodedBytes:INFILL_PROXY_ATLAS_BYTES,estimatedMipmappedGPUBytes:INFILL_PROXY_GPU_MIP_BYTES,embeddedDecodedBytes:INFILL_PROXY_FALLBACK_BYTES,embeddedMipmappedGPUBytes:INFILL_PROXY_FALLBACK_GPU_MIP_BYTES},null,2));
}finally{await server.close();}
