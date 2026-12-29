// CPU and actual-source coverage proof for the shared original proxy atlas.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import * as T from 'three';
import {createServer} from 'vite';
const server=await createServer({server:{middlewareMode:true,hmr:false},appType:'custom'});
try{
 const proxy=await server.ssrLoadModule('/assets/drone/infill-proxy.js');
 const {CITY_INFILL_MODELS}=await server.ssrLoadModule('/assets/drone/city-infill.js');
 const {createInfillProxyGeometry,createInfillProxyMaterial,INFILL_PROXY_ATLAS:a,INFILL_PROXY_ATLAS_BYTES,INFILL_PROXY_GPU_MIP_BYTES,proxyUV}=proxy;
 const rows=[],oldTotal=Object.keys(CITY_INFILL_MODELS).reduce((s,n)=>s+(n.startsWith('EastBank')?64:48),0);
 assert.equal(a.models.length,14);assert.equal(a.columns*a.rows,a.models.length*5);
 assert(fs.statSync('assets/drone/infill/proxy-atlas.webp').size<100000);
 assert.equal(INFILL_PROXY_ATLAS_BYTES,800*560*4);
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
 const texture=new T.Texture();let released=0;texture.addEventListener('dispose',()=>released++);
 const style=createInfillProxyMaterial({loadTexture:()=>texture}),before=style.material.vertexColors;assert(before&&!style.material.map);
 assert(await style.ready);assert(!style.material.vertexColors&&style.material.map===texture);
 assert.equal(texture.colorSpace,T.SRGBColorSpace);assert.equal(texture.minFilter,T.LinearMipmapLinearFilter);
 style.dispose();assert.equal(released,1);
 const rejected=createInfillProxyMaterial({loadTexture:()=>Promise.reject(Error('simulated unavailable'))});assert.equal(await rejected.ready,false);assert(rejected.material.vertexColors&&!rejected.material.map);rejected.dispose();
 const pending=new T.Texture();let disposed=0;pending.addEventListener('dispose',()=>disposed++);const cancel=createInfillProxyMaterial({loadTexture:()=>pending});cancel.dispose();assert.equal(await cancel.ready,false);assert.equal(disposed,1);
 console.log(JSON.stringify({models:rows,oldAllModelTriangles:oldTotal,newAllModelTriangles:rows.reduce((s,r)=>s+r.triangles,0),sharedAtlasBytes:fs.statSync('assets/drone/infill/proxy-atlas.webp').size,decodedBytes:INFILL_PROXY_ATLAS_BYTES,estimatedMipmappedGPUBytes:INFILL_PROXY_GPU_MIP_BYTES},null,2));
}finally{await server.close();}
