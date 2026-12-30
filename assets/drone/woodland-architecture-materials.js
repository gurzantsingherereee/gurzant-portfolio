// Original, authored seamless building materials. Horizontal timber courses,
// weathered slate courses and irregular stone joints use distinct height fields.
// No third-party data, image fetch or altered building footprint.
import * as T from 'three';
const N=256,wrap=v=>((v%N)+N)%N,fract=v=>v-Math.floor(v),hash=(x,y,k=0)=>fract(Math.sin(x*127.1+y*311.7+k*43.7)*43758.5453);
function noise(u,v,n,k){const x=u*n,y=v*n,a=Math.floor(x),b=Math.floor(y),i=fract(x),j=fract(y),s=i*i*(3-2*i),t=j*j*(3-2*j),H=(a,b)=>hash((a%n+n)%n,(b%n+n)%n,k);return T.MathUtils.lerp(T.MathUtils.lerp(H(a,b),H(a+1,b),s),T.MathUtils.lerp(H(a,b+1),H(a+1,b+1),s),t);}
export function woodlandBuildingPixels(style){
 const base=new Uint8Array(N*N*4),normal=new Uint8Array(N*N*4),arm=new Uint8Array(N*N*4),height=new Float32Array(N*N);
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const u=x/N,v=y/N,k=y*N+x,i=k*4,weather=noise(u,v,6,8),grain=hash(x,y,1),micro=noise(u,v,32,17);
  let relief,lum,rough=.88,ao=.98;
  if(style==='wood'){
   const plank=Math.floor(v*8),joint=fract(v*8),edge=Math.min(1,Math.min(joint,1-joint)*30),wave=Math.sin(2*Math.PI*(v*88+noise(u,v,8,19)*1.2)),fine=Math.sin(2*Math.PI*(v*133+noise(u,v,13,20)*.8));
   relief=.11*edge+.012*wave+.006*fine+.012*micro;lum=205+26*(hash(plank,9)-.5)+17*wave+6*fine+21*(weather-.5)+11*(grain-.5)-46*(1-edge);ao-=.19*(1-edge);
  }else{
   const count=style==='roof'?10:6,cols=style==='roof'?7:4,course=Math.floor(v*count),offset=(course%2)*.5,jx=fract(u*cols+offset),jy=fract(v*count),edge=Math.min(1,Math.min(jx,1-jx)*24,Math.min(jy,1-jy)*24),tile=hash(Math.floor(u*cols+offset)%cols,course,12);
   relief=.13*edge+.03*micro+(style==='roof'?.025*jy:0);lum=(style==='roof'?186:206)+32*(tile-.5)+22*(weather-.5)+14*(grain-.5)-44*(1-edge);ao-=.22*(1-edge);rough=style==='roof'?.80:.92;
  }
  height[k]=relief;const cl=v=>Math.round(Math.min(255,Math.max(0,v)));base[i]=cl(lum+(style==='wood'?7:0));base[i+1]=cl(lum);base[i+2]=cl(lum-(style==='wood'?9:2));base[i+3]=255;arm[i]=cl(ao*255);arm[i+1]=cl(rough*255+12*(micro-.5));arm[i+2]=0;arm[i+3]=255;
 }
 const at=(x,y)=>height[wrap(y)*N+wrap(x)];for(let y=0;y<N;y++)for(let x=0;x<N;x++){const i=(y*N+x)*4,dx=3*(at(x+1,y)-at(x-1,y)),dy=3*(at(x,y+1)-at(x,y-1)),l=Math.hypot(dx,dy,1);normal[i]=Math.round(127.5*(1-dx/l));normal[i+1]=Math.round(127.5*(1-dy/l));normal[i+2]=Math.round(127.5*(1+1/l));normal[i+3]=255;}
 return{base,normal,arm};
}
export function createWoodlandBuildingMaps(){
 const all={};for(const style of ['wood','roof','stone']){const p=woodlandBuildingPixels(style),make=(d,srgb,suffix)=>{const t=new T.DataTexture(d,N,N);t.name='Woodland '+style+' '+suffix;t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.anisotropy=2;t.needsUpdate=true;return t;};all[style]={map:make(p.base,true,'albedo'),normal:make(p.normal,false,'normal'),arm:make(p.arm,false,'AO roughness')};}
 return all;
}
// Project in real metres, so every board course and shingle remains at a
// consistent physical scale even on small bars, headers and large walls.
export function woodlandMeterUV(g,style){const p=g.attributes.position,n=g.attributes.normal,uv=new Float32Array(p.count*2),scale=style==='wood'?1.9:style==='roof'?2.8:2.2;
 for(let i=0;i<p.count;i++){const ax=Math.abs(n.getX(i)),ay=Math.abs(n.getY(i)),az=Math.abs(n.getZ(i));const a=ax>az&&ax>ay?p.getZ(i):p.getX(i),b=ay>.45?p.getZ(i):p.getY(i);uv[i*2]=a/scale;uv[i*2+1]=b/scale;}g.setAttribute('uv',new T.BufferAttribute(uv,2));
}
