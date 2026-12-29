// Original botanical cutouts; no stock photos or external assets. All tile
// pixels are deterministic, generated once per forest scene, and shared by
// every near/mid branch card and far canopy impostor.
import * as T from 'three';
const SIZE=128,PAD=3,COLS=4,ROWS=2,W=COLS*SIZE,H=ROWS*SIZE,U=SIZE-2*PAD;
export const FOREST_TEXTURE_BYTES=W*H*4;
export const FOREST_TEXTURE_MIP_BYTES=Math.round(FOREST_TEXTURE_BYTES*4/3);
export const FOLIAGE_TILE=Object.freeze({needle:0,leaf:1,fern:2,pine:3,fir:4,broadleaf:5,topNeedle:6,topLeaf:7});
const clamp=(x,a,b)=>Math.max(a,Math.min(x,b));
export function rng(seed){let s=seed>>>0;return()=>{s=(Math.imul(1664525,s)+1013904223)>>>0;return s/4294967296;};}
const pick=(r,a)=>a[Math.floor(r()*a.length)];
const green=[[69,96,44],[83,116,51],[94,131,60],[120,149,71],[136,161,86],[58,85,43]];
const broad=[[72,104,39],[91,130,51],[115,148,61],[147,169,69],[174,181,78],[79,116,48]];
const fernPal=[[73,114,47],[93,134,55],[127,156,68],[152,174,77],[55,95,43]];
const bark=[95,73,48],darkBark=[64,53,38];
const shade=(c,k)=>c.map(x=>clamp(Math.round(x*k),0,255));
function tile(){return new Uint8Array(SIZE*SIZE*4);}
function dot(data,x,y,c,a=1){
 if(x<PAD||x>=SIZE-PAD||y<PAD||y>=SIZE-PAD||a<=0)return;
 const i=(y*SIZE+x)*4,old=data[i+3]/255,n=a+old*(1-a);if(n<.001)return;
 for(let j=0;j<3;j++)data[i+j]=(c[j]*a+data[i+j]*old*(1-a))/n;
 data[i+3]=Math.round(255*n);
}
function ellipse(data,x,y,rx,ry,angle,c,alpha=1){
 // Coverage antialiasing around each tapered needle/leaf. All geometry is
 // flattened only in the cutout, never as opaque foliage boxes.
 const C=Math.cos(angle),S=Math.sin(angle),extent=Math.max(rx,ry)+1;
 for(let j=Math.max(PAD,Math.floor(y-extent));j<=Math.min(SIZE-PAD-1,Math.ceil(y+extent));j++)
 for(let i=Math.max(PAD,Math.floor(x-extent));i<=Math.min(SIZE-PAD-1,Math.ceil(x+extent));i++){
  const dx=i+.5-x,dy=j+.5-y,a=(dx*C+dy*S)/Math.max(.2,rx),b=(-dx*S+dy*C)/Math.max(.2,ry),d=Math.hypot(a,b);
  if(d<1.3)dot(data,i,j,c,alpha*clamp((1.18-d)*Math.min(1.8,Math.min(rx,ry)*1.7),0,1));
 }
}
function line(data,x0,y0,x1,y1,width,c,alpha=1){
 const dx=x1-x0,dy=y1-y0,len=Math.hypot(dx,dy);if(len<.05)return;
 const rr=width/2+.8,xMin=Math.max(PAD,Math.floor(Math.min(x0,x1)-rr)),xMax=Math.min(SIZE-PAD-1,Math.ceil(Math.max(x0,x1)+rr)),yMin=Math.max(PAD,Math.floor(Math.min(y0,y1)-rr)),yMax=Math.min(SIZE-PAD-1,Math.ceil(Math.max(y0,y1)+rr));
 for(let y=yMin;y<=yMax;y++)for(let x=xMin;x<=xMax;x++){
  const q=clamp(((x+.5-x0)*dx+(y+.5-y0)*dy)/(len*len),0,1),dist=Math.hypot(x+.5-x0-q*dx,y+.5-y0-q*dy);
  if(dist<rr)dot(data,x,y,c,alpha*clamp(rr-dist,0,1));
 }
}
function needleSpray(){
 const r=rng(977),a=tile();
 line(a,6,64,120,64,2.2,bark);
 for(let j=0;j<13;j++){
  const t=j/13,x=13+j*7.1,span=(Math.sin((t+.10)*Math.PI*.87)*.60+.27)*(1-t*.67)*47;
  for(const sign of [-1,1]){
   const endX=Math.min(111,x+12+r()*9),endY=64+sign*span*(.75+r()*.35);line(a,x,64,endX,endY,1.05,darkBark);
   for(let k=0;k<17;k++){
    const f=k/16,bx=x+(endX-x)*f,by=64+(endY-64)*f,l=Math.min((6+10*r())*(1-f*.35),Math.max(2,121-bx));
    for(const side of [-1,1]){
     const nx=bx+l*(.45+r()*.55),ny=by+side*l*(.45+r()*.85),col=pick(r,green);
     line(a,bx,by,nx,ny,.95+r()*.95,col,.96);
     line(a,bx+.7,by+side*.35,nx+1.2,ny+side*.65,.70+r()*.7,shade(col,.92),.89);
    }
   }
   // Clustered tips retain coverage in the mip chain without an artificial cone.
   for(let k=0;k<13;k++){const bx=Math.min(115,endX+(r()-.4)*9),by=endY+(r()-.5)*8;line(a,endX-5,endY-sign*3,bx+5,by,.9+r()*.8,pick(r,green),.88);}
  }
 }
 for(let j=0;j<36;j++){const x=12+r()*93,y=64+(r()-.5)*10;line(a,x,y,x+8+r()*8,y+(r()-.5)*17,.8+r(),pick(r,green));}
 return a;
}
function leafSpray(){
 const r=rng(2505),a=tile();
 line(a,5,67,119,57,1.8,bark);
 for(let j=0;j<9;j++){
  const t=j/9,x=12+j*10.0,cy=64-7*t,span=15+(1-t)*23;
  for(const sign of [-1,1]){
   const bx=Math.min(110,x+12+r()*8),by=cy+span*sign*(.65+r()*.35);line(a,x,cy,bx,by,1.15,bark);
   for(let k=0;k<5;k++){
    const f=.18+k*.2,sx=x+(bx-x)*f,sy=cy+(by-cy)*f;
    for(const side of [-1,1]){
     const angle=Math.atan2(by-cy,bx-x)+side*(.55+r()*.6),l=5.8+r()*4.6,ex=sx+Math.cos(angle)*l*.72,ey=sy+Math.sin(angle)*l*.72,c=pick(r,broad);
     ellipse(a,ex,ey,l,3.1+r()*1.65,angle,c);line(a,sx,sy,ex+Math.cos(angle)*l*.66,ey+Math.sin(angle)*l*.66,.65,shade(c,.78),.62);
    }
   }
  }
 }
 return a;
}
function fernSpray(){
 const r=rng(8752),a=tile();
 line(a,5,64,121,64,1.7,[123,137,61]);
 for(let j=0;j<19;j++){
  const t=j/19,x=12+j*5.5,len=(5+Math.sin(Math.PI*(t+.05))*(1-t*.3)*43)*(1-t*.55);
  for(const s of [-1,1]){
   const y=64+s*len*.62,angle=Math.atan2(s*len,x*.11+6),c=pick(r,fernPal);
   ellipse(a,x+5,y,len*.57,2.9-t,angle,c);line(a,x,64,x+9,y+s*len*.35,.68,shade(c,1.12),.82);
  }
 }
 ellipse(a,116,64,7,2.7,0,[130,151,65]);
 return a;
}
// Affine spray stamping; the near geometry and far impostor share exactly
// the same original needle/leaf silhouettes and palette.
function stamp(dst,src,cx,cy,w,h,angle,k=1,alpha=1){
 const C=Math.cos(angle),S=Math.sin(angle),extent=Math.hypot(w,h)/2+1;
 for(let y=Math.max(PAD,Math.floor(cy-extent));y<=Math.min(SIZE-PAD-1,Math.ceil(cy+extent));y++)
 for(let x=Math.max(PAD,Math.floor(cx-extent));x<=Math.min(SIZE-PAD-1,Math.ceil(cx+extent));x++){
  const dx=x+.5-cx,dy=y+.5-cy,u=(dx*C+dy*S)/w+.5,v=(-dx*S+dy*C)/h+.5;if(u<0||u>=1||v<0||v>=1)continue;
  const i=(Math.floor(v*U+PAD)*SIZE+Math.floor(u*U+PAD))*4,al=src[i+3]/255*alpha;
  if(al>.025)dot(dst,x,y,[clamp(src[i]*k,0,255),clamp(src[i+1]*k,0,255),clamp(src[i+2]*k,0,255)],al);
 }
}
function coniferSprite(src,fir=false){
 const r=rng(fir?1958:6723),a=tile(),cx=64;
 // Only the short exposed lower trunk survives at distance. Do not draw
 // continuous dark horizontal/vertical woody lines through a billboard.
 const bottom=fir?113:100;
 line(a,cx-1,122,cx+1,bottom-9,fir?3.6:3.3,bark);
 const tiers=fir?26:24;
 for(let j=0;j<tiers;j++){
  const t=j/(tiers-1),y=bottom-t*(bottom-8),s=1-t;
  const spread=(fir?49:48)*(Math.pow(s,.67)*(.85+.15*Math.sin((t+.10)*Math.PI))+.018)*(fir?1:Math.min(1,.61+t*2.1));
  // Dense graduated branch lobes are built from many small irregular
  // needle clusters, not an outlined triangle or repeated card grid.
  for(const side of [-1,1]){
   const len=spread*(.80+r()*.23),droop=(fir?6:8)*(1-t)*(.5+r()*.6);
   for(let k=0;k<5;k++){
    const f=(k+.5)/5,x=cx+side*len*f,yy=y+droop*f+(r()-.5)*4;
    const c=shade(pick(r,green),.73+r()*.21),rx=Math.max(2.2,len*.18*(1-f*.45)+r()*2),ry=Math.max(1.8,(4.7+r()*4)*(1-t*.53)*(1-f*.45));
    ellipse(a,x,yy,rx,ry,side*.12,c,.94);
    for(let l=0;l<7;l++){
     const x1=x+(r()-.5)*rx*1.8,y1=yy+(r()-.5)*ry*1.8,dx=side*(1.7+r()*4.5)*(1-t*.5),dy=(r()-.42)*4.1*(1-t*.4);
     line(a,x1,y1,x1+dx,y1+dy,.8+r()*1.4,shade(pick(r,green),.76+r()*.35),.95);
    }
   }
   stamp(a,src,cx+side*len*.53,y+droop*.35,Math.max(9,len*.96+4),Math.max(6,(11+r()*6)*(1-t*.47)),side>0?-.12+r()*.20:Math.PI-.03+r()*.20,.81+r()*.20,.70);
  }
  ellipse(a,cx,y,Math.max(2.2,spread*.23),Math.max(2.6,(6+r()*4)*(1-t*.55)),0,shade(pick(r,green),.84),.98);
  stamp(a,src,cx,y-1,Math.max(9,spread*.65),Math.max(6,13*(1-t*.45)),(r()-.5)*.76,.87+r()*.15,.80);
 }
 return a;
}
function broadSprite(src){
 const a=tile(),r=rng(771);
 line(a,64,122,61,40,7,bark);line(a,63,84,39,42,3.3,bark);line(a,62,77,93,43,3.8,bark);
 for(let i=0;i<34;i++){
  const angle=r()*Math.PI*2,rad=Math.sqrt(r()),x=64+Math.cos(angle)*rad*36,y=48+Math.sin(angle)*rad*24;
  if(i<12)line(a,63,81,x,y,1.3,darkBark);
  stamp(a,src,x,y,25+r()*15,20+r()*11,r()*Math.PI*2,.72+r()*.32);
 }
 for(let i=0;i<18;i++){const angle=r()*Math.PI*2,x=64+Math.cos(angle)*r()*34,y=45+Math.sin(angle)*r()*19;stamp(a,src,x,y,24+r()*13,17+r()*11,r()*Math.PI*2,.93+r()*.16);}
 return a;
}
function crownTop(src,leaf=false){
 const a=tile(),r=rng(leaf?903:119),n=leaf?12:10;
 for(let j=0;j<n;j++){const ang=j*2*Math.PI/n+(r()-.5)*.2,rad=16+r()*8;
  stamp(a,src,64+Math.cos(ang)*rad,64+Math.sin(ang)*rad,55+r()*16,28+r()*10,ang,.69+r()*.25);
 }
 for(let j=0;j<6;j++){const ang=r()*2*Math.PI;stamp(a,src,64+Math.cos(ang)*7,64+Math.sin(ang)*7,39,28,ang,.93+r()*.14);}
 return a;
}
export function generateForestAtlas(){
 const needle=needleSpray(),leaf=leafSpray(),fern=fernSpray(),tiles=[needle,leaf,fern,coniferSprite(needle),coniferSprite(needle,true),broadSprite(leaf),crownTop(needle),crownTop(leaf,true)],data=new Uint8Array(FOREST_TEXTURE_BYTES);
 // DataTexture rows are bottom-up; atlas source painter is top-down.
 tiles.forEach((t,i)=>{for(let y=0;y<SIZE;y++){const global=(i/COLS|0)*SIZE+y,x=i%COLS*SIZE;data.set(t.subarray(y*SIZE*4,(y+1)*SIZE*4),((H-1-global)*W+x)*4);}});
 return data;
}
export function createForestAtlas(){
 const tex=new T.DataTexture(generateForestAtlas(),W,H,T.RGBAFormat,T.UnsignedByteType);tex.name='AIR original botanical foliage atlas';tex.colorSpace=T.SRGBColorSpace;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.wrapS=tex.wrapT=T.ClampToEdgeWrapping;tex.needsUpdate=true;return tex;
}
export function foliageUV(tile,u,v){
 const x=(tile%COLS)*SIZE+PAD+.5+clamp(u,0,1)*(U-1),y=(tile/COLS|0)*SIZE+PAD+.5+(1-clamp(v,0,1))*(U-1);
 return [x/W,1-y/H];
}

export const FOREST_BARK_BYTES=64*128*4;
export function createForestBark(){
 const r=rng(5980),N=64,M=128,data=new Uint8Array(N*M*4),grain=Array.from({length:N},()=>r());
 for(let y=0;y<M;y++)for(let x=0;x<N;x++){
  const offset=x+Math.sin(y*.09+x*.13)*1.7+Math.sin(y*.22-x*.29)*.68;
  const i=((Math.floor(offset)%N)+N)%N,g=grain[i],rough=r()-.5;
  const fissure=g<.17||Math.sin(offset*1.54+Math.sin(y*.09))<-.79;
  const f=clamp((fissure?.57:.83)+g*.12+rough*.12+Math.sin(y*.38+x*.09)*.055,.35,.99),j=(y*N+x)*4;
  data.set([Math.round(255*f),Math.round(249*f),Math.round(235*f),255],j);
 }
 const tex=new T.DataTexture(data,N,M,T.RGBAFormat,T.UnsignedByteType);
 tex.name='AIR original weathered forest trunk bark';tex.colorSpace=T.SRGBColorSpace;tex.wrapS=tex.wrapT=T.RepeatWrapping;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true;return tex;
}
