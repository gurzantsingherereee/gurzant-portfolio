// Original AIR tileable cast-in-place formwork concrete; no external asset.
// Base map remains on Low; normal and packed AO/roughness on higher tiers.
import * as T from 'three';
const N=192,fract=v=>v-Math.floor(v),wrap=(v,n)=>((v%n)+n)%n,clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),mix=(a,b,t)=>a+(b-a)*t;
const hash=(x,y,k=0)=>fract(Math.sin(x*127.1+y*311.7+k*43.7)*43758.5453);
function noise(u,v,n,k,m=n){const x=u*n,y=v*m,a=Math.floor(x),b=Math.floor(y),i=fract(x),j=fract(y),s=i*i*(3-2*i),t=j*j*(3-2*j),H=(x,y)=>hash(wrap(x,n),wrap(y,m),k);return mix(mix(H(a,b),H(a+1,b),s),mix(H(a,b+1),H(a+1,b+1),s),t)}
export function damConcretePixels(){
 const color=new Uint8Array(N*N*4),normal=new Uint8Array(N*N*4),arm=new Uint8Array(N*N*4),height=new Float32Array(N*N);
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){
  const u=x/N,v=y/N,n0=noise(u,v,5,1),n1=noise(u,v,19,2),micro=hash(x,y,3),aggregate=noise(u,v,49,4);
  const row=Math.floor(v*4),jointY=Math.min(fract(v*4),1-fract(v*4)),uu=fract(u*2+(row%2)*.5),jointX=Math.min(uu,1-uu),joint=clamp(Math.min(jointY/.014,jointX/.015));
  const panel=hash(Math.floor(u*2+(row%2)*.5)%2,row,5),tieU=Math.min(Math.abs(uu-.28),Math.abs(uu-.72)),tieV=Math.abs(fract(v*4)-.54),tie=Math.hypot(tieU*1.7,tieV),tieDark=1-clamp((tie-.012)/.018);
  const streak=(noise(u+noise(u,v,4,7)*.045,v,23,8,6)-.5)*noise(u,v,7,9),speck=aggregate>.71?-.055:aggregate<.25?.035:0;
  const lum=183+22*(n0-.5)+16*(n1-.5)+12*(micro-.5)+8*(panel-.5)+streak*24+speck*255-9*(1-joint)-36*tieDark;
  const k=(y*N+x)*4,C=v=>Math.round(clamp(v,0,255));color.set([C(lum+1),C(lum+3),C(lum+4),255],k);
  arm.set([C(255*(.99-.08*(1-joint)-.19*tieDark)),C(255*(.89+.07*n1)),0,255],k);
  height[y*N+x]=n1*.045+aggregate*.025+micro*.011+joint*.021-tieDark*.071;
 }
 const at=(x,y)=>height[wrap(y,N)*N+wrap(x,N)];
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){const dx=3.3*(at(x+1,y)-at(x-1,y)),dy=3.3*(at(x,y+1)-at(x,y-1)),l=Math.hypot(dx,dy,1),i=(y*N+x)*4;normal.set([Math.round(127.5*(1-dx/l)),Math.round(127.5*(1-dy/l)),Math.round(127.5*(1+1/l)),255],i)}
 return {color,normal,arm,size:N};
}
export function createDamConcreteMaps(){
 const p=damConcretePixels(),tex=(d,srgb,name)=>{const t=new T.DataTexture(d,p.size,p.size);t.name='Original AIR dam '+name;t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=2;t.needsUpdate=true;return t};
 const map=tex(p.color,true,'aggregate formwork'),normal=tex(p.normal,false,'formwork normal'),arm=tex(p.arm,false,'AO roughness');
 return {map,normal,arm,bytes:p.color.byteLength*3,dispose(){map.dispose();normal.dispose();arm.dispose()}};
}
// Real metre UV tiling after the immutable structure transform. Damp colour
// follows the surveyed inlet waterline instead of random anonymous blocks.
export function damMeterSurface(g,name,metal=false){
 const p=g.attributes.position,n=g.attributes.normal,uv=new Float32Array(p.count*2),c=new Float32Array(p.count*3);
 for(let i=0;i<p.count;i++){
  const x=p.getX(i),y=p.getY(i),z=p.getZ(i),ax=Math.abs(n.getX(i)),ay=Math.abs(n.getY(i)),az=Math.abs(n.getZ(i));
  uv[i*2]=(ax>az&&ax>ay?z:x)/2.4;uv[i*2+1]=(ay>.65?z:y)/3.4;
  const damp=name.includes('dam core')||name.includes('abutment')||name.includes('wing wall')?clamp((6.42-y)/2.0)*.31:0;
  const top=name.includes('parapet')&&ay>.75&&n.getY(i)>0,weather=1-damp-(ay<.1?.045:0)-(top?.05:0);
  c.set(metal?[.91,.95,.98]:[weather*(1-damp*.08),weather,weather*(1-damp*.14)],i*3);
 }
 g.setAttribute('uv',new T.BufferAttribute(uv,2));g.setAttribute('color',new T.BufferAttribute(c,3));
}
