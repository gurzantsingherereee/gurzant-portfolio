// Original fictional coastal villa furnishings. Preserve exact original solid
// envelopes and the room/door/stair graph. All texture bytes authored locally;
// campaign images are shared, immutable, already-cleared portfolio textures.
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {fitMedia,mediaAspect} from './campaign-media.js';

const SIZE=128,TAU=Math.PI*2;
const hash=(x,y)=>{const n=Math.sin(x*127.1+y*311.7)*43758.5453;return n-Math.floor(n)};
const clamp=v=>Math.max(0,Math.min(255,Math.round(v)));
function texture(kind){
 const data=new Uint8Array(SIZE*SIZE*4);
 for(let y=0;y<SIZE;y++)for(let x=0;x<SIZE;x++){
  const u=x/SIZE,v=y/SIZE,k=(y*SIZE+x)*4,n=hash(x,y)-.5;
  let r,g,b;
  if(kind==='marble'){
   // Fine, intertwined gray/tan veins on restrained honed ivory stone.
   const phase=TAU*(2*u+v)+.58*Math.sin(TAU*v)+.18*Math.sin(TAU*(u*3-v*4));
   const vein=Math.pow(Math.max(0,1-Math.abs(Math.sin(phase))*4),2),fine=Math.pow(Math.max(0,1-Math.abs(Math.sin(phase*2+Math.sin(TAU*(u-v))))*8),3);
   const cloud=2.6*Math.sin(TAU*(u-v))*Math.cos(TAU*v*2)+n*5;
   const base=234+cloud-22*vein-7*fine;r=base+5;g=base+2;b=base-3;
   // Tile line occupies less than one texel at repeat; no cartoon black grid.
   if(x===0||y===0){r-=11;g-=10;b-=8;}
  }else if(kind==='oak'){
   const grain=Math.sin(TAU*(10*u+.28*Math.sin(TAU*v*2)))+Math.sin(TAU*(21*u+.14*Math.sin(TAU*v)))*.37;
   const seam=x===0||x===64?12:0,base=179+grain*8+n*6-seam;r=base+9;g=base*.83;b=base*.64;
  }else if(kind==='linen'){
   const weave=(x%2===0?2:-2)+(y%2===0?2:-2)+n*4;r=235+weave;g=231+weave;b=222+weave;
  }else{
   // Original, abstract Indo-coastal handloom motif with fine woven lines.
   const a=Math.abs((u*5)%1-.5),d=Math.abs((v*5)%1-.5),diamond=a+d,border=u<.045||u>.955||v<.045||v>.955,smallBorder=u<.075||u>.925||v<.075||v>.925;
   const accent=Math.abs(diamond-.35)<.035||Math.abs(diamond-.19)<.022;
   [r,g,b]=border?[124,113,90]:smallBorder?[217,208,185]:accent?[141,130,102]:[221,216,200];
   r+=n*10;g+=n*10;b+=n*10;
  }
  data[k]=clamp(r);data[k+1]=clamp(g);data[k+2]=clamp(b);data[k+3]=255;
 }
 const t=new T.DataTexture(data,SIZE,SIZE);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.minFilter=T.LinearMipmapLinearFilter;t.magFilter=T.LinearFilter;t.generateMipmaps=true;t.anisotropy=4;t.needsUpdate=true;return t;
}

export function createCoastalVillaInterior({root,site,lite,mat,solid,ownerTextures,geometries,meshList,textures=new Map(),floor=.12,upper=3.47,third=6.82,stairs=[]}){
 const owner=new T.Group();owner.name='Mansion interior · original furnished rooms';owner.visible=false;root.add(owner);
 const batches=new Map(),artIds=[],artMounts=[],parts={furniture:0,floor:0,art:0,decor:0};
 const marble=texture('marble'),oak=texture('oak'),linen=texture('linen'),rugTex=texture('rug');ownerTextures.push(marble,oak,linen,rugTex);
 const marbleM=mat('#ffffff',.42,0,{map:marble,bumpMap:marble,bumpScale:.003}),oakM=mat('#ffffff',.58,0,{map:oak,bumpMap:oak,bumpScale:.002});
 const fabric=mat('#f4efe7',.93,0,{map:linen,bumpMap:linen,bumpScale:.003}),ocean=mat('#69827d',.87,0,{map:linen,bumpMap:linen,bumpScale:.003}),sand=mat('#cbbca7',.88,0,{map:linen,bumpMap:linen,bumpScale:.002}),clay=mat('#ae765c',.90,0,{map:linen}),rugMaterial=mat('#ffffff',.95,0,{map:rugTex,bumpMap:rugTex,bumpScale:.004});
 const frame=mat('#33332e',.42,.18),brass=mat('#b49a6b',.29,.66),dark=mat('#2d3838',.43,.13),stone=mat('#e5dece',.58,0),lightStrip=mat('#fff2d3',.44,0,{emissive:'#ffdeb0',emissiveIntensity:.73}),green=mat('#71866b',.85,0),white=mat('#f0ece2',.69),screenBlack=mat('#182225',.27,.20);
 function emit(g,m,x,y,z,rx=0,ry=0,rz=0,kind='decor'){const transform=new T.Object3D();transform.position.set(x,y,z);transform.rotation.set(rx,ry,rz);transform.updateMatrix();const q=g.index?g.toNonIndexed():g.clone();g.dispose();q.applyMatrix4(transform.matrix);if(!batches.has(m))batches.set(m,[]);batches.get(m).push(q);parts[kind]++;}
 function bx(x,y,z,w,h,d,m,kind='decor'){emit(new T.BoxGeometry(w,h,d),m,x,y,z,0,0,0,kind)}
 function round(x,y,z,w,h,d,m,r=.06,rx=0,ry=0,rz=0,kind='furniture'){const radius=Math.min(r,w*.40,h*.40,d*.40);emit(lite&&radius<.022?new T.BoxGeometry(w,h,d):new RoundedBoxGeometry(w,h,d,lite?1:2,radius),m,x,y,z,rx,ry,rz,kind)}
 function cyl(x,y,z,rt,rb,h,m,rx=0,ry=0,rz=0,n=lite?12:18){emit(new T.CylinderGeometry(rt,rb,h,n),m,x,y,z,rx,ry,rz)}
 function surf(x0,x1,z0,z1,y,m,{uvMetres=1,kind='floor'}={}){if(x1-x0<.02||z1-z0<.02)return;const g=new T.PlaneGeometry(x1-x0,z1-z0),uv=g.attributes.uv;for(let k=0;k<uv.count;k++){uv.setX(k,(x0+(x1-x0)*uv.getX(k))/uvMetres);uv.setY(k,(z0+(z1-z0)*uv.getY(k))/uvMetres)}emit(g,m,(x0+x1)/2,y,(z0+z1)/2,-Math.PI/2,0,0,kind)}
 function splitFloor(x0,x1,z0,z1,y,m,well=null){const top=y+.005;if(!well){surf(x0,x1,z0,z1,top,m);return;}const a=Math.max(x0,Math.min(well.x0,well.x1)),b=Math.min(x1,Math.max(well.x0,well.x1)),c=Math.max(z0,well.z0),d=Math.min(z1,well.z1);
  if(a>=b||c>=d){surf(x0,x1,z0,z1,top,m);return}surf(x0,x1,z0,c,top,m);surf(x0,x1,d,z1,top,m);surf(x0,a,c,d,top,m);surf(b,x1,c,d,top,m);
 }
 // No finish plane over the two measured stairwells. No additional collision
 // thickness or grade change: finishes lie 5mm above original walk floor.
 for(const [y,a,b,z,well] of [[floor,-15.87,-.77,8.65,null],[upper,-15.87,-1.04,8.55,stairs[0]],[third,-15.87,-3.62,7.93,stairs[1]]]){
  splitFloor(a,b,-2.87,2.87,y,marbleM,well);
  splitFloor(a,b,-z,-3.13,y,y===floor?marbleM:oakM,well);
  splitFloor(a,b,3.13,z,y,y===floor?marbleM:oakM,well);
  // Small inset border lines parallel to the central route, not barriers.
  for(const z0 of [-2.61,2.61])surf(a+.16,b-.16,z0-.018,z0+.018,y+.008,brass,{kind:'decor'});
 }
 function rug(x,z,y,w,d,m=rugMaterial){const g=new T.PlaneGeometry(w,d);emit(g,m,x,y+.017,z,-Math.PI/2,0,0,'floor')}
 function sofa(x,z,y,id){
  // Exact Phase 4 collision boxes: base, back, arms.
  solid(x,y+.27,z,3.5,.52,1.13,id);solid(x,y+.72,z-.49,3.5,.55,.20,id+'-back');for(const a of [-1,1])solid(x+a*1.62,y+.55,z,.22,.51,1.12,id+'-arm-'+a);
  round(x,y+.24,z,3.47,.42,1.10,sand,.11);round(x,y+.10,z,3.24,.14,.97,oakM,.045);
  round(x,y+.72,z-.49,3.46,.54,.19,fabric,.065);
  for(let i=-1;i<=1;i++){const xx=x+i*.98;round(xx,y+.48,z+.055,.94,.21,.82,fabric,.095);round(xx,y+.78,z-.345,.96,.48,.24,fabric,.07,-.12);}
  for(const a of [-1,1]){round(x+a*1.62,y+.55,z,.22,.51,1.09,fabric,.065);round(x+a*.95,y+.80,z-.13,.39,.37,.18,a<0?ocean:clay,.06,0,0,a*.14);}
  for(const a of [-1,1])for(const b of [-1,1])cyl(x+a*1.42,y+.065,z+b*.43,.035,.029,.13,brass);
 }
 function table(x,z,y,id,w=2,d=.95,marbleTop=true){
  solid(x,y+.77,z,w,.10,d,id);
  round(x,y+.77,z,w,.10,d,marbleTop?marbleM:oakM,.045);round(x,y+.69,z,w-.13,.10,d-.11,oakM,.025);
  for(const a of [-1,1])for(const b of [-1,1])cyl(x+a*(w/2-.10),y+.36,z+b*(d/2-.10),.033,.026,.70,brass,0,0,a*.045);
 }
 function book(x,y,z,w=.30,depth=.20,m=ocean){round(x,y,z,w,.036,depth,m,.010);bx(x,y-.007,z+.002,w*.94,.018,depth*.90,white)}
 function bowl(x,y,z,r,m){cyl(x,y,z,r,r*.56,.15,m);cyl(x,y+.075,z,r*.87,r*.78,.012,dark)}
 function bed(x,z,y,id){
  solid(x,y+.26,z,2.02,.50,2.28,id);solid(x,y+.89,z+1.07,2.03,.90,.12,id+'-headboard');
  round(x,y+.26,z,2.02,.50,2.28,oakM,.07);round(x,y+.56,z,1.94,.19,2.18,fabric,.095);round(x,y+.66,z-.25,1.94,.17,1.58,fabric,.065);
  round(x,y+.75,z-.69,1.94,.17,.67,ocean,.042);round(x,y+.89,z+1.07,2.03,.90,.12,oakM,.045);
  for(let i=-2;i<=2;i++)round(x+i*.35,y+.93,z+.995,.31,.72,.055,sand,.018);
  for(const a of [-1,1]){round(x+a*.44,y+.74,z+.73,.78,.20,.51,fabric,.09,0,0,a*.08);round(x+a*.40,y+.84,z+.51,.45,.18,.33,sand,.075,0,0,-a*.07);}
 }
 function art(id,x,y,z,w,h,ry,frameDepth=.038){
  const source=textures.get(id);if(!source?.isTexture)return;const size=fitMedia(w-.12,h-.12,mediaAspect(id)),normal=new T.Vector3(Math.sin(ry),0,Math.cos(ry));const backG=new T.BoxGeometry(w,h,frameDepth);emit(backG,frame,x,y,z,0,ry,0,'art');
  const m=new T.MeshBasicMaterial({map:source,toneMapped:false,fog:true}); // shared map; mesh material alone is owned below.
  const g=new T.PlaneGeometry(size.w,size.h),face=new T.Mesh(g,m);face.position.set(x+normal.x*(frameDepth/2+.005),y,z+normal.z*(frameDepth/2+.005));face.rotation.y=ry;face.name='Mansion actual portfolio artwork · '+id;face.userData.campaignId=id;face.userData.sourceAspect=mediaAspect(id);owner.add(face);geometries.push(g);artIds.push(id);artMounts.push(face);parts.art++;
 }
 // Same lounge / display solidity, now real upholstery, coffee books,
 // honed marble, brushed metal and source campaign art.
 sofa(-12.7,-6.30,floor,'ground-lounge');table(-13.1,-4.75,floor,'living-table',1.78,.72);rug(-13.0,-5.27,floor,3.9,2.82);
 book(-13.35,floor+.846,-4.76,.40,.29,ocean);book(-13.34,floor+.884,-4.78,.32,.24,clay);bowl(-12.70,floor+.88,-4.74,.15,stone);
 solid(-14.8,floor+.88,-6.25,.15,1.77,2.5,'lounge-display');round(-14.8,floor+.88,-6.25,.15,1.77,2.5,dark,.045);
 art('haldirams',-14.713,floor+1.04,-6.25,2.32,1.35,Math.PI/2,.016);
 // Real existing kitchen island/counter, six upholstered dining chairs,
 // stone countertop, cabinetry and original simple ceramic serviceware.
 table(-3.6,5.19,floor,'dining-table',2.72,1.08);rug(-3.60,5.20,floor,3.64,2.84);
 for(const d of [-1,1])for(const x of [-4.75,-3.6,-2.45]){
  solid(x,floor+.45,5.19+d*.95,.55,.42,.59,'dining-chair-'+d+'-'+x);
  round(x,floor+.45,5.19+d*.95,.55,.22,.59,sand,.065);
  round(x,floor+.78,5.19+d*1.15,.57,.52,.12,fabric,.041);
  for(const a of [-1,1])for(const b of [-1,1])cyl(x+a*.19,floor+.20,5.19+d*.95+b*.19,.028,.021,.40,brass);
 }
 for(const x of [-4.58,-3.6,-2.62]){for(const d of [-1,1])cyl(x,floor+.833,5.19+d*.29,.14,.13,.021,white);}
 bowl(-3.6,floor+.91,5.19,.19,ocean);
 solid(-4.10,floor+.48,8.17,5.35,.95,.77,'kitchen-counter');round(-4.10,floor+.48,8.17,5.35,.95,.77,oakM,.035);round(-4.10,floor+.99,8.17,5.41,.10,.83,marbleM,.026);
 for(let i=0;i<6;i++){const x=-6.25+i*.86;round(x,floor+.43,7.78,.79,.77,.046,i%2?oakM:stone,.02);bx(x,floor+.69,7.75,.27,.035,.035,brass);}
 round(-2.45,floor+1.053,8.15,.80,.032,.56,screenBlack,.025);
 for(const x of [-2.65,-2.25])for(const z of [8.01,8.29])cyl(x,floor+1.078,z,.085,.081,.015,frame);
 round(-5.56,floor+1.054,8.15,.84,.034,.55,brass,.025);round(-5.56,floor+1.067,8.15,.72,.012,.44,screenBlack,.02);
 emit(new T.TorusGeometry(.13,.023,8,lite?12:18,Math.PI),brass,-5.56,floor+1.235,8.27,0,0,0);cyl(-5.69,floor+1.155,8.27,.024,.024,.21,brass);
 for(const x of [-4.3,-4.0])cyl(x,floor+1.15,8.25,.095,.09,.22,white);
 // Existing studio desk and display. Original, locally authored design
 // objects only; the screen and wall frames show actual portfolio media.
 table(-4.2,-5.70,floor,'studio-desk',2.28,.82,false);
 round(-4.2,floor+1.28,-5.95,1.10,.66,.07,screenBlack,.026);bx(-4.2,floor+.96,-5.95,.055,.26,.055,brass);round(-4.2,floor+.837,-5.91,.30,.035,.18,brass,.016);
 art('bestor',-4.2,floor+1.28,-5.90,1.02,.60,0,.012);
 round(-4.22,floor+.835,-5.54,.64,.024,.21,dark,.012);
 for(let i=0;i<(lite?8:12);i++)bx(-4.49+i*.047,floor+.85,-5.54,.033,.011,.155,stone);
 round(-3.75,floor+.841,-5.55,.12,.045,.17,stone,.025);book(-4.92,floor+.846,-5.63,.38,.25,clay);
 // Thin flush wall frames: their faces are mounted just in front of the
 // existing partition at z=-3; all clear of the doorway spans.
 art('newatoms',-8.35,floor+1.76,-3.12,1.42,1.12,Math.PI,.024);
 art('khoob',-6.63,floor+1.76,-3.12,1.16,1.12,Math.PI,.024);
 art('havells',-7.8,floor+1.72,3.12,1.72,1.18,0,.024);
 // Repeated bedroom envelope across middle and penthouse levels; wood
 // floors, restrained teal throws, woven rug detail, clean bronze trim.
 sofa(-7.65,-1.85,upper,'middle-sofa');table(-3.4,-1.83,upper,'middle-table',1.37,.65);rug(-6.95,-1.80,upper,3.8,1.70);
 for(const s of [-1,1]){
  bed(-3.65,s*6.25,upper,'middle-front-bedroom-'+s);bed(-14.35,s*4.22,upper,'middle-rear-bedroom-'+s);
  bed(-6.2,s*6.03,third,'penthouse-bedroom-'+s);
  solid(-5.0,third+1.05,s*7.77,2.05,2.1,.36,'penthouse-wardrobe-'+s);round(-5.0,third+1.05,s*7.77,2.05,2.1,.36,oakM,.03);
  for(const x of [-5.48,-4.52]){round(x,third+1.07,s*7.575,.86,1.90,.034,stone,.015);bx(x,third+.99,s*7.55,.045,.26,.035,brass);}
  // Rug placements deliberately remain outside stairwell ranges.
  rug(-3.65,s*6.27,upper,2.62,2.78);if(s<0)rug(-14.35,s*4.24,upper,2.48,2.65);else rug(-14.65,s*4.24,upper,1.80,2.55);
  if(s>0)rug(-6.2,s*6.03,third,2.56,2.82);else rug(-4.60,s*6.03,third,1.00,1.54);
 }
 sofa(-12.1,1.90,third,'penthouse-sofa');table(-10.1,2.0,third,'penthouse-table',1.43,.68);rug(-11.7,1.85,third,3.75,1.66);
 book(-10.27,third+.846,2.02,.31,.23,ocean);bowl(-9.79,third+.88,2.03,.14,stone);
 art('28-black',-7.25,upper+1.75,-2.88,1.58,.95,0,.024);
 art('studies',-7.85,third+1.70,2.88,1.64,.94,Math.PI,.024);
 // Wall-mounted slats & a small recessed luminous strip on solid wall spans.
 for(const y of [floor,upper,third])for(const z of [-2.895,2.895]){
  for(let i=0;i<6;i++)bx(-9.65+i*.11,y+1.5,z,.053,2.44,.025,oakM);
  bx(-9.32,y+2.76,z,.84,.035,.025,lightStrip);
 }
 // Subtle bedroom wall art cannot extend into the unbound doorway spans;
 // no invented paintings or photographs, only abstract original textile.
 const weaveArt=new T.MeshBasicMaterial({map:rugTex,toneMapped:true,fog:true});
 for(const y of [upper,third]){
  const g=new T.PlaneGeometry(.72,.96);emit(g,weaveArt,-9.108,y+1.75,-7.55,0,-Math.PI/2,0,'art');
 }
 for(const [m,gs] of batches){const merged=mergeGeometries(gs);gs.forEach(q=>q.dispose());if(!merged)throw Error('Mansion interior geometry merge failed');const o=new T.Mesh(merged,m);o.name='Mansion interior batched '+m.uuid.slice(0,8);o.castShadow=!lite&&!m.transparent;o.receiveShadow=!lite;owner.add(o);geometries.push(merged);meshList.push(o);}
 const stats=()=>({batches:batches.size,draws:owner.children.length,triangles:owner.children.reduce((n,o)=>n+(o.geometry.index?o.geometry.index.count:o.geometry.attributes.position.count)/3,0),parts:{...parts},originalTextureBytes:SIZE*SIZE*4*4});
 const point=(id,type,name,x,z,y,target,assetId=null)=>({id,type,name,x:site.x+x,y:site.y+y+.025,z:site.z+z,standing:{x:site.x+x,y:site.y+y+.025,z:site.z+z},target:{x:site.x+target[0],y:site.y+target[1],z:site.z+target[2]},assetId});
 const interactionPoints=[
  point('villa-lounge-art','villa-art','Living room campaign display',-13.2,-7.62,floor,[-14.713,floor+1.04,-6.25],'haldirams'),
  point('villa-studio-desk','villa-desk','Creative studio desk',-4.20,-4.50,floor,[-4.2,floor+1.28,-5.90],'bestor'),
  point('villa-lounge-sofa','villa-seat','Lounge seating',-10.30,-6.30,floor,[-12.7,floor+.55,-6.3])
 ];
 let accentLights=true;
 return{group:owner,artIds:[...new Set(artIds)],artMounts,interactionPoints,stats,setAccentLighting(enabled){accentLights=!!enabled;lightStrip.emissiveIntensity=accentLights?.73:0;return accentLights},get accentLighting(){return accentLights},update(p,tier){const d=Math.hypot(p.x-site.x,p.z-site.z),height=p.y-site.y;owner.visible=d<(tier==='low'?43:tier==='medium'?60:85)&&height<19&&height>-3;},dispose(){artMounts.forEach(m=>m.material.dispose());weaveArt.dispose();owner.removeFromParent();}};
}
