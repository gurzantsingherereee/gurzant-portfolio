// Original local mountain reservoir finish. Existing actual reservoir/walk/
// road profile, water polygon and physical bed are immutable. All geometry
// below is sub-kerb decorative detail; no invented river or translation.
import * as T from 'three';
import {MOUNTAIN_LAKE,LAKE_RESERVOIR_SHORE,RESERVOIR_BOUNDS,FOREST_CABIN_SITE,reservoirSigned,mountainRoadHit} from './planning/mountain-geography.js';
import {grassMeshHeight,createGrassGeometry} from './grass-detail.js';
const clamp=v=>Math.max(0,Math.min(1,v)),smooth=v=>{v=clamp(v);return v*v*(3-2*v)};
const hash=(a,b=0,s=0)=>{let n=(Math.imul(a,1836311903)^Math.imul(b,2971215073)^s)|0;n=Math.imul(n^(n>>>16),0x45d9f3b);n=Math.imul(n^(n>>>16),0x45d9f3b);return((n^(n>>>16))>>>0)/4294967296;};
const lerp=(a,b,t)=>a+(b-a)*t;
const B={minX:RESERVOIR_BOUNDS.minX-10,maxX:RESERVOIR_BOUNDS.maxX+10,minZ:RESERVOIR_BOUNDS.minZ-10,maxZ:RESERVOIR_BOUNDS.maxZ+10};
export const RESERVOIR_FINISH_BUDGETS=Object.freeze({low:{stones:180,plants:70},medium:{stones:280,plants:140},high:{stones:420,plants:220}});
const quality=t=>RESERVOIR_FINISH_BUDGETS[t]?t:'low';
function clearDry(profile,x,z,pad=.55){
 const q=mountainRoadHit(x,z);
 if(q&&q.edge<1.35+pad)return false;
 if(profile.waterAt(x,z,pad))return false;
 if(x>=FOREST_CABIN_SITE.minX-2-pad&&x<=FOREST_CABIN_SITE.maxX+2+pad&&z>=FOREST_CABIN_SITE.minZ-2-pad&&z<=FOREST_CABIN_SITE.maxZ+2+pad)return false;
 return true;
}
// The depth texture visits 39,424 points, scanning the same immutable
// 192 shoreline edges per point. Prepare edge arithmetic once and row-
// constant crossings once per texture row. Skip a segment only when its
// bounding-box distance in an axis exceeds the already exact best distance;
// plausible candidates still use the original Math.hypot and source order.
// This is visual-only: the shared physical reservoirSigned stays untouched.
const SHORE_EDGES=LAKE_RESERVOIR_SHORE.map((b,i)=>{
 const a=LAKE_RESERVOIR_SHORE[(i+LAKE_RESERVOIR_SHORE.length-1)%LAKE_RESERVOIR_SHORE.length],dx=b[0]-a[0],dz=b[1]-a[1];
 return {ax:a[0],az:a[1],bz:b[1],dx,dz,n:dx*dx+dz*dz||1,minX:Math.min(a[0],b[0]),maxX:Math.max(a[0],b[0]),minZ:Math.min(a[1],b[1]),maxZ:Math.max(a[1],b[1])};
});
export function reservoirVisualSignedRow(z){
 const crossings=[],rows=SHORE_EDGES.map(e=>{
  const fromZ=z-e.az;
  if((e.az>z)!==(e.bz>z))crossings.push(e.dx*fromZ/e.dz+e.ax);
  return {...e,fromZ,zTerm:fromZ*e.dz,zLower:Math.max(e.minZ-z,z-e.maxZ,0)};
 });
 const boundZ=Math.max(RESERVOIR_BOUNDS.minZ-z,z-RESERVOIR_BOUNDS.maxZ,0),epsilon=1e-9;
 return x=>{
  const far=Math.hypot(Math.max(RESERVOIR_BOUNDS.minX-x,x-RESERVOIR_BOUNDS.maxX,0),boundZ);
  if(far>24)return far;
  let inside=false,best=Infinity;
  for(const c of crossings)if(x<c)inside=!inside;
  for(const e of rows){
   // A generous numerical margin keeps ties in the exact hypot path.
   const limit=best+epsilon;
   if(e.zLower>limit||e.minX-x>limit||x-e.maxX>limit)continue;
   const fromX=x-e.ax,t=clamp((fromX*e.dx+e.zTerm)/e.n);
   const qx=fromX-e.dx*t,qz=e.fromZ-e.dz*t;
   best=Math.min(best,Math.hypot(qx,qz));
  }
  return inside?-best:best;
 };
}
function* reservoirDepthRows(profile,ground,grid,{width=224,height=176}={}){
 const bytes=new Uint8Array(width*height*4),spanX=B.maxX-B.minX,spanZ=B.maxZ-B.minZ;let wet=0,maxDepth=0,bank=0;
 for(let j=0;j<height;j++){const z=B.minZ+(j+.5)*spanZ/height,signed=reservoirVisualSignedRow(z);for(let i=0;i<width;i++){
  const x=B.minX+(i+.5)*spanX/width,d=signed(x),k=(j*width+i)*4;
  const bed=d<0?grassMeshHeight(ground,grid,x,z):null,depth=d<0&&Number.isFinite(bed)?Math.max(0,MOUNTAIN_LAKE.level-bed):0;
  // R = actual rendered depth (0..8m), G = signed shoreline distance
  // (-8..8m), B = dry bank mask protecting road/cabin, A = true wet.
  const isWet=d<0&&depth>0;if(isWet){wet++;maxDepth=Math.max(maxDepth,depth);}
  const allowed=d>=-.1&&d<6.5&&clearDry(profile,x,z,.1),variation=.5+.5*Math.sin(x*.31+z*.22)*Math.cos(z*.46-x*.18),mask=allowed?(1-smooth((d-1.7-2.2*variation)/(2.0+variation)))*(.56+.44*variation):0;if(mask>0)bank++;
  bytes[k]=Math.round(clamp(depth/8)*255);bytes[k+1]=Math.round(clamp(d/16+.5)*255);bytes[k+2]=Math.round(clamp(mask)*255);bytes[k+3]=isWet?255:0;
 }yield null;}
 const texture=new T.DataTexture(bytes,width,height,T.RGBAFormat,T.UnsignedByteType);texture.name='AIR measured mountain reservoir physical depth and dry bank mask';texture.colorSpace=T.NoColorSpace;texture.generateMipmaps=false;texture.magFilter=texture.minFilter=T.LinearFilter;texture.wrapS=texture.wrapT=T.ClampToEdgeWrapping;texture.needsUpdate=true;
 return {texture,bytes,width,height,bounds:new T.Vector4(B.minX,B.minZ,spanX,spanZ),stats:{wet,bank,maxDepth},dispose(){texture.dispose()}};
}
export function createReservoirDepthField(profile,ground,grid,options){const g=reservoirDepthRows(profile,ground,grid,options);let q;do{q=g.next()}while(!q.done);return q.value;}
function* pebbleRows(n=192){
 // Tileable original stone material. Jittered rounded Voronoi grains have
 // irregular mineral colours, dark crevices, and packed relative height.
 const N=17,bytes=new Uint8Array(n*n*4),wrap=i=>((i%N)+N)%N;
 for(let j=0;j<n;j++){for(let i=0;i<n;i++){
  const u=(i+.5)/n*N,v=(j+.5)/n*N,a=Math.floor(u),b=Math.floor(v);let first=Infinity,second=Infinity,key=[0,0];
  for(let dx=-1;dx<=1;dx++)for(let dz=-1;dz<=1;dz++){
   const x=a+dx,z=b+dz,wx=wrap(x),wz=wrap(z),cx=x+.22+.56*hash(wx,wz,66),cz=z+.22+.56*hash(wx,wz,119);
   const xx=(u-cx)*(.82+.38*hash(wx,wz,12)),zz=(v-cz)*(1.05+.38*hash(wx,wz,53)),d=xx*xx+zz*zz;
   if(d<first){second=first;first=d;key=[wx,wz]}else if(d<second)second=d;
  }
  const edge=smooth((Math.sqrt(second)-Math.sqrt(first))/.16),h=edge*clamp(1-Math.sqrt(first)*.65);
  const c=hash(key[0],key[1],42),grain=hash(i,j,17),base=.30+.32*c+.035*grain,crevice=.34+.66*edge,idx=(j*n+i)*4;
  bytes[idx]=Math.round(255*clamp(base*crevice*(.95+.14*c)));bytes[idx+1]=Math.round(255*clamp(base*crevice*(.91+.10*(1-c))));bytes[idx+2]=Math.round(255*clamp(base*crevice*(.83+.18*(1-c))));bytes[idx+3]=Math.round(h*255);
 }yield null;}
 const tex=new T.DataTexture(bytes,n,n,T.RGBAFormat,T.UnsignedByteType);tex.colorSpace=T.NoColorSpace;tex.name='Original AIR rounded mineral pebbles: linear RGB and packed height';tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true;return tex;
}
export function createPebbleTexture(n=192){const g=pebbleRows(n);let q;do{q=g.next()}while(!q.done);return q.value;}
function installWater(material,field,refs={field:{value:field.texture},strength:{value:1}}){
 if(!material?.isShaderMaterial||material.uniforms.airReservoirDepth)return()=>{};
 const header='uniform sampler2D airReservoirDepth; uniform vec4 airReservoirBounds; uniform float airReservoirStrength;\n';
 const hook='vec3 col=mix(transmission,environment,fresnel);',slopeHook='slope*=1.+rain*.36;vec3 n=normalize(vec3(-slope.x,1.,-slope.y));';
 if(!material.fragmentShader.includes(hook)||!material.fragmentShader.includes(slopeHook))return()=>{};
 material.uniforms.airReservoirDepth=refs.field;material.uniforms.airReservoirBounds={value:field.bounds};material.uniforms.airReservoirStrength=refs.strength;
 const slopePrefix='if(p.y>5.95&&p.y<6.06&&detail<.5){slope*=mix(1.,.38,airReservoirStrength);elevation*=mix(1.,.4,airReservoirStrength);}\n';
 const extra=`
 // Mountain reservoir is a wind-sheltered inland basin, not a river current.
 // Actual measured rendered-bed depth controls colour and subtle bank wash.
 vec2 airResUv=(p.xz-airReservoirBounds.xy)/airReservoirBounds.zw;
 if(airReservoirStrength>.001&&p.y>5.95&&p.y<6.06&&all(greaterThanEqual(airResUv,vec2(0.)))&&all(lessThanEqual(airResUv,vec2(1.)))){
  vec4 airRes=texture2D(airReservoirDepth,airResUv);
  float airResDepth=airRes.r*8.,airResShore=(airRes.g-.5)*16.;
  float airResShallow=1.-smoothstep(.1,2.7,airResDepth);
  vec3 airResDeep=vec3(.024,.135,.145),airResLight=vec3(.16,.32,.235);
  vec3 airResCol=mix(airResDeep,airResLight,airResShallow);
  airResCol*=.73+.27*(1.-night*.84);transmission=mix(transmission,airResCol,.83*(.75+.25*airRes.a)*airReservoirStrength);
  if(detail>.5&&pixel<1.9&&airResShore> -1.0&&airResShore<.10){
   float airWash=.5+.5*sin(airResShore*4.2+time*.92+waterNoise(p.xz*.9)*2.0);
   float airLace=smoothstep(.50,.84,waterNoise(p.xz*3.1+vec2(time*.07,-time*.04)));
   surf=max(surf,(1.-smoothstep(.05,.70,-airResShore))*(1.-smoothstep(.06,.42,airResDepth))*smoothstep(.60,.94,airWash)*airLace*.19*airReservoirStrength*(1.-smoothstep(.3,1.9,pixel)));
  }
 }
 `;
 material.fragmentShader=header+material.fragmentShader.replace(slopeHook,slopePrefix+slopeHook).replace(hook,extra+hook);material.needsUpdate=true;
 return()=>{material.fragmentShader=material.fragmentShader.replace(header,'').replace(slopePrefix,'').replace(extra,'');delete material.uniforms.airReservoirDepth;delete material.uniforms.airReservoirBounds;delete material.uniforms.airReservoirStrength;material.needsUpdate=true;};
}
function installBank(material,field,pebbles,refs={field:{value:field.texture},pebbles:{value:pebbles},strength:{value:1}}){
 const prev=material.onBeforeCompile,key=material.customProgramCacheKey?.call(material)||'';
 material.onBeforeCompile=function(s,r){
  prev?.call(this,s,r);Object.assign(s.uniforms,{airResBankField:refs.field,airResPebbles:refs.pebbles,airResBankBounds:{value:field.bounds},airBankStrength:refs.strength});
  s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nvarying vec3 vAirBank;').replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvAirBank=(modelMatrix*vec4(transformed,1.)).xyz;');
  s.fragmentShader=s.fragmentShader.replace('#include <common>','#include <common>\nvarying vec3 vAirBank; uniform sampler2D airResBankField,airResPebbles;uniform vec4 airResBankBounds;uniform float airBankStrength;')
   .replace('#include <color_fragment>',`#include <color_fragment>
    float airBankMix=0.,airBankHeight=.5;
    vec2 airBankUV=(vAirBank.xz-airResBankBounds.xy)/airResBankBounds.zw;
    if(airBankStrength>.001&&all(greaterThanEqual(airBankUV,vec2(0.)))&&all(lessThanEqual(airBankUV,vec2(1.)))){
     vec4 fit=texture2D(airResBankField,airBankUV);
     float bankPixel=max(length(dFdx(vAirBank.xz)),length(dFdy(vAirBank.xz)));
     airBankMix=airBankStrength*fit.b*(1.-smoothstep(.15,1.5,bankPixel));
     if(airBankMix>.02){vec4 ag=texture2D(airResPebbles,vAirBank.xz*.5);airBankHeight=ag.a;
      float damp=1.-smoothstep(.0,2.1,max(0.,(fit.g-.5)*16.));
      vec3 gravel=ag.rgb*mix(1.10,.67,damp);
      diffuseColor.rgb=mix(diffuseColor.rgb,gravel,airBankMix*.72);
     }
    }`)
   .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\nroughnessFactor=mix(roughnessFactor,.76+.19*airBankHeight,airBankMix*.6);')
   .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\nif(airBankMix>.05)normal=normalize(normal+vec3(dFdx(airBankHeight),dFdy(airBankHeight),0.)*.13*airBankMix);');
 };
 material.customProgramCacheKey=()=>key+'-mountain-bank-v1';material.needsUpdate=true;
}
function makeStone(detail=1){
 const g=new T.IcosahedronGeometry(1,detail),p=g.attributes.position;
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i),w=1+.08*Math.sin(x*6.1+y*3.5+z*4.2)+.06*Math.cos(z*7.3-x*4.2);
  p.setXYZ(i,x*w,y*w*.71,z*w);
 }g.computeVertexNormals();return g;
}
function* reservoirDetailRows(profile,ground,grid){
 const rocks=[],plants=[],shore=LAKE_RESERVOIR_SHORE;
 for(let i=0;i<shore.length;i++){
  const [sx,sz]=shore[i],[px,pz]=shore[(i+shore.length-1)%shore.length],[nx,nz]=shore[(i+1)%shore.length],tx=nx-px,tz=nz-pz,mag=Math.hypot(tx,tz)||1;
  let dx=tz/mag,dz=-tx/mag;if(reservoirSigned(sx+dx,sz+dz)<0){dx=-dx;dz=-dz;}
  for(let j=0;j<4;j++){
   const offset=.20+hash(i,j,61)*3.2,along=(hash(i,j,25)-.5)*4.1;
   const x=sx+dx*offset-dz*along,z=sz+dz*offset+dx*along;
   if(!clearDry(profile,x,z,.18)||reservoirSigned(x,z)<.20)continue;
   const y=grassMeshHeight(ground,grid,x,z);if(!Number.isFinite(y)||y<MOUNTAIN_LAKE.level+.01)continue;
   const size=.065+hash(i,j,19)*.16;if(Math.max(Math.abs(grassMeshHeight(ground,grid,x+size,z)-y),Math.abs(grassMeshHeight(ground,grid,x,z+size)-y))>.18)continue;
   if(hash(i,j,302)>.30)rocks.push({x,y,z,scale:size,seed:hash(i,j,711),yaw:hash(i,j,998)*Math.PI*2});
   if(j<2&&offset>1.0&&hash(i,j,523)>.30)plants.push({x,y,z,scale:.60+hash(i,j,117)*.42,seed:hash(i,j,827),yaw:hash(i,j,228)*Math.PI*2});
  }yield null;
 }
 // Sort fixed random order, independent of tier. Lower tiers are stable subsets.
 rocks.sort((a,b)=>a.seed-b.seed);plants.sort((a,b)=>a.seed-b.seed);return{rocks,plants};
}
export function reservoirDetailSites(profile,ground,grid){const g=reservoirDetailRows(profile,ground,grid);let q;do{q=g.next()}while(!q.done);return q.value;}
export function createMountainReservoirFinish(root,{profile,ground,grid,waterMaterial,tier='low',prepared=null}){
 if(!profile.mountain)return null;
 const field=prepared?.field||createReservoirDepthField(profile,ground,grid),pebbles=prepared?.pebbles||createPebbleTexture(),removeWater=prepared?()=>{}:installWater(waterMaterial,field);
 if(!prepared)installBank(ground.material,field,pebbles);
 const sites=prepared?.sites||reservoirDetailSites(profile,ground,grid),rockG=makeStone(),lowRockG=makeStone(0),plantG=createGrassGeometry(),
  rockM=new T.MeshStandardMaterial({color:'#a6a59a',roughness:.87,metalness:0}),plantM=new T.MeshStandardMaterial({vertexColors:true,roughness:.95,side:T.DoubleSide});
 const rocks=new T.InstancedMesh(rockG,rockM,Math.min(sites.rocks.length,RESERVOIR_FINISH_BUDGETS.high.stones)),plants=new T.InstancedMesh(plantG,plantM,Math.min(sites.plants.length,RESERVOIR_FINISH_BUDGETS.high.plants));
 rocks.name='Northern reservoir · original irregular bank pebbles';plants.name='Northern reservoir · shoreline woodland grasses';root.add(rocks,plants);const dummy=new T.Object3D(),color=new T.Color();
 for(const [mesh,list,stone] of [[rocks,sites.rocks,true],[plants,sites.plants,false]]){
  for(let i=0;i<mesh.count;i++){const a=list[i];dummy.position.set(a.x,a.y+(stone?a.scale*.14:0),a.z);dummy.rotation.set(stone?a.seed*.23:0,a.yaw,stone?a.seed*.19:0);dummy.scale.set(a.scale,stone?a.scale*.72:a.scale,stone?a.scale*(.85+a.seed*.58):a.scale);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);if(stone){color.setRGB(.72+a.seed*.25,.72+a.seed*.19,.68+a.seed*.20);mesh.setColorAt(i,color);}}
  mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
 }
 let current,reveal=1;
 function setTier(t){current=quality(t);const b=RESERVOIR_FINISH_BUDGETS[current];rocks.geometry=current==='low'?lowRockG:rockG;rocks.count=Math.round(Math.min(b.stones,sites.rocks.length)*reveal);plants.count=Math.round(Math.min(b.plants,sites.plants.length)*reveal);for(const mesh of [rocks,plants]){mesh.visible=mesh.count>0;mesh.computeBoundingSphere();mesh.receiveShadow=current!=='low';mesh.castShadow=false;}}
 setTier(tier);
 return {field,sites,setTier,setReveal(v){reveal=clamp(v);setTier(current)},get stats(){return{tier:current,stones:rocks.count,plants:plants.count,draws:Number(rocks.visible)+Number(plants.visible),triangles:rocks.count*(rocks.geometry.index?.count||rocks.geometry.attributes.position.count)/3+plants.count*plantG.index.count/3,textureBytes:field.bytes.byteLength+pebbles.image.data.byteLength,...field.stats}},dispose(){rocks.removeFromParent();plants.removeFromParent();rocks.dispose();plants.dispose();rockG.dispose();lowRockG.dispose();plantG.dispose();rockM.dispose();plantM.dispose();removeWater();field.dispose();pebbles.dispose();}};
}

// Runtime preparation installs shader structure immediately, but allocates
// only two tiny neutral data texels before takeoff. The expensive field and
// material generation advance in short accepted-frame slices, not a loading
// gate. Existing water remains visibly intact until the correction fades in.
export function createDeferredMountainReservoirFinish(root,opts){
 const {profile,ground,grid,waterMaterial}=opts;
 if(!profile.mountain)return null;
 const neutral=new T.DataTexture(new Uint8Array([0,128,0,0]),1,1),flat=new T.DataTexture(new Uint8Array([128,128,128,128]),1,1);neutral.needsUpdate=flat.needsUpdate=true;
 const fieldStub={texture:neutral,bounds:new T.Vector4(B.minX,B.minZ,B.maxX-B.minX,B.maxZ-B.minZ)};
 const refs={field:{value:neutral},pebbles:{value:flat},strength:{value:0}};
 const removeWater=installWater(waterMaterial,fieldStub,refs);installBank(ground.material,fieldStub,flat,refs);
 let depth=reservoirDepthRows(profile,ground,grid),pebble=pebbleRows(),detail=reservoirDetailRows(profile,ground,grid),field=null,texture=null,sites=null,finish=null,current=quality(opts.tier),reveal=0,closed=false,frames=0,lastFrame=null,maxSlice=0;
 function update(p,t){
  if(closed||!Number.isFinite(p?.x)||!Number.isFinite(p?.z)||Math.hypot(p.x-MOUNTAIN_LAKE.x,p.z-MOUNTAIN_LAKE.z)>700||t===lastFrame)return;
  lastFrame=t;frames++;
  if(finish){if(reveal<1){reveal=Math.min(1,reveal+.06);refs.strength.value=reveal;finish.setReveal(reveal);}return;}
  const start=performance.now(),budget=current==='low'?2.3:3.1;let rows=0;
  do{
   if(depth){const q=depth.next();if(q.done){field=q.value;depth=null;}}
   else if(pebble){const q=pebble.next();if(q.done){texture=q.value;pebble=null;}}
   else if(detail){const q=detail.next();if(q.done){sites=q.value;detail=null;}}
   else break;
   rows++;
  }while(rows<18&&performance.now()-start<budget);
  maxSlice=Math.max(maxSlice,performance.now()-start);
  if(!depth&&!pebble&&!detail){
   // The deterministic survey + two batched meshes mount once. No physical
   // surfaces or colliders are generated, and material/instance reveal eases.
   finish=createMountainReservoirFinish(root,{...opts,tier:current,prepared:{field,pebbles:texture,sites}});finish.setReveal(0);
   refs.field.value=field.texture;refs.pebbles.value=texture;neutral.dispose();flat.dispose();
  }
 }
 return {update,setTier(t){current=quality(t);finish?.setTier(current)},get stats(){return finish?{...finish.stats,ready:true,reveal,prepareFrames:frames,maxSliceMs:maxSlice}:{ready:false,tier:current,stones:0,plants:0,draws:0,triangles:0,textureBytes:8,prepareFrames:frames,maxSliceMs:maxSlice}},dispose(){if(closed)return;closed=true;removeWater();if(finish)finish.dispose();else{field?.dispose();texture?.dispose();neutral.dispose();flat.dispose();}depth=pebble=detail=null;}};
}
