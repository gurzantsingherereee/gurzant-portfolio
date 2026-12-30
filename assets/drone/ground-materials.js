// Original periodic soil/turf PBR, generated locally. The existing terrain
// mesh's biome vertex colours remain authoritative, including shore and dirt.
// No external image, added geometry, draw calls, or guessed terrain height.
import * as T from 'three';
import {createPhotographicGround} from './ground-photo.js';
const N=256,TILE_METRES=8;
const mod=(x,n)=>(x%n+n)%n,clamp=(x,a=0,b=1)=>Math.max(a,Math.min(b,x)),mix=(a,b,t)=>a+(b-a)*t;
function hash(x,y,seed=0){let n=Math.imul(x,374761393)^Math.imul(y,668265263)^Math.imul(seed,1274126177);n=Math.imul(n^(n>>>13),1274126177);return((n^(n>>>16))>>>0)/4294967295;}
function noise(u,v,n,seed){const x=u*n,y=v*n,a=Math.floor(x),b=Math.floor(y),i=x-a,j=y-b,s=i*i*(3-2*i),t=j*j*(3-2*j);return mix(mix(hash(mod(a,n),mod(b,n),seed),hash(mod(a+1,n),mod(b,n),seed),s),mix(hash(mod(a,n),mod(b+1,n),seed),hash(mod(a+1,n),mod(b+1,n),seed),s),t);}
export function generateGroundTiles(){
 const base=new Uint8Array(N*N*4),normal=new Uint8Array(N*N*4),arm=new Uint8Array(N*N*4),h=new Float32Array(N*N);
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const u=(x+.5)/N,v=(y+.5)/N,k=y*N+x,j=k*4;
  const patches=noise(u,v,5,31),clumps=noise(u,v,17,47),fibres=noise(u,v,49,83),grain=hash(x,y,93);
  const sparse=clamp((patches-.28)*1.65),root=clamp((clumps-.40)*2.7),pit=grain<.06?(.06-grain)*1.5:0;
  // Neutralized colour permits the measured terrain biome to supply hue.
  // Darker exposed soil, softer dense turf, granular non-directional detail.
  const shade=183+27*(patches-.5)+17*(clumps-.5)+9*(fibres-.5)+(grain-.5)*10-pit*55;
  base[j]=clamp(shade+3+root*3,0,255);base[j+1]=clamp(shade+2+sparse*2,0,255);base[j+2]=clamp(shade-9-root*2,0,255);base[j+3]=255;
  h[k]=.35+sparse*.14+root*.10+(fibres-.5)*.085+(grain-.5)*.028-pit;
  // Packed R local micro-cavity, G dielectric roughness; no metallic ground.
  arm[j]=Math.round(255*clamp(.97-root*.085-pit*.8,.78,1));arm[j+1]=Math.round(255*clamp(.88+sparse*.075+(fibres-.5)*.11,.75,.99));arm[j+2]=0;arm[j+3]=255;
 }
 const at=(x,y)=>h[mod(y,N)*N+mod(x,N)];
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const dx=(at(x+1,y)-at(x-1,y))*1.65,dy=(at(x,y+1)-at(x,y-1))*1.65,l=Math.hypot(dx,dy,1),j=(y*N+x)*4;
  normal[j]=Math.round(127.5*(1-dx/l));normal[j+1]=Math.round(127.5*(1-dy/l));normal[j+2]=Math.round(127.5*(1+1/l));normal[j+3]=255;
 }
 return{size:N,tileMetres:TILE_METRES,base,normal,arm};
}
function tex(data,srgb,name,repeat){
 const t=new T.DataTexture(data,N,N,T.RGBAFormat,T.UnsignedByteType);t.name=name;t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.repeat.set(repeat,repeat);t.generateMipmaps=true;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.anisotropy=2;t.needsUpdate=true;return t;
}
// Geometry UVs retain their existing 40m scale; texture transforms choose an
// 8m repeat without touching shared terrain/road coordinates.
export function createGroundPBR({tier='low',geometryTileMetres=40,photo=false,photoLoad=undefined}={}){
 const data=generateGroundTiles(),repeat=geometryTileMetres/TILE_METRES;
 const map=tex(data.base,true,'AIR original soil/turf albedo',repeat),normal=tex(data.normal,false,'AIR original soil/turf normal',repeat),arm=tex(data.arm,false,'AIR original soil/turf AO and roughness',repeat);
 let quality=tier,material=null,closed=false,boundDetail=null,boundPhoto=false;
 const photographic=photo?createPhotographicGround({repeat,load:photoLoad,notify:()=>{if(closed)return;boundDetail=null;apply()}}):null;
 function bind(m){if(material!==m)boundDetail=null;material=m;photographic?.bind(m);m.map=map;m.metalness=0;m.normalScale.set(.55,.55);m.aoMapIntensity=.57;m.userData.cityNearNormal=true;apply();return m}
  function apply(){
  if(!material||closed)return;const detail=quality!=='low';if(boundDetail===detail)return;
  const release=boundDetail===true&&!detail;boundDetail=detail;const active=photographic?.maps;
  const [baseMap,normalMap,armMap]=active||[map,normal,arm];
  material.map=baseMap;material.normalMap=detail?normalMap:null;material.roughnessMap=detail?armMap:null;material.aoMap=detail?armMap:null;
  if(active&&!boundPhoto){boundPhoto=true;map.dispose();normal.dispose();arm.dispose();}material.roughness=detail?1:.94;material.needsUpdate=true;
  // Release previously uploaded GPU detail maps on a genuine downgrade. The
  // immutable CPU pixels survive and are reuploaded if the user upgrades.
  if(release){normalMap.dispose();armMap.dispose();}
  if(detail){normalMap.needsUpdate=true;armMap.needsUpdate=true;}
 }
 return{map,normal,arm,bind,photoReady:photographic?.ready,setTier(next){if(closed||next===quality)return;quality=next;apply();},get stats(){const n=quality==='low'?1:3,bytes=(boundPhoto?1024: N)**2*4;return{tier:quality,decodedBytes:3*bytes,activeGPUTextures:n,estimatedActiveMipBytes:Math.round(n*bytes*4/3),tileMetres:TILE_METRES,...(photographic?{photoStatus:photographic.status}:{})}},dispose(){if(closed)return;closed=true;photographic?.dispose();if(!boundPhoto){map.dispose();normal.dispose();arm.dispose();}material=null}};
}
