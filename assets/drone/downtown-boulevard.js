// Original, game-ready architectural façade atlas for the existing Downtown
// boulevard. Measured envelope/clipping stays unchanged: only the inside
// street-facing sides of eight existing towers receive these taller, human-
// scale bays. No road, portal, building collider, or campaign is replaced.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';

const TILE=128,COLS=8,ROWS=4,GUTTER=8,W=TILE*COLS,H=TILE*ROWS;
const clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v));
const mix=(a,b,t)=>a+(b-a)*t;
const rgb=(a,b,t)=>a.map((v,i)=>mix(v,b[i],t));
function noise(x,y,seed){let n=Math.imul(x+1,374761393)^Math.imul(y+31,668265263)^Math.imul(seed+1,1442695041);n=Math.imul(n^(n>>>13),1274126177);return((n^(n>>>16))>>>0)/4294967295}
const styles=[
 {name:'limestone commercial',stone:[161,152,133],mullion:[66,70,66],glass:[46,65,70],edge:.18,lintel:.13,metal:.42,grain:7},
 {name:'blue-grey curtain wall',stone:[102,114,116],mullion:[46,57,60],glass:[42,65,81],edge:.052,lintel:.095,metal:.55,grain:4},
 {name:'warm masonry office',stone:[138,91,69],mullion:[58,55,48],glass:[51,67,67],edge:.18,lintel:.15,metal:.43,brick:true,grain:10},
 {name:'bronze and pilaster',stone:[133,114,91],mullion:[83,70,58],glass:[64,77,79],edge:.12,lintel:.11,metal:.51,grain:6}
];
const stableStyle={1:0,3:2,4:1,5:3,7:2,9:1,10:0,11:3};
const retailNames={1:'STUDIO',3:'COFFEE',4:'ATELIER',5:'BOOKS',7:'MARKET',9:'GALLERY',10:'FLORIST',11:'CAFE'};
// Original monoline architectural capitals; generic in-world trade categories,
// not endorsements, client claims or copied brand artwork.
const letters={
 A:[[0,0,.5,1],[.5,1,1,0],[.21,.42,.79,.42]], B:[[0,0,0,1],[0,1,.65,1],[.65,1,.96,.78],[.96,.78,.65,.53],[.65,.53,0,.53],[.65,.53,1,.28],[1,.28,.66,0],[.66,0,0,0]],
 C:[[1,.9,.72,1],[.72,1,.20,1],[.20,1,0,.75],[0,.75,0,.25],[0,.25,.2,0],[.2,0,.72,0],[.72,0,1,.1]],
 D:[[0,0,0,1],[0,1,.64,1],[.64,1,1,.73],[1,.73,1,.27],[1,.27,.64,0],[.64,0,0,0]],
 E:[[1,1,0,1],[0,1,0,0],[0,0,1,0],[0,.52,.88,.52]], F:[[0,0,0,1],[0,1,1,1],[0,.52,.88,.52]],
 G:[[1,.88,.77,1],[.77,1,.20,1],[.20,1,0,.78],[0,.78,0,.22],[0,.22,.22,0],[.22,0,1,0],[1,0,1,.44],[1,.44,.58,.44]],
 I:[[.5,1,.5,0]], K:[[0,0,0,1],[0,.45,1,1],[0,.45,1,0]],
 L:[[0,1,0,0],[0,0,1,0]], M:[[0,0,0,1],[0,1,.5,.40],[.5,.40,1,1],[1,1,1,0]],
 O:[[.22,1,.78,1],[.78,1,1,.78],[1,.78,1,.22],[1,.22,.78,0],[.78,0,.22,0],[.22,0,0,.22],[0,.22,0,.78],[0,.78,.22,1]],
 R:[[0,0,0,1],[0,1,.72,1],[.72,1,1,.77],[1,.77,.72,.52],[.72,.52,0,.52],[.54,.52,1,0]],
 S:[[1,.90,.76,1],[.76,1,.22,1],[.22,1,0,.78],[0,.78,.2,.53],[.2,.53,.80,.47],[.80,.47,1,.25],[1,.25,.78,0],[.78,0,.22,0],[.22,0,0,.10]],
 T:[[0,1,1,1],[.5,1,.5,0]], U:[[0,1,0,.24],[0,.24,.23,0],[.23,0,.77,0],[.77,0,1,.24],[1,.24,1,1]], Y:[[0,1,.5,.52],[1,1,.5,.52],[.5,.52,.5,0]]
};
const baySeed=(col,row)=>2057+col*37+row*103;
const inRect=(x,y,x0,y0,x1,y1)=>x>=x0&&x<=x1&&y>=y0&&y<=y1;

function sampleTile(s,col,x,y,ix,iy,seed){
 const ground=col>=5,lit=col===2||col===4||col===6,seam=s.edge,lintel=ground?.07:s.lintel;
 const u=x,v=y,grain=noise(ix,iy,seed)-.5,cloud=noise(Math.floor(ix/11),Math.floor(iy/11),seed+19)-.5;
 let c=s.stone.map(v=>v+grain*s.grain+cloud*4),ao=.93,rough=.82,depth=.57,em=[0,0,0];
 if(s.brick){
  const row=Math.floor(v*(ground?26:24)),bx=u*8+.5*(row%2),xx=bx-Math.floor(bx),yy=v*(ground?26:24)-row;
  if(Math.min(xx,1-xx)<.035||Math.min(yy,1-yy)<.065){c=rgb(c,[132,125,111],.8);depth=.38;ao=.75}
  else c=c.map(v=>v+(noise(Math.floor(bx),row,seed+12)-.5)*20);
 }else{
  const horizontal=Math.abs(v-.48)<.006&&s.edge>.1,vertical=(u<seam&&Math.abs(u-.065)<.005);
  if(horizontal||vertical){c=c.map(v=>v*.84);depth=.44;ao=.8}
 }
 const glass=inRect(u,v,seam,lintel,1-seam,1-lintel);
 if(glass){
  const gx=(u-seam)/(1-2*seam),gy=(v-lintel)/(1-2*lintel),border=Math.min(gx,1-gx,gy,1-gy);
  let reflect=rgb(s.glass,[139,135,116],clamp(Math.pow(gy,2.2)*.58+.045*(col%3)));
  const distant=Math.sin(gx*3.4+col*.7),skyBand=clamp((gy-.64)*4)*.15;
  reflect=rgb(reflect,[116,144,151],skyBand);
  // Readable, imperfect pane reflections: a dim silhouette of a neighboring
  // building and horizon, not an image of the portfolio or a fake mirror.
  const band=Math.floor(gx*5),skyline=.26+noise(band,col,seed+14)*.43;
  if(gy<skyline&&col!==2)reflect=rgb(reflect,[35,46,48],.10+.10*distant);
  const divider=Math.abs(gx-.50)<.013,upperTransom=ground&&Math.abs(gy-.82)<.020;
  const rim=border<.025;
  if(ground){
   // A believable shopfront: lower silhouette, interior wall shelves, glass
   // entrance, transom, canopy framing; no unverified franchise signage.
   const room=lit?[158,128,91]:[97,101,91];
   reflect=rgb(reflect,room,gy>.055&&gy<.80?.45:.17);
   const display=(gx<.28||gx>.71)&&((gy>.19&&gy<.29)||(gy>.42&&gy<.5));
   if(display)reflect=rgb(reflect,[184,169,136],.42);
   if(gx>.36&&gx<.64&&gy<.53)reflect=rgb(reflect,[46,54,53],.22);
   if(gy<.07)reflect=rgb(reflect,[48,50,48],.58);
   if(lit&&gy>.13&&gy<.75)em=[28,19,9];
  } else if(lit){
   const room=rgb([118,99,75],[211,170,111],clamp(gy*.60));
   reflect=rgb(reflect,room,.55);
   // Ceiling panels, venetian blinds, desks and plant silhouettes in occupied
   // bays, near enough to read as interiors without geometry behind glass.
   if(gy>.81&&gy<.85&&gx>.09&&gx<.9){reflect=rgb(reflect,[230,202,150],.62);em=[118,81,36]}
   else if(gy<.25&&gx>.12&&gx<.81){reflect=rgb(reflect,[43,43,37],.48);em=[18,12,6]}
   else if(gy>.27&&gy<.79&&col===4&&Math.floor(gy*22)%3===0)reflect=rgb(reflect,[100,88,72],.24);
   if(em[0]===0)em=[38,25,10];
  } else if(col===1&&gy>.45&&Math.floor(gy*23)%3===0){reflect=rgb(reflect,[125,126,117],.15)}
  c=reflect.map(v=>v+grain*2.2);depth=.29;rough=.32+(col%3)*.06;ao=.81+.16*clamp(border*6);
  if(divider||upperTransom||rim){c=s.mullion.map(v=>v+grain*3);depth=.79;rough=s.metal;ao=.88;em=[0,0,0]}
  if(ground&&gy>.26&&gy<.43&&(Math.abs(gx-.46)<.012||Math.abs(gx-.54)<.012)){
   c=[163,145,112];rough=.42;depth=.92;
  }
 }
 if(Math.abs(v-lintel)<.014||Math.abs(v-(1-lintel))<.012){
  c=rgb(c,s.stone,.70).map(v=>v*.88);depth=.84;rough=.76;ao=.83;em=[0,0,0]
 }
 return{c,ao,rough,depth,em};
}

export function generateBoulevardAtlas(){
 const color=new Uint8Array(W*H*4),packed=new Uint8Array(W*H*4),normal=new Uint8Array(W*H*4),emission=new Uint8Array(W*H*4),height=new Float32Array(W*H),size=TILE-GUTTER*2;
 for(let row=0;row<ROWS;row++)for(let col=0;col<COLS;col++)for(let ty=0;ty<TILE;ty++)for(let tx=0;tx<TILE;tx++){
  const ix=clamp(tx-GUTTER,0,size-1),iy=clamp(ty-GUTTER,0,size-1),x=ix/(size-1),y=iy/(size-1);
  const {c,ao,rough,depth,em}=sampleTile(styles[row],col,x,y,ix,iy,baySeed(col,row));
  const i=(row*TILE+ty)*W+col*TILE+tx,j=i*4;
  color.set([...c.map(v=>clamp(Math.round(v),0,255)),255],j);packed.set([Math.round(ao*255),Math.round(rough*255),0,255],j);
  emission.set([...em,255],j);height[i]=depth;
 }
 for(let y=0;y<H;y++)for(let x=0;x<W;x++){
  const i=y*W+x,j=i*4,dx=(height[y*W+Math.min(W-1,x+1)]-height[y*W+Math.max(0,x-1)])*.85,dy=(height[Math.min(H-1,y+1)*W+x]-height[Math.max(0,y-1)*W+x])*.85;
  const d=Math.hypot(dx,dy,1);
  normal.set([Math.round(127.5*(1-dx/d)),Math.round(127.5*(1-dy/d)),Math.round(127.5*(1+1/d)),255],j);
 }
 return{width:W,height:H,color,packed,normal,emission};
}
function texture(data,atlas,kind,srgb){
 const tex=new T.DataTexture(data,atlas.width,atlas.height,T.RGBAFormat,T.UnsignedByteType);tex.name='Original Downtown atlas '+kind;
 tex.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;tex.wrapS=tex.wrapT=T.ClampToEdgeWrapping;
 tex.generateMipmaps=true;tex.minFilter=T.LinearMipmapLinearFilter;tex.magFilter=T.LinearFilter;tex.anisotropy=4;tex.needsUpdate=true;return tex;
}
export function createDowntownBoulevard(layout,{tier='high'}={}){
 const root=new T.Group();root.name='Downtown boulevard authored architecture';
 const atlas=generateBoulevardAtlas(),base=texture(atlas.color,atlas,'albedo',true),arm=texture(atlas.packed,atlas,'AO/roughness',false),normal=texture(atlas.normal,atlas,'normal',false),emission=texture(atlas.emission,atlas,'occupied interior light',true);
 const material=new T.MeshStandardMaterial({name:'Downtown 32-variant façade PBR',map:base,roughnessMap:arm,aoMap:arm,aoMapIntensity:.54,normalMap:normal,normalScale:new T.Vector2(.38,.38),emissive:'#ffdfac',emissiveMap:emission,emissiveIntensity:.72,roughness:.95,metalness:0,envMapIntensity:.7});
 const trimMaterial=new T.MeshStandardMaterial({name:'Downtown cast stone and metal relief',vertexColors:true,roughness:.75,metalness:.10,side:T.DoubleSide});
 const pos=[],normals=[],uv=[],indices=[],sections=[],relief=[];let bays=0;
 function quad(x,z,y0,y1,w,side,row,col){
  const k=pos.length/3,z0=z+side*w/2,z1=z-side*w/2;
  pos.push(x,y0,z0,x,y0,z1,x,y1,z1,x,y1,z0);for(let i=0;i<4;i++)normals.push(side,0,0);
  const u0=(col*TILE+GUTTER+.5)/W,u1=((col+1)*TILE-GUTTER-.5)/W,v0=(row*TILE+GUTTER+.5)/H,v1=((row+1)*TILE-GUTTER-.5)/H;
  uv.push(u0,v0,u1,v0,u1,v1,u0,v1);indices.push(k,k+1,k+2,k,k+2,k+3);bays++;
 }
 function coloured(g,tint){
  const c=new T.Color().setRGB(...tint.map(v=>v/255),T.SRGBColorSpace),p=g.attributes.position,color=new Float32Array(p.count*3);
  for(let i=0;i<p.count;i++)color.set(c.toArray(),i*3);
  g.setAttribute('color',new T.BufferAttribute(color,3));relief.push(g);
 }
 function frame(x,z,y,w,h,d,style,side,kind='stone',tint=null){
  const g=new T.BoxGeometry(d,h,w);g.translate(x,y,z);
  coloured(g,tint||(kind==='metal'?styles[style].mullion:styles[style].stone));
 }
 function shopLabel(label,xf,z,y,side,width){
  const h=.144,bw=Math.min(.128,width/(label.length*1.42)),gap=bw*.36,overall=label.length*(bw+gap)-gap;
  for(let i=0;i<label.length;i++)for(const [u0,v0,u1,v1] of letters[label[i]]||[]){
   const a=z+side*(overall*.5-i*(bw+gap)-u0*bw),b=z+side*(overall*.5-i*(bw+gap)-u1*bw),ya=y+(v0-.5)*h,yb=y+(v1-.5)*h;
   const g=new T.PlaneGeometry(.017,Math.hypot(yb-ya,b-a)+.011);
   g.rotateY(side*Math.PI/2);g.rotateX(Math.atan2(b-a,yb-ya));g.translate(xf,(ya+yb)*.5,(a+b)*.5);coloured(g,[235,225,202]);
  }
 }
 function custom(pos,index){
  const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(new Float32Array(pos.length/3*2),2));g.setIndex(index);g.computeVertexNormals();return g;
 }
 function windowBox(x,z,side,width,seed,tint){
  // Chamfered terracotta / concrete trough anchored inside the measured
  // podium. Exterior edge is no closer to the street than the collider.
  const p=[],ix=[],depth=.27,corner=.04,outer=x+side*.002;
  const shape=[[-1,-.5+corner],[-1+2*corner,-.5],[1-2*corner,-.5],[1,-.5+corner],[1,.5-corner],[1-2*corner,.5],[-1+2*corner,.5],[-1,.5-corner]];
  for(const [y,k] of [[.46,.78],[.50,.91],[.72,1],[.755,1]])for(const [u,v] of shape)p.push(x+side*(v*depth*k-depth*.5),y,z+u*width*k*.5);
  for(let r=0;r<3;r++)for(let i=0;i<8;i++){const a=r*8+i,b=r*8+(i+1)%8,c=b+8,d=a+8;ix.push(a,b,c,a,c,d)}
  // Winding is chosen per façade side; render both faces at no extra draw.
  const g=custom(p,ix);coloured(g,tint);
  frame(x-side*.13,z,.744,width*.88,.018,.21,0,side,'stone',[48,43,30]);
  for(let i=0;i<6;i++){
   const cc=z+(i/5-.5)*width*.79,base=new T.Vector3(x-side*(.12+noise(i,seed,38)*.07),.755,cc);
   for(let j=0;j<3;j++){
    const a=j*Math.PI*2/3+noise(i,j,seed)*.6,reach=.115+noise(i,j,seed+31)*.06,dy=.14+noise(i,j,seed+41)*.08;
    const tip=base.clone().add(new T.Vector3(-side*(Math.sin(a)*.065+.025),dy,Math.cos(a)*reach));
    tip.x=side>0?Math.min(tip.x,outer-.005):Math.max(tip.x,outer+.005);
    const mid=base.clone().lerp(tip,.54),half=new T.Vector3(Math.cos(a)*.028,0,Math.sin(a)*.038);
    const l=mid.clone().add(half),r=mid.clone().sub(half);
    for(const v of [l,r])v.x=side>0?Math.min(v.x,outer-.005):Math.max(v.x,outer+.005);
    const geom=custom([...base.toArray(),...l.toArray(),...tip.toArray(),...r.toArray()],[0,1,2,0,2,3]);
    coloured(geom,[[65,99,48],[82,118,53],[105,130,60]][(i+j)%3]);
   }
  }
 }
 function retailDetails(idx,style,side,x,z,cw,podiumW,shopW,shopN){
  const edge=x+side*cw/2,front=edge-side*.035,accent=[[102,114,91],[58,77,81],[129,76,53],[117,94,63]][style],label=retailNames[idx];
  // Real frames, metal handles, door threshold, shallow fabric-covered
  // weather hood, sign face and planting trough. The established district
  // doors still own gameplay; these are generic retail façade decorations.
  const bay=Math.floor(shopN/2),center=z-podiumW/2+(bay+.5)*shopW,doorW=Math.min(1.35,shopW*.70);
  for(const q of [-1,1]){
   frame(front,center+q*doorW*.5,1.53,.071,1.72,.059,style,side,'metal');
   frame(edge-side*.014,center+q*.105,1.31,.028,.34,.022,style,side,'metal',[162,135,92]);
  }
  frame(front,center,2.39,doorW,.072,.059,style,side,'metal');
  frame(front,center,.665,doorW,.07,.059,style,side,'metal',[61,64,60]);
  const signW=Math.min(shopW*.96,2.76);
  frame(edge-side*.024,center,2.784,signW,.29,.035,style,side,'metal',[45,48,45]);
  shopLabel(label,edge-side*.005,center,2.784,side,signW-.22);
  const canopyW=Math.min(shopW*.96,2.65),inner=edge-side*.29,out=edge-side*.006;
  for(let j=0;j<9;j++){
   const a=center-canopyW*.5+j*canopyW/9,b=a+canopyW/9;
   const shade= j%2===0?accent:accent.map(c=>Math.max(0,c*.86));
   const geo=custom([inner,2.66,a,inner,2.66,b,out,2.54,b,out,2.54,a],[0,1,2,0,2,3]);coloured(geo,shade);
  }
  frame(edge-side*.018,center,2.525,canopyW,.047,.023,style,side,'metal',accent);
  const planW=Math.min(.98,shopW*.44);
  for(const q of [-1,1]){
   const plantZ=center+q*(shopW*.50+.34);
   if(Math.abs(plantZ-z)+planW/2<podiumW/2)windowBox(edge-side*.012,plantZ,side,planW,idx+q,style===2?[123,87,68]:[127,123,108]);
  }
 }
 for(const [idx,b] of layout.colliders.entries()){
  const style=stableStyle[idx];if(style===undefined)continue;
  const [x,z,cw,cd,ch]=b,side=x<0?1:-1,signature=idx===4,h=ch-(signature?5:1),w=cw-1.8,d=cd-1.8;
  const floors=Math.round((h-3)/1.75),step=(h-3)/floors,setback=3+Math.ceil(floors*.72)*step;
  const data={index:idx,style:styles[style].name,storeys:0,bays:0};
  const begin=bays;
  // Existing measured podium. All detail is in its solid, not the sidewalk.
  const podiumX=x+side*(cw/2-.153),podiumW=cd-2.22,shopN=Math.max(2,Math.round(podiumW/2.8)),shopW=podiumW/shopN;
  for(let u=0;u<shopN;u++){
   const center=z-podiumW/2+(u+.5)*shopW;
   quad(podiumX,center,.64,2.65,shopW-.03,side,style,5+(idx+u)%3);
  }
  retailDetails(idx,style,side,x,z,cw,podiumW,shopW,shopN);
  // Upper tower face. Original sub-floor divisions are reinterpreted as
  // taller commercial office floors; existing silhouette/roof remain intact.
  for(const [y0,y1,scale] of [[3.25,setback-.045,1],[setback+.12,h-.09,.82]]){
   if(y1-y0<1)continue;
   const face=x+side*(w*scale/2+.255),width=d*scale-1.05,cols=Math.max(2,Math.round(width/2.18)),bw=width/cols,n=Math.max(1,Math.round((y1-y0)/3.15)),floorH=(y1-y0)/n;
   data.storeys+=n;
   for(let f=0;f<n;f++){
    const floorY=y0+f*floorH;
    for(let c=0;c<cols;c++){
     const center=z-width/2+(c+.5)*bw;
     const random=noise(c,f,idx+style*8),variant=random>.84?2:random>.72?4:random>.48?1:random>.22?3:0;
     quad(face,center,floorY,floorY+floorH,bw-.006,side,style,variant);
    }
    // Thin relief mullions and continuous stone/metal spandrels follow the
    // original tower body. Every vertex remains inside its surveyed bounds.
    frame(face+side*.034,z,floorY+.046,width+.10,.092,.075,style,side,style===1?'metal':'stone');
   }
   for(let c=0;c<=cols;c++){
    const center=z-width/2+c*bw;
    frame(face+side*.052,center,(y0+y1)/2,style===1?.056:.11,y1-y0,.10,style,side,style===1?'metal':'stone');
   }
  }
  data.bays=bays-begin;data.retailLabel=retailNames[idx];sections.push(data);
 }
 const geo=new T.BufferGeometry();geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));geo.setAttribute('normal',new T.Float32BufferAttribute(normals,3));geo.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geo.setIndex(indices);geo.computeBoundingSphere();geo.computeBoundingBox();
 const facade=new T.Mesh(geo,material);facade.name='Downtown office windows and storefronts atlas';facade.receiveShadow=true;root.add(facade);
 const reliefGeo=mergeGeometries(relief,false);relief.forEach(g=>g.dispose());const trim=new T.Mesh(reliefGeo,trimMaterial);trim.name='Downtown continuous frame relief';trim.receiveShadow=true;root.add(trim);
 root.userData={sections,bays,retailFrontages:sections.length,triangles:indices.length/3+reliefGeo.index.count/3,textureBytes:atlas.color.byteLength*4,draws:2};
 let photo=null,currentTier=tier;
 function setTier(next){currentTier=next;material.map=photo?.map||base;material.roughnessMap=photo?.arm||arm;material.normalMap=next==='high'?(photo?.normal||normal):null;material.aoMap=next==='low'?null:(photo?.arm||arm);material.envMapIntensity=photo?.map?1.15:.7;material.needsUpdate=true;material.map.anisotropy=next==='high'?4:2}
 function setPhotoAtlas(atlas){if(atlas&&!photo){for(const t of [base,arm,normal])t.dispose();}else if(!atlas&&photo){for(const t of [base,arm,normal])t.needsUpdate=true;}photo=atlas;root.userData.photoAtlas=!!atlas;setTier(currentTier)}
 setTier(tier);
 return{root,stats:root.userData,setTier,setPhotoAtlas,dispose(){root.removeFromParent();geo.dispose();reliefGeo.dispose();material.dispose();trimMaterial.dispose();[base,arm,normal,emission].forEach(t=>t.dispose())}};
}
