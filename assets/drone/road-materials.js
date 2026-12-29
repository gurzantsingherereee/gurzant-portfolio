// Continuous material mapping on real city road geometry.
// Poly Haven CC0 Asphalt 01 texture derivatives already shipped with Palm Avenue.
// Projected UVs use metres, not per-route stretching, preserving visual seams through junctions.
import * as T from 'three';
export function projectWorldUV(geometry,tileMetres=4){
 const p=geometry.attributes.position,uv=new Float32Array(p.count*2);
 for(let i=0;i<p.count;i++){uv[i*2]=p.getX(i)/tileMetres;uv[i*2+1]=p.getZ(i)/tileMetres;}
 geometry.setAttribute('uv',new T.BufferAttribute(uv,2));return geometry;
}
export function cityRoadPBR(avenueRoad,asphalt,lite=false){
 let alive=true;const copies=[];
 const ready=avenueRoad.ready.then(ok=>{
  const m=avenueRoad.material;if(!ok||!alive||!m.map||!m.normalMap||!m.roughnessMap)return false;
  const clone=source=>{const t=source.clone();t.repeat.set(1,1);t.offset.set(0,0);t.rotation=0;t.wrapS=t.wrapT=T.RepeatWrapping;t.anisotropy=lite?2:8;t.needsUpdate=true;copies.push(t);return t};
  // The shipped Asphalt 01 ARM B channel is zero throughout: asphalt is a
  // dielectric. Do not read the packed map a third time for metalness, and
  // do not stomp an active rain roughness preset on asynchronous load.
  asphalt.map=clone(m.map);asphalt.normalMap=clone(m.normalMap);const arm=clone(m.roughnessMap);
  asphalt.roughnessMap=arm;asphalt.aoMap=arm;asphalt.aoMapIntensity=.53;asphalt.metalnessMap=null;asphalt.metalness=0;asphalt.normalScale.set(.48,.48);asphalt.color.set('#d5d5d5');asphalt.needsUpdate=true;return true;
 }).catch(()=>false);
 return{ready,material:asphalt,dispose(){alive=false;copies.forEach(t=>t.dispose())}};
}
export function originalPaverTexture(){
 const c=document.createElement('canvas');c.width=c.height=256;const x=c.getContext('2d');
 x.fillStyle='#c0b3a1';x.fillRect(0,0,256,256);
 const shade=['#b9b7ae','#b7b2a6','#bbb4a8','#aaa9a1','#c3bcae','#b2aea2','#c1baae'];
 // A seamless staggered sidewalk brick bond, using original deterministic texel detail.
 for(let j=0;j<8;j++)for(let i=-1;i<4;i++){
  const px=i*64+(j%2)*32,py=j*32;x.fillStyle=shade[((i+1)*7+j*3)%shade.length];x.fillRect(px+1,py+1,62,30);
  x.fillStyle='#f1ebdc4f';x.fillRect(px+1,py+1,61,1);x.fillStyle='#54534b49';x.fillRect(px+1,py+30,61,1);
 }
 for(let i=0;i<650;i++){const xx=(i*73+13)%256,yy=(i*151+31)%256;x.fillStyle=i%2?'#6c6b5b19':'#fff9e520';x.fillRect(xx,yy,1+(i%3),1);}
 const tex=new T.CanvasTexture(c);tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=4;return tex;
}

// Original physically motivated staggered paver bond. The matching normal map
// comes from the same continuous bevel/aggregate height, not a painted outline.
export function originalPaverPBR(){
 const size=256,bytes=size*size,albedo=new Uint8Array(bytes*4),normal=new Uint8Array(bytes*4),arm=new Uint8Array(bytes*4),height=new Float32Array(bytes);
 const random=n=>{let k=(n*2654435761)>>>0;k=Math.imul(k^(k>>>16),0x45d9f3b);return((k^(k>>>16))>>>0)/4294967295;};
 const sm=x=>{x=Math.max(0,Math.min(1,x));return x*x*(3-2*x)};
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const row=y>>5,xx=(x+(row%2)*32)%size,brick=xx>>6,u=xx%64,v=y%32,edge=Math.min(u,63-u,v,31-v),bevel=sm((edge-.7)/2.7),n=random(y*size+x+37),tile=random(row*4+brick+191),grain=(n-.5)*10,wear=Math.sin(x*.159+y*.083)*3.3+Math.sin(y*.29-x*.19)*2.1,stone=174+tile*19+grain+wear;
  const k=(y*size+x)*4,L=121+(stone-121)*bevel;albedo[k]=L+4;albedo[k+1]=L+2;albedo[k+2]=L-5;albedo[k+3]=255;height[y*size+x]=bevel*.94+(n-.5)*.044+.006*wear;
  arm[k]=Math.round(174+bevel*73);arm[k+1]=Math.round(240-bevel*(27+tile*22));arm[k+2]=0;arm[k+3]=255;
 }
 const at=(x,y)=>height[((y+size)%size)*size+(x+size)%size];for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const dx=(at(x+1,y)-at(x-1,y))*.80,dy=(at(x,y+1)-at(x,y-1))*.80,inv=1/Math.hypot(dx,dy,1),k=(y*size+x)*4;
  normal[k]=Math.round((-dx*inv*.5+.5)*255);normal[k+1]=Math.round((-dy*inv*.5+.5)*255);normal[k+2]=Math.round((inv*.5+.5)*255);normal[k+3]=255;
 }
 const tex=(data,srgb)=>{const t=new T.DataTexture(data,size,size,T.RGBAFormat,T.UnsignedByteType);t.wrapS=t.wrapT=T.RepeatWrapping;t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t};
 return{map:tex(albedo,true),normal:tex(normal,false),arm:tex(arm,false)};
}
