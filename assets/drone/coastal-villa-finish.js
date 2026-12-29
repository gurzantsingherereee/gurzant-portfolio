// Original deterministic coastal architecture finish, generated locally. The
// design uses the existing built shell, exact rooms, deck levels and parcel;
// no new assets, leased property claim, structural footprint or collider.
import * as T from 'three';
const TAU=Math.PI*2, clamp=(v,a=0,b=1)=>Math.max(a,Math.min(b,v)),fract=n=>n-Math.floor(n);
const wave=(u,v,a,b,p=0)=>Math.sin(TAU*(a*u+b*v)+p);
const noise=(u,v)=>.42*wave(u,v,7,9,.7)+.31*wave(u,v,19,-13,2)+.18*wave(u,v,43,27,1.9)+.09*wave(u,v,61,-41,.3);
const grout=(u,n)=>Math.min(fract(u*n),1-fract(u*n));
function field(kind,u,v){
 const fine=noise(u,v),grain=.3*wave(u,v,3,1)+.25*wave(u,v,5,-2,.5)+.45*wave(u,v,14,8,1);
 if(kind==='stone'){
  const vein=Math.pow(Math.max(0,wave(u+.02*wave(u,v,1,3),v,2,3,.2)),14),h=.67+.033*fine-.075*vein+.016*grain;
  const n=clamp(.95+.018*grain+.02*fine-.032*vein);
  return{height:h,color:[n,n*.995,n*.975],rough:.69+.045*fine+.025*vein};
 }
 if(kind==='wood'){
  const bend=.018*wave(u,v,1,2)+.010*wave(u,v,2,1,2),g=wave(u+bend,v,24,1)+.42*wave(u+bend,v,53,-2,1.3),long=wave(u,v,3,0,.9);
  const pore=Math.pow(Math.max(0,-g*.7),4),warm=clamp(.82+.047*g+.055*long+.022*fine-.03*pore);
  return{height:.62+.021*g+.015*fine-.03*pore,color:[warm*.79,warm*.58,warm*.38],rough:.62+.035*g+.025*fine};
 }
 const count=kind==='mosaic'?8:2,edge=Math.min(grout(u,count),grout(v,count)),joint=1-clamp(edge/(kind==='mosaic'?.045:.018)),tile=.012*wave(u,v,5,5);
 if(kind==='mosaic'){
  const color=[.44,.66,.67].map(q=>q+tile+.023*fine);
  return{height:.75-.18*joint+.017*fine,color:color.map((v,i)=>v*(1-joint)+[.65,.67,.66][i]*joint),rough:.44+.28*joint+.04*fine};
 }
 const warm=clamp(.83+.023*grain+.022*fine+tile),color=[warm,warm*.985,warm*.945].map((v,i)=>v*(1-joint)+[.65,.64,.62][i]*joint);
 return{height:.68-.12*joint+.024*fine,color,rough:.86+.03*fine+.04*joint};
}
function data(bytes,n,srgb,name){
 const t=new T.DataTexture(bytes,n,n,T.RGBAFormat);t.name='AIR villa original '+name;t.colorSpace=srgb?T.SRGBColorSpace:T.NoColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t;
}
function textureSet(kind,n=256){
 const height=new Float32Array(n*n),a=new Uint8Array(n*n*4),norm=new Uint8Array(n*n*4),rough=new Uint8Array(n*n*4);
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){const i=y*n+x,j=i*4,f=field(kind,x/n,y/n);height[i]=f.height;for(let c=0;c<3;c++)a[j+c]=Math.round(clamp(f.color[c])*255);rough[j]=rough[j+1]=rough[j+2]=Math.round(clamp(f.rough)*255);a[j+3]=rough[j+3]=255;}
 const at=(x,y)=>height[(y+n)%n*n+(x+n)%n],strength=kind==='paver'||kind==='mosaic'?1.5:2.2;
 for(let y=0;y<n;y++)for(let x=0;x<n;x++){let nx=(at(x-1,y)-at(x+1,y))*strength,ny=(at(x,y-1)-at(x,y+1))*strength,nz=1,l=Math.hypot(nx,ny,nz);const j=(y*n+x)*4;norm[j]=Math.round((nx/l*.5+.5)*255);norm[j+1]=Math.round((ny/l*.5+.5)*255);norm[j+2]=Math.round((nz/l*.5+.5)*255);norm[j+3]=255;}
 return{map:data(a,n,true,kind+' albedo'),normalMap:data(norm,n,false,kind+' normal'),roughnessMap:data(rough,n,false,kind+' roughness')};
}
export function createVillaSurfaceTextures(){
 const stone=textureSet('stone'),wood=textureSet('wood',128),paver=textureSet('paver',256),mosaic=textureSet('mosaic',128),sets={stone,wood,paver,mosaic};
 return{...sets,textures:Object.values(sets).flatMap(v=>Object.values(v))};
}
export function villaMaterialMaps(set,normal=.32){return{...set,normalScale:new T.Vector2(normal,normal)};}
export function metreTile(material,metres){material.userData.villaTileMetres=metres;return material;}
export function projectVillaUV(g,metres){
 if(!(metres>0))return;const p=g.attributes.position,n=g.attributes.normal;if(!p||!n)return;
 const a=new Float32Array(p.count*2);
 for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i),nx=Math.abs(n.getX(i)),ny=Math.abs(n.getY(i)),nz=Math.abs(n.getZ(i));if(ny>=nx&&ny>=nz){a[i*2]=x/metres;a[i*2+1]=z/metres;}else if(nx>=nz){a[i*2]=z/metres;a[i*2+1]=y/metres;}else{a[i*2]=x/metres;a[i*2+1]=y/metres;}}
 g.setAttribute('uv',new T.BufferAttribute(a,2));
}
function bladeFan(seed){
 // Curved tapered ornamental grass leaves, rooted inside the existing beds.
 // Stable seed, no wind or per-frame allocations; true geometry and normals.
 let s=seed>>>0;const random=()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296;};
 const p=[],uv=[],ix=[];
 for(let i=0;i<10;i++){
  const a=random()*TAU,dx=Math.cos(a),dz=Math.sin(a),length=.18+random()*.24,lean=.12+random()*.19,w=.022+random()*.018,r=.025+random()*.06,x=dx*r,z=dz*r,k=p.length/3;
  for(let j=0;j<=3;j++){const t=j/3,v=lean*t*t,side=w*(1-t*.88);for(const d of [-1,1]){p.push(x+dx*v-d*dz*side,length*t*(1-.13*t),z+dz*v+d*dx*side);uv.push(.5+d*.5,t);}if(j){const a=k+(j-1)*2,b=k+j*2;ix.push(a,a+1,b,a+1,b+1,b);}}
 }
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();return g;
}

export function decorateVillaExterior({box,add,mat,levels,ivory,timber,charcoal,gold,warmStone,pavers,green,leaf,roofTop,upper,third,floor,pool}){
 // All fixtures are veneer/soffit/roof-edge treatments, no new physical mass.
 // Vertical reveal seams follow masonry widths rather than drawing through doors.
 let count=0;
 const detail=(...args)=>{count++;box(...args);};
 const bronze=mat('#655348',.40,.48),reveal=mat('#403b32',.87,.08);
 const foliage=mat('#637d39',.89,0,{side:T.DoubleSide});
 for(const l of levels){
  for(const [x,side] of [[l.a,-1],[l.b,1]])for(const zsign of [-1,1]){
   const z=zsign*(l.z-.35);
   // Recessed horizontal natural-stone joints, limited to the actual solid
   // 0.7m end columns; .004m beyond wall collider = veneer.
   for(let y=l.lo+.60;y<l.hi-.27;y+=.65)detail(x+side*.093,y,z,.006,.018,.64,reveal);
   // Warm timber corner trim, outside the glazed bays and central opening.
   for(let i=0;i<5;i++)detail(x+side*.093,(l.lo+l.hi)/2,z+(i-2)*.112,.006,l.hi-l.lo-.17,.065,timber);
  }
  // Side-wall masonry piers: narrow three-panel limestone rhythm. Existing
  // side glazing remains fully transparent between these exact solids.
  for(const zsign of [-1,1])for(const x of [l.a+.50,l.a+6.65,l.b-.50])
   for(let y=l.lo+.72;y<l.hi-.25;y+=.72)detail(x,y,zsign*(l.z+.093),.86,.016,.006,reveal);
 }
 // Crisp continuous 3-deck white edges and bronze recessed drip details.
 // All veneer bands are on existing actual slab outer faces (<=6mm).
 for(const [top,a,b,z,oldA,oldB,oldZ] of [
  [upper,-18.45,1,9.55,-16,-.65,8.8],
  [third,-17.55,-.10,9.30,-16,-.93,8.70],
  [roofTop-.10,-17.4,-2.42,8.85,-16,-3.5,8.08]
 ]){
  const cy=top-.17;
  for(const [x,s] of [[a,-1],[b,1]]){
   detail(x+s*.003,cy,0,.006,.10,z*2-.08,ivory);detail(x+s*.004,top-.245,0,.008,.035,z*2-.08,bronze);
  }
  for(const s of [-1,1]){
   detail((a+b)/2,cy,s*(z+.003),b-a-.08,.10,.006,ivory);detail((a+b)/2,top-.245,s*(z+.004),b-a-.08,.035,.008,bronze);
  }
  // Form warm soffit lamellae under the actual cantilever, never across a
  // walkable opening. The lamellae are 12 mm veneer below the existing slab.
  const soffit=top-.296;
  for(const [lo,hi] of [[a+.10,oldA-.11],[oldB+.11,b-.10]])if(hi-lo>.12){
   for(let x=lo+.07;x<hi;x+=.22)detail(x,soffit,0,.168,.012,z*2-.34,timber);
   detail((lo+hi)/2,soffit-.008,0,.028,.012,z*2-.42,gold);
  }
  for(const s of [-1,1])for(let z0=oldZ+.10;z0<z-.10;z0+=.20){
   detail((oldA+oldB)/2,soffit,s*z0,oldB-oldA-.22,.012,.145,timber);
  }
 }
 // Roof wall coping fits INSIDE the existing parapet height.
 for(const x of [-17.22,-2.6])detail(x,roofTop+.382,0,.144,.035,17.40,bronze);
 for(const z of [-8.67,8.67])detail(-9.91,roofTop+.382,z,14.46,.035,.144,bronze);
 // Gate pillar insets keep the existing entrance clearance and rooftop deck.
 for(const z of [-3.69,3.69]){
  const sz=Math.sign(z);
  detail(22.598,1.05,z,.006,1.40,.37,timber);
  detail(22.602,1.75,z,.008,.022,.34,bronze);
  detail(22.603,.44,z,.008,.028,.34,bronze);
  // Existing inner face is at 3.415m; stay on that physical face.
  detail(22.32,1.11,z-sz*.278,.37,1.12,.006,ivory);
 }
 for(const s of [-1,1]){
  // Pavement contrast bands only on top of existing solid planter/lawn beds.
  detail(10.1,.506,s*11.53,14.66,.012,.09,ivory);
  detail(10.1,.506,s*9.91,14.66,.012,.09,ivory);
  for(let i=0;i<20;i++){const x=3.02+i*.72,z=s*10.72+(i%2?-.36:.36),g=bladeFan((s>0?127:541)+i*17);add(g,i%3===0?leaf:foliage,x,.54,z,0,i*1.27,0);count++}
  // Shallow elongated ground cover on the bed interior only. No collision
  // addition or tall plant occlusion of garage approaches.
  for(const x of [4.7,9.2,13.7,16.1]){const g=new T.IcosahedronGeometry(.30,1);g.scale(1.15,.64,.92);add(g,green,x,.67,s*10.72,0,x*.5,0);count++}
 }
 // Thin bronze reveal inset at the existing pool coping, avoiding the
 // open centre terrace and preserving the recreational pool's solid boundary.
 for(const s of [-1,1])detail(pool.x,.625,pool.z+s*(pool.d/2-.15),pool.w-.12,.012,.012,bronze);
 detail(pool.x+pool.w/2-.15,.625,pool.z,.012,.012,pool.d-.12,bronze);
 return{decorativePieces:count,structuralChanges:0,source:'AIR original generated veneer, soffit and landscape detail'};
}

// Pure visual-only driveway crossfall repair. The physical ramp remains flat
// across its original 6.8m width, with exactly the original x slices and
// transport-deck collision array. Only the exposed paving follows high ground.
const drivewayHeight=(r,x)=>{const u=clamp((x-r.x0)/(r.x1-r.x0));return r.y0+(r.y1-r.y0)*u*u*(3-2*u)};
export function createVillaDrivewayVisual(r,site,segments){
 const pos=[],uv=[],ix=[],cols=16;
 function row(x,width,base){for(let j=0;j<=cols;j++){const z=(j/cols*2-1)*width;pos.push(x-site.x,base-site.y,z);uv.push(x/2,z/2)}}
 function connect(a,b){for(let j=0;j<cols;j++)ix.push(a+j,a+j+1,b+j,a+j+1,b+j+1,b+j);}
 for(let i=0;i<=segments;i++){const x=r.x0+(r.x1-r.x0)*i/segments,k=pos.length/3;row(x,r.half,drivewayHeight(r,x));if(i)connect(k-cols-1,k)}
 const deckVertexCount=pos.length/3;
 // A short, exact 4m-wide visual seam apron overlaps the *existing* ramp by
 // 4cm, and the already surveyed straight 0.7m lead to the approach. No new
 // reserved road width or physics surface. Its outer edge is never extended.
 const apronLength=.70,overlap=.04,rows=5;
 for(let i=0;i<=rows;i++){const x=r.x1-overlap+(apronLength+overlap)*i/rows,k=pos.length/3;row(x,2,drivewayHeight(r,x));if(i)connect(k-cols-1,k);}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(ix);g.computeVertexNormals();g.userData.drivewayVisual={deckVertexCount,cols,apronLength,overlap};return g;
}
export function conformVillaDrivewayVisual(g,r,site,analytic,rendered){
 const data=g.userData.drivewayVisual;if(!data)return null;const p=g.attributes.position;let maxLift=0,centerLift=0,clipped=0;
 const sample=(x,z)=>{const y=rendered?.(x,z);return Number.isFinite(y)?y:analytic(x,z)};
 const capY=z=>Math.max(r.y1+.004,sample(r.x1,site.z+z)+.025);
 const oldPathY=(x,z)=>{
  // Original first ribbon segment is straight and 0.7m long, two edge
  // samples at each surveyed row. Interpolate that actual old mesh surface
  // rather than letting a raised apron hide a different footprint.
  const start=r.x1,end=r.x1+data.apronLength,u=clamp((x-start)/(end-start)),v=clamp((z+2)/4);
  const a=analytic(start,site.z-2),b=analytic(start,site.z+2),c=analytic(end,site.z-2),d=analytic(end,site.z+2);
  return (v>=u?a*(1-v)+b*(v-u)+d*u:a*(1-u)+c*(u-v)+d*v)+.028;
 };
 for(let i=0;i<p.count;i++){
  const x=p.getX(i)+site.x,z=p.getZ(i),physical=drivewayHeight(r,x),ground=sample(x,site.z+z);
  const clearance=.004+.021*clamp(Math.abs(z)/.8);let y=Math.max(physical+.004,ground+clearance);
  if(i>=data.deckVertexCount){
   const u=clamp((x-r.x1)/data.apronLength),smooth=u*u*(3-2*u),old=oldPathY(x,z);
   if(x<r.x1)y=Math.max(physical+.012,ground+.033);
   else y=Math.max(ground+.033,old+.008,capY(z)*(1-smooth)+old*smooth+.006);
  }else{
   maxLift=Math.max(maxLift,y-physical);if(Math.abs(z)<1e-6)centerLift=Math.max(centerLift,y-physical);if(y-physical>.01)clipped++;
  }
  p.setY(i,y-site.y);
 }
 p.needsUpdate=true;g.computeVertexNormals();g.computeBoundingBox();g.computeBoundingSphere();return{maxLift,centerLift,clipped,vertices:p.count,triangles:g.index.count/3};
}

// Second owner-approved estate polish: original low-cost pinnate palm proxy
// and complete planting compositions constrained to the existing soil beds.
// No new structure, mass, road or collision shape is created.
export const VILLA_PLANTING_BOUNDS=Object.freeze({minX:2.675,maxX:17.525,minZ:9.845,maxZ:11.595});
function seeded(seed){let s=seed>>>0;return()=>{s=(Math.imul(s,1664525)+1013904223)>>>0;return s/4294967296}}
function coloredSurface(p,uv,c,ix){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(p,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));if(c)g.setAttribute('color',new T.Float32BufferAttribute(c,3));g.setIndex(ix);g.computeVertexNormals();g.computeBoundingSphere();return g}
export function createVillaProxyPalm(seed=973){
 const rand=seeded(seed),segments=10,sides=8,pt=[],tu=[],ti=[];
 // Silhouette and physical height are pinned to the existing 3.2m trunk.
 // Slight inward taper and buttress ring only, centre never moves outside
 // the original 0.34m trunk collider.
 for(let j=0;j<=segments;j++){const t=j/segments,y=3.20*t,r=.153-.061*t+(j%2?.006:0),x=.012*Math.sin(Math.PI*t),z=.008*Math.sin(Math.PI*t);for(let k=0;k<sides;k++){const a=k/sides*TAU;pt.push(x+r*Math.cos(a),y,z+r*Math.sin(a));tu.push(k/sides,t*5);if(j){const b=(j-1)*sides+k,n=(j-1)*sides+(k+1)%sides;ti.push(b,b+sides,n,n,b+sides,n+sides)}}}
 const trunk=coloredSurface(pt,tu,null,ti);
 const p=[],uv=[],c=[],ix=[],base=rand()*TAU;
 function blade(points,tone){const k=p.length/3;for(let i=0;i<points.length;i++){p.push(...points[i]);uv.push(i===0?0:i===3?1:.5,i===1?0:i===2?1:.5);const v= i===1?1.06:i===2?.82:1;c.push(tone[0]*v,tone[1]*v,tone[2]*v)}
  ix.push(k,k+1,k+3,k+1,k+2,k+3)}
 for(let i=0;i<8;i++){
  const a=base+i*TAU/8+(rand()-.5)*.17,dx=Math.cos(a),dz=Math.sin(a),sx=-dz,sz=dx,len=1.27+rand()*.31,lift=.32+rand()*.18,drop=.28+rand()*.17;
  const line=t=>[dx*len*t,3.16+lift*Math.sin(Math.PI*t)-drop*t*t,dz*len*t];
  // Slim rachis as a connected row; no sphere approximations.
  for(let j=0;j<7;j++){const a=line(j/7),b=line((j+1)/7),w=.018*(1-j/8);blade([[a[0]-sx*w,a[1],a[2]-sz*w],[a[0]+sx*w,a[1],a[2]+sz*w],[b[0]+sx*w,b[1],b[2]+sz*w],[b[0]-sx*w,b[1],b[2]-sz*w]],[.22,.36,.066]);}
  for(let j=0;j<10;j++){const t=.10+j*.082,r=line(t),spread=(.13+.25*Math.sin(Math.PI*t))*(1-.28*t),tail=.15+.12*rand(),w=.040+.013*rand(),tone=[.08+rand()*.035,.245+rand()*.095,.045+rand()*.034];
   for(const s of [-1,1]){const leafEnd=[r[0]+dx*tail+sx*spread*s,r[1]-.095-.12*t,r[2]+dz*tail+sz*spread*s],mid=[r[0]+(leafEnd[0]-r[0])*.45,r[1]+(leafEnd[1]-r[1])*.45+.024,r[2]+(leafEnd[2]-r[2])*.45];blade([r,[mid[0]-dx*w,mid[1],mid[2]-dz*w],leafEnd,[mid[0]+dx*w,mid[1]-.018,mid[2]+dz*w]],tone)}
  }
 }
 return{trunk,fronds:coloredSurface(p,uv,c,ix)}
}
function ornamentalRosette(seed,radius,height,kind='leaf'){
 const r=seeded(seed),p=[],uv=[],c=[],ix=[],count=kind==='flower'?10:12;
 const push=(verts,color)=>{const k=p.length/3;for(let i=0;i<verts.length;i++){p.push(...verts[i]);uv.push(i/Math.max(1,verts.length-1),i%2);c.push(...color)}ix.push(k,k+1,k+2,k,k+2,k+3)};
 for(let i=0;i<count;i++){const a=i*TAU/count+r()*.3,dx=Math.cos(a),dz=Math.sin(a),sx=-dz,sz=dx,l=radius*(.68+r()*.32),h=height*(.75+r()*.25),w=l*.25;const col=[.06+r()*.06,.23+r()*.13,.055+r()*.045];
  push([[0,0,0],[dx*l*.51+sx*w,h*.74,dz*l*.51+sz*w],[dx*l,h,dz*l],[dx*l*.51-sx*w,h*.74,dz*l*.51-sz*w]],col);
  if(kind==='flower'&&i%2===0){const stemx=dx*l*.60,stemz=dz*l*.60,sy=h*1.02,sr=.050+r()*.018;for(let j=0;j<5;j++){const a=j*TAU/5,px=Math.cos(a)*sr,pz=Math.sin(a)*sr,tx=-Math.sin(a)*sr*.44,tz=Math.cos(a)*sr*.44;const cc=i%4===0?[.86,.75,.52]:[.73,.47,.13];push([[stemx,sy,stemz],[stemx+px*.7+tx,sy+.02,stemz+pz*.7+tz],[stemx+px,sy+.052,stemz+pz],[stemx+px*.7-tx,sy+.02,stemz+pz*.7-tz]],cc)}}
 }
 return coloredSurface(p,uv,c,ix)
}
export function decorateVillaEstateUpgrade({box,add,mat,levels,timber,ivory,warmStone,charcoal,gold,roofTop,upper,third,floor,pool}){
 let pieces=0,plantBatches=0;
 const strip=(...args)=>{pieces++;box(...args)};
 const shade=mat('#333d38',.86,.08),bronze=mat('#735844',.40,.56),soil=mat('#5f5142',.97,0),plant=mat('#e3ebcd',.91,0,{vertexColors:true,side:T.DoubleSide});
 // Delineate the original roof with thin paver joints and light limestone
 // coping: aerial detail is flush with the actual roof walk level.
 for(let x=-16.96;x<-2.85;x+=1.4)strip(x,roofTop+.004,0,.014,.008,16.82,shade);
 for(let z=-8.30;z<=8.31;z+=1.4)strip(-9.88,roofTop+.005,z,14.1,.010,.014,shade);
 for(const x of [-17.10,-2.72])strip(x,roofTop+.24,0,.022,.022,17.10,gold);
 // Exterior pier-like bronze and timber bands appear as a designed continuous
 // vertical rhythm. Only existing solid 0.70m corner masonry, not glazing.
 for(const l of levels){
  for(const [x,s] of [[l.a,-1],[l.b,1]])for(const q of [-1,1]){
   const z=q*(l.z-.35);strip(x+s*.103,(l.lo+l.hi)/2,z,.014,l.hi-l.lo-.19,.36,timber);
   strip(x+s*.112,(l.lo+l.hi)/2,z+q*.19,.013,l.hi-l.lo-.21,.023,bronze);
   strip(x+s*.112,(l.lo+l.hi)/2,z-q*.19,.013,l.hi-l.lo-.21,.023,bronze)
  }
  // Accented limestone band within the actual solid doorway lintel height.
  // Leaves the entire 4.10m opening and movement clearance unchanged.
  for(const [x,s] of [[l.a,-1],[l.b,1]]){strip(x+s*.094,l.hi-.12,0,.008,.16,3.96,warmStone);strip(x+s*.102,l.hi-.214,0,.012,.022,3.93,bronze)}
 }
 // Gatehouse faceted timber front/bronze side face and thin black plinth,
 // veneer only on the existing 3.15x2.7x2.44m gatehouse envelope.
 for(let i=0;i<12;i++){const x=18.65+i*.245;strip(x,1.48,9.221,.152,1.95,.016,timber)}
 strip(20.12,.12,9.218,3.05,.15,.012,charcoal);strip(20.12,2.49,9.217,3.05,.04,.014,bronze);
 for(const z of [-3.69,3.69]){strip(22.609,1.12,z,.008,.98,.12,bronze);strip(22.614,1.68,z,.007,.025,.38,gold);strip(22.614,.51,z,.007,.025,.38,gold)}
 // Both existing raised beds become a coherent, designed garden. Shallow
 // earthen finish and roots inside the beds, no volume in parking / apron.
 for(const s of [-1,1]){
  strip(10.1,.529,s*10.72,14.50,.014,1.51,soil);
  // A kerb-aligned light strip remains exactly inside the stone retaining bed,
  // no light-source draw call or obstruction on central vehicle pavement.
  strip(10.1,.423,s*9.851,14.46,.028,.009,gold);
  for(let i=0;i<20;i++){const x=3.05+i*.74,z=s*10.72+(i%2?.28:-.28),radius=.23+i%3*.035,h=.20+i%5*.036;const g=ornamentalRosette(3127+i*133+(s>0?2431:0),radius,h,i%3===0?'flower':'leaf');add(g,plant,x,.54,z,0,i*1.17,0);plantBatches++;pieces++}
  // Tapered inset stone panels visually cap the actual existing raised bed.
  for(let i=0;i<11;i++){const x=3.70+i*1.27;strip(x,.334,s*9.851,.015,.30,.010,bronze)}
 }
 // Fine metallic waterline band within the actual pool wall thickness only;
 // deck / shore ramp and original water surface stay intact.
 for(const s of [-1,1])strip(pool.x,.595,pool.z+s*(pool.d/2-.30),pool.w-.49,.025,.012,bronze);
 strip(pool.x+pool.w/2-.30,.595,pool.z,.012,.025,pool.d-.60,bronze);
 return{decorativePieces:pieces,plantClumps:plantBatches,structuralChanges:0,plantingBounds:VILLA_PLANTING_BOUNDS}
}
