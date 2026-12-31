// Original deterministic small PBR maps for existing Sylvan railway platforms.
// No downloaded artwork or geometry. One tile covers 4m in original UVs.
import * as T from 'three';
const N=128,rnd=(x,y)=>{let h=Math.imul(x+97,1597334677)^Math.imul(y+63,3812015801);h=Math.imul(h^(h>>>16),2246822519);return ((h^(h>>>13))>>>0)/4294967295};
function texture(kind,relief=false){
 const bytes=new Uint8Array(N*N*4);
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const masonry=kind==='masonry',w=16,h=masonry?8:16,xx=(x+(Math.floor(y/h)%2)*w/2)%N,cx=Math.floor(xx/w),cy=Math.floor(y/h),u=xx%w,v=y%h,grout=u<1||v<1,edge=u<2||v<2||u>w-2||v>h-2,noise=rnd(x,y),stone=rnd(cx,cy);
  const value=relief?(grout?85:edge?150:188+Math.floor(noise*25)):(grout?112:edge?151:188+Math.floor(stone*28)+Math.floor(noise*14)),i=(y*N+x)*4;
  if(relief)bytes[i]=bytes[i+1]=bytes[i+2]=value;
  else if(masonry){bytes[i]=Math.round(value*.92);bytes[i+1]=Math.round(value*.62);bytes[i+2]=Math.round(value*.47)}
  else{bytes[i]=value;bytes[i+1]=Math.round(value*.96);bytes[i+2]=Math.round(value*.87)}
  bytes[i+3]=255;
 }
 const t=new T.DataTexture(bytes,N,N,T.RGBAFormat);t.colorSpace=relief?T.NoColorSpace:T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t;
}
export function createSylvanStationMaterials(){
 const textures=[],make=(kind,scale)=>{const map=texture(kind),bumpMap=texture(kind,true);textures.push(map,bumpMap);return new T.MeshStandardMaterial({color:0xffffff,map,bumpMap,bumpScale:scale,roughness:.88,metalness:0,side:T.DoubleSide})};
 const platform=make('paving',.013),masonry=make('masonry',.016);return {platform,masonry,textures,materials:[platform,masonry]};
}
// Only UVs of the station fascia change, not surveyed positions/normals.
export function mapSylvanMasonryUV(geometry,dx,dz){
 const p=geometry.attributes.position,uv=geometry.attributes.uv;
 for(let i=0;i<p.count;i++)uv.setXY(i,(p.getX(i)*dx+p.getZ(i)*dz)/4,p.getY(i)/4);
 uv.needsUpdate=true;return geometry;
}
