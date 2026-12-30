// Original, deterministic wheat and paddy crops for AIR Harvest fields.
// The artwork is procedurally rasterized from individually authored stalk,
// blade, grain and awn shapes. No external images, plant models or branding.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
export const HARVEST_CROP_BUDGETS=Object.freeze({low:{clusters:1150,near:0},medium:{clusters:1700,near:120},high:{clusters:2450,near:220}});
const quality=t=>HARVEST_CROP_BUDGETS[t]?t:'low';
const clamp=v=>Math.max(0,Math.min(1,v));
const rng=seed=>{let s=seed|0;return()=>{s=(Math.imul(s,1664525)+1013904223)|0;return(s>>>0)/4294967296}};
const mix=(a,b,t)=>a+(b-a)*t;
const lerpColor=(a,b,t)=>a.map((v,i)=>Math.round(mix(v,b[i],t)));
const W=320,H=384;
const palette={
 green:{dark:[19,53,15],leaf:[42,104,22],light:[82,140,40],stem:[69,112,27],grain:[92,148,45],awn:[137,163,73]},
 gold:{dark:[74,60,25],leaf:[150,111,45],light:[213,177,86],stem:[190,146,62],grain:[211,174,77],awn:[235,197,111]},
 paddy:{dark:[23,55,27],leaf:[58,120,48],light:[116,161,61],stem:[110,141,55],grain:[128,155,67],awn:[169,182,93]}
};
// CPU software rasterizer with sub-pixel edge coverage. Transparent pixels
// carry a compatible leaf colour, avoiding black mip/fringe halos.
function cropArtwork(kind,seed){
 const p=palette[kind],random=rng(seed),bytes=new Uint8Array(W*H*4);
 for(let k=0;k<bytes.length;k+=4){bytes[k]=p.dark[0];bytes[k+1]=p.dark[1];bytes[k+2]=p.dark[2];}
 function put(x,y,c,a=1){if(x<0||x>=W||y<0||y>=H||a<=0)return;const k=(y*W+x)*4,b=bytes[k+3]/255,o=a+b*(1-a);for(let i=0;i<3;i++)bytes[k+i]=Math.round((c[i]*a+bytes[k+i]*b*(1-a))/Math.max(.0001,o));bytes[k+3]=Math.round(o*255)}
 function line(a,b,r,c){const x0=Math.max(0,Math.floor(Math.min(a[0],b[0])-r-1)),x1=Math.min(W-1,Math.ceil(Math.max(a[0],b[0])+r+1)),y0=Math.max(0,Math.floor(Math.min(a[1],b[1])-r-1)),y1=Math.min(H-1,Math.ceil(Math.max(a[1],b[1])+r+1)),dx=b[0]-a[0],dy=b[1]-a[1],l=dx*dx+dy*dy||1;
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){const t=clamp(((x+.5-a[0])*dx+(y+.5-a[1])*dy)/l),dist=Math.hypot(x+.5-a[0]-dx*t,y+.5-a[1]-dy*t);put(x,y,c,clamp(r+.66-dist));}
 }
 function oval(cx,cy,rx,ry,angle,c){const n=Math.ceil(Math.max(rx,ry)+1),s=Math.sin(angle),co=Math.cos(angle);for(let y=Math.max(0,Math.floor(cy-n));y<=Math.min(H-1,Math.ceil(cy+n));y++)for(let x=Math.max(0,Math.floor(cx-n));x<=Math.min(W-1,Math.ceil(cx+n));x++){const xx=(x+.5-cx)*co+(y+.5-cy)*s,yy=-(x+.5-cx)*s+(y+.5-cy)*co,d=Math.hypot(xx/rx,yy/ry);put(x,y,c,clamp((1-d)*Math.min(rx,ry)+.6));}}
 function leaf(a,b,c,width,color){let last=a;for(let i=1;i<=22;i++){const t=i/22,u=1-t,now=[a[0]*u*u+2*b[0]*t*u+c[0]*t*t,a[1]*u*u+2*b[1]*t*u+c[1]*t*t],thick=width*Math.sin(Math.PI*(t*.9+.06))*(1-.34*t);line(last,now,Math.max(.38,thick),lerpColor(color,p.light,t*.35));last=now;}}
 // Five distinct stalks per tuft, asymmetrical ears and swept strap leaves.
 const stems=[.27,.39,.51,.62,.75].map((f,i)=>({x:W*f+(random()-.5)*18,height:H*(.63+.29*random()),lean:(random()-.5)*49,seed:i}));
 stems.sort((a,b)=>a.height-b.height);
 for(const st of stems){
  const base=[st.x,H-4],tip=[st.x+st.lean,H-4-st.height*.79],mid=[st.x+st.lean*.42,H-4-st.height*.46],tint=lerpColor(p.dark,p.stem,.55+.4*random());
  for(let i=0;i<14;i++){const t=i/14,n=(i+1)/14,pos=k=>[(1-k)*(1-k)*base[0]+2*k*(1-k)*mid[0]+k*k*tip[0],(1-k)*(1-k)*base[1]+2*k*(1-k)*mid[1]+k*k*tip[1]];line(pos(t),pos(n),1.10+(1-t)*.8,tint);}
  for(let j=0;j<4;j++){const t=.18+j*.16+random()*.04,x=mix(base[0],tip[0],t),y=mix(base[1],tip[1],t),side=(j+st.seed)%2?1:-1,reach=32+random()*48,up=43+random()*48;
   leaf([x,y],[x+side*reach*.4,y-up*.9],[x+side*reach,y-up*.48+random()*16],2.2+random()*2.2,lerpColor(p.dark,p.leaf,.55+.45*random()));
  }
  if(kind==='paddy'){const a=[tip[0],tip[1]],end=[tip[0]+st.lean*.35,tip[1]-st.height*.11];line(a,end,.9,p.stem);for(let j=0;j<6;j++){const t=j/6,x=mix(a[0],end[0],t),y=mix(a[1],end[1],t),side=j%2?1:-1,xx=x+side*(7+random()*10);line([x,y],[xx,y+12],.7,p.stem);oval(xx,y+10,1.9,5.3,side*.32,p.grain);}continue;}
  // Wheat spike: narrow overlapping kernel pairs taper naturally into a
  // pointed crown; each grain carries a fine outward-reaching awn.
  const earLen=st.height*.19,dx=st.lean*.14,top=[tip[0]+dx,tip[1]-earLen];line(tip,top,1.4,p.stem);
  for(let j=0;j<9;j++){const t=(j+.25)/9,x=mix(tip[0],top[0],t),y=mix(tip[1],top[1],t),spread=(1-Math.pow(t,1.7))*.85+.15;
   for(const side of [-1,1]){const xx=x+side*3.0*spread,yy=y-2.5;oval(xx,yy,2.3*spread+.5,6.6*spread+1.7,-side*.48,lerpColor(p.grain,p.light,random()*.5));line([xx,yy-2],[xx+side*(6+8*spread),yy-13-8*spread],.40,p.awn);}
  }
 }
 // A few low young blades soften the base, not a uniform cut-out rectangle.
 for(let i=0;i<7;i++){const x=W*(.22+.56*random()),s=random()>.5?1:-1;leaf([x,H-2],[x+s*14,H-64],[x+s*(22+random()*32),H-50-random()*40],1.4+random()*1.8,p.leaf);}
 // Raster coordinates run top-to-bottom; DataTexture UVs run bottom-up.
 const row=W*4,tmp=new Uint8Array(row);for(let y=0;y<Math.floor(H/2);y++){const a=y*row,b=(H-1-y)*row;tmp.set(bytes.subarray(a,a+row));bytes.copyWithin(a,b,b+row);bytes.set(tmp,b);}
 const tex=new T.DataTexture(bytes,W,H,T.RGBAFormat,T.UnsignedByteType);tex.name='AIR original '+kind+' individually rasterized stalks and grain';tex.colorSpace=T.SRGBColorSpace;tex.magFilter=T.LinearFilter;tex.minFilter=T.LinearMipmapLinearFilter;tex.generateMipmaps=true;tex.needsUpdate=true;
 return tex;
}
export function createHarvestCropArtwork(kind='green',seed=923){return cropArtwork(palette[kind]?kind:'green',seed);}
function crossCard(){
 const pos=[],uv=[];for(const a of [0,Math.PI/2]){const dx=Math.cos(a)*.29,dz=Math.sin(a)*.29,p=[[-dx,0,-dz],[dx,0,dz],[dx,1,dz],[-dx,1,-dz]];
  for(const k of [0,1,2,0,2,3]){pos.push(...p[k]);uv.push(k===1||k===2?1:0,k>=2?1:0);}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();return g;
}
// Close-up real geometry: slender stem, curved strap leaf and a tapered
// segmented seed head. The dense alpha-card population remains distant LOD.
function nearCropGeometry(kind){
 const p=palette[kind],gs=[],rand=rng(kind==='gold'?319:143);
 const tint=(rgb)=>new T.Color().setRGB(...rgb.map(v=>v/255),T.SRGBColorSpace);
 function add(g,c,x,y,z,rz=0,ry=0){const o=new T.Object3D();o.position.set(x,y,z);o.rotation.set(0,ry,rz);o.updateMatrix();const q=g.index?g.toNonIndexed():g; if(q!==g)g.dispose();q.applyMatrix4(o.matrix);const colors=[];for(let i=0;i<q.attributes.position.count;i++)colors.push(c.r,c.g,c.b);q.setAttribute('color',new T.Float32BufferAttribute(colors,3));gs.push(q);}
 for(let i=0;i<3;i++){
  const a=i*2.399,baseX=Math.cos(a)*(.035+i*.018),baseZ=Math.sin(a)*(.035+i*.018),h=.71+rand()*.15,lean=(rand()-.5)*.12;
  const stem=new T.CylinderGeometry(.008,.012,h,3,1,true);add(stem,tint(p.stem),baseX+lean*.4,h/2,baseZ,lean);
  for(let j=0;j<2;j++){const y=h*(.25+j*.29),angle=a+j*1.8,dx=Math.cos(angle),dz=Math.sin(angle),l=.23+rand()*.13,w=.024,verts=[],uv=[];
   for(let k=0;k<2;k++){const t=k/2,n=(k+1)/2,at=(u,s)=>[baseX+dx*l*u-dz*w*Math.sin(Math.PI*u)*s,y+.14*Math.sin(u*2.42),baseZ+dz*l*u+dx*w*Math.sin(Math.PI*u)*s];for(const v of [at(t,-1),at(n,-1),at(t,1),at(n,-1),at(n,1),at(t,1)]){verts.push(...v);uv.push(0,0);}}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(verts,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();add(g,tint(j%2?p.leaf:p.light),0,0,0);
  }
  const endX=baseX+lean*.75,ear=.16+rand()*.046;
  const head=new T.LatheGeometry([new T.Vector2(.007,0),new T.Vector2(.021,ear*.24),new T.Vector2(.018,ear*.69),new T.Vector2(.002,ear)],5);add(head,tint(p.grain),endX,h,baseZ,lean);
 }
 const g=mergeGeometries(gs);gs.forEach(q=>q.dispose());g.computeBoundingSphere();return g;
}
function cropMaterial(tex,clock){const m=new T.MeshStandardMaterial({map:tex,vertexColors:!tex,alphaTest:tex ? .35 : 0,transparent:false,side:T.DoubleSide,roughness:.96,metalness:0});m.name='Original harvest crop with filtered wind';
 m.onBeforeCompile=s=>{s.uniforms.airHarvestClock=clock;s.vertexShader=s.vertexShader.replace('#include <common>','#include <common>\nuniform float airHarvestClock;').replace('#include <begin_vertex>',`#include <begin_vertex>
 float sway=max(0.,position.y);float phase=0.;
 #ifdef USE_INSTANCING
  phase=dot(instanceMatrix[3].xz,vec2(.63,.37));
 #endif
 transformed.x+=sin(airHarvestClock*1.72+phase)*.045*sway*sway;
 transformed.z+=cos(airHarvestClock*1.19+phase*.68)*.027*sway*sway;`);};m.customProgramCacheKey=()=> 'air-harvest-wind-v1';return m;}
export function surveyHarvestCropSites(fields,profile){
 const out=[];for(const f of fields||[]){const b=f.bounds;if(!b||![b.minX,b.maxX,b.minZ,b.maxZ].every(Number.isFinite))continue;
  const seed=Math.floor((f.seed||.17)*1e7),random=rng(seed),kind=f.tint==='gold'?'gold':'green',rows=[];
  // 26cm row centres, 32cm longitudinal planting. Reserve one 1.1m walk
  // lane across the field and a 0.60m boundary; no change to the existing
  // farm footprint, field air/land placement, or exterior paths.
  for(let row=0,x=b.minX+.66;x<b.maxX-.66;x+=.26,row++){
   const rowSites=[];for(let j=0,z=b.minZ+.66;z<b.maxZ-.66;z+=.32,j++){
    const xx=x+(random()-.5)*.12,zz=z+(random()-.5)*.15;
    if(Math.abs(zz-f.z)<.55||profile.waterAt(xx,zz,.12)||profile.continentalRoadNear?.(xx,zz,.12)||!Number.isFinite(profile.heightAt(xx,zz)))continue;
    const y=profile.heightAt(xx,zz),s=.81+random()*.26;
    rowSites.push({x:xx,y,z:zz,row,j,height:s,width:.82+random()*.32,angle:(random()-.5)*.42,shade:.80+random()*.20,key:random()});
   }rows.push({x,row,sites:rowSites});
  }
  out.push({field:f,kind,rows,sites:rows.flatMap(r=>r.sites)});
 }return out;
}
function rowGeometry(plans,profile,anchor){const pos=[],col=[],uv=[],dark=new T.Color('#7b6547'),ochre=new T.Color('#9d8457');
 for(const plan of plans){const b=plan.field.bounds;for(const row of plan.rows){const x=row.x;for(let z=b.minZ+.50;z<b.maxZ-.50;z+=.65){const zz=Math.min(z+.65,b.maxZ-.5);if(Math.abs((z+zz)*.5-plan.field.z)<.57)continue;const p=[[x-.09,z],[x+.09,z],[x-.09,zz],[x+.09,zz]],c=dark.clone().lerp(ochre,(row.row%4)/5);
   for(const k of [0,2,1,2,3,1]){const [a,d]=p[k];pos.push(a-anchor.x,profile.heightAt(a,d)+.018,d-anchor.z);col.push(c.r,c.g,c.b);uv.push((a-anchor.x)*2,(d-anchor.z)*2);}
 }}}
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pos,3));g.setAttribute('color',new T.Float32BufferAttribute(col,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();g.computeBoundingSphere();return g;
}
// At steep aerial angles a horizontal, row-following canopy represents the
// top of the same wheat. Variable width, elevation and leaf texture keep the
// service aisle and distinct rows visible without a flat green carpet.
function aerialCanopy(plans,anchor){
 const pos=[],col=[],uv=[],N=128,bytes=new Uint8Array(N*N*4),random=rng(4301);
 for(let y=0;y<N;y++)for(let x=0;x<N;x++){const k=(y*N+x)*4,t=.65+.28*random()+.06*Math.sin(x*.82+y*.39),leaf=Math.sin(x*1.93+y*.23);bytes[k]=bytes[k+1]=bytes[k+2]=Math.min(255,Math.round(255*(t+.06*leaf)));bytes[k+3]=255;}
 const map=new T.DataTexture(bytes,N,N,T.RGBAFormat);map.colorSpace=T.SRGBColorSpace;map.wrapS=map.wrapT=T.RepeatWrapping;map.magFilter=T.LinearFilter;map.minFilter=T.LinearMipmapLinearFilter;map.generateMipmaps=true;map.needsUpdate=true;
 for(const plan of plans){const p=palette[plan.kind],b=plan.field.bounds;
  for(const row of plan.rows)for(const a of row.sites){const c=new T.Color().setRGB(...lerpColor(p.leaf,p.light,.29+.69*a.key).map(v=>v/255),T.SRGBColorSpace),width=.095+.039*a.key,len=.163;
   const x=a.x-anchor.x,z=a.z-anchor.z,base=a.y+a.height*.78,center=plan.field.z-anchor.z,lo=Math.max(z-len,b.minZ+.6-anchor.z,z>center?center+.55:-Infinity),hi=Math.min(z+len,b.maxZ-.6-anchor.z,z<center?center-.55:Infinity);
   if(hi<=lo)continue;const points=[[x-width,base-.027,lo],[x+width*.94,base+.028,lo],[x-width*.87,base+.031,hi],[x+width,base-.018,hi]];
   for(const k of [0,2,1,2,3,1]){const q=points[k];pos.push(...q);col.push(c.r,c.g,c.b);uv.push(q[0]*4,q[2]*4);}
  }
 }
 const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(pos,3));geometry.setAttribute('color',new T.Float32BufferAttribute(col,3));geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));geometry.computeVertexNormals();geometry.computeBoundingSphere();const material=new T.MeshStandardMaterial({vertexColors:true,map,roughness:.95,side:T.DoubleSide});const mesh=new T.Mesh(geometry,material);mesh.name='Harvest aerial wheat canopy row LOD';mesh.visible=false;mesh.receiveShadow=true;return{mesh,map,material,geometry};
}
export function createHarvestCropField(parent,{fields,profile,anchor,tier='low'}){
 const root=new T.Group();root.name='Harvest real wheat columns and windblown rows';parent.add(root);const plans=surveyHarvestCropSites(fields,profile),clock={value:0},card=crossCard(),soilGeo=rowGeometry(plans,profile,anchor),soilMat=new T.MeshStandardMaterial({vertexColors:true,roughness:1,side:T.DoubleSide}),soil=new T.Mesh(soilGeo,soilMat);soil.name='Harvest surveyed narrow crop furrows';root.add(soil);const aerial=aerialCanopy(plans,anchor);root.add(aerial.mesh);
 let current=quality(tier),disposed=false,lastP=null,lastSelection='',aerialOnly=false;const kits=[],dummy=new T.Object3D(),tint=new T.Color();for(const p of plans){
  const art=createHarvestCropArtwork(p.kind,137+p.sites.length),mat=cropMaterial(art,clock),mesh=new T.InstancedMesh(card,mat,Math.min(p.sites.length,HARVEST_CROP_BUDGETS.high.clusters));
  mesh.name='Harvest original '+p.kind+' wheat stalk clusters';mesh.castShadow=false;mesh.receiveShadow=true;root.add(mesh);
  const nearGeo=nearCropGeometry(p.kind),nearMat=cropMaterial(null,clock),nearMesh=new T.InstancedMesh(nearGeo,nearMat,HARVEST_CROP_BUDGETS.high.near);nearMesh.name='Harvest true close geometric '+p.kind+' stalks';nearMesh.castShadow=false;nearMesh.receiveShadow=true;nearMesh.count=0;nearMesh.visible=false;root.add(nearMesh);kits.push({plan:p,art,mat,mesh,nearGeo,nearMat,nearMesh});
 }
 function setTier(next){current=quality(next);lastSelection='';select(lastP);}
 function select(p){const agl=p&&Number.isFinite(p.y)?p.y-profile.heightAt(p.x,p.z):0;const useCanopy=agl>8; aerialOnly=agl>22;aerial.mesh.visible=useCanopy;const key=current+':'+useCanopy+':'+aerialOnly+':'+(p?Math.floor(p.x/1.2)+':'+Math.floor(p.z/1.2):'none');if(key===lastSelection)return;lastSelection=key;for(const k of kits){
  const budget=HARVEST_CROP_BUDGETS[current].clusters;
  // Stable row subset retains the same world coordinates across tiers.
  // Low interleaves every other row; cards are wider to avoid empty gaps.
  const sites=current==='low'?k.plan.sites.filter(s=>s.row%2===0):current==='medium'?k.plan.sites.filter(s=>s.row%3!==1||s.j%2===0):k.plan.sites;
  const chosen=sites.slice(0,budget),nearCap=HARVEST_CROP_BUDGETS[current].near,near=p&&nearCap?chosen.filter(a=>Math.hypot(a.x-p.x,a.z-p.z)<(current==='high'?5.3:4.2)).sort((a,b)=>Math.hypot(a.x-p.x,a.z-p.z)-Math.hypot(b.x-p.x,b.z-p.z)).slice(0,nearCap):[],far=chosen;k.mesh.count=far.length;k.mesh.visible=!aerialOnly;k.nearMesh.count=near.length;k.nearMesh.visible=near.length>0&&!useCanopy;
  for(let i=0;i<far.length;i++){const a=far[i];dummy.position.set(a.x-anchor.x,a.y+.018,a.z-anchor.z);dummy.rotation.y=a.angle;dummy.scale.set(a.width*(current==='low'?1.18:1),a.height,a.width);dummy.updateMatrix();k.mesh.setMatrixAt(i,dummy.matrix);tint.setRGB(a.shade,a.shade,a.shade*.94);k.mesh.setColorAt(i,tint);}
  k.mesh.instanceMatrix.needsUpdate=true;k.mesh.instanceColor.needsUpdate=true;k.mesh.computeBoundingSphere();
  for(let i=0;i<near.length;i++){const a=near[i];dummy.position.set(a.x-anchor.x,a.y+.018,a.z-anchor.z);dummy.rotation.y=a.angle;dummy.scale.set(a.width,a.height,a.width);dummy.updateMatrix();k.nearMesh.setMatrixAt(i,dummy.matrix);}
  if(near.length){k.nearMesh.instanceMatrix.needsUpdate=true;k.nearMesh.computeBoundingSphere();}
 }}
 setTier(current);
 return{root,plans,setTier,update(t,p){if(Number.isFinite(t))clock.value=t;if(p&&Number.isFinite(p.x)&&Number.isFinite(p.z)){lastP=p;select(p)}},get stats(){const count=kits.reduce((s,k)=>s+k.mesh.count,0),near=kits.reduce((s,k)=>s+k.nearMesh.count,0);return{tier:current,fields:plans.length,clusters:count,near,draws:1+(aerial.mesh.visible?1:0)+kits.filter(k=>k.mesh.visible).length+kits.filter(k=>k.nearMesh.visible).length,triangles:soilGeo.attributes.position.count/3+(aerial.mesh.visible?aerial.geometry.attributes.position.count/3:0)+(aerialOnly?0:count*4)+kits.reduce((s,k)=>s+(k.nearMesh.visible?k.nearMesh.count*k.nearGeo.attributes.position.count/3:0),0),textureBytes:kits.length*W*H*4+128*128*4,aerialCanopy:aerial.mesh.visible,aerialOnly,fieldSites:plans.map(p=>({id:p.field.id,kind:p.kind,active:kits.find(k=>k.plan===p).mesh.count,possible:p.sites.length}))}},dispose(){if(disposed)return;disposed=true;root.removeFromParent();kits.forEach(k=>{k.mesh.dispose();k.mat.dispose();k.art.dispose();k.nearMesh.dispose();k.nearMat.dispose();k.nearGeo.dispose()});aerial.geometry.dispose();aerial.material.dispose();aerial.map.dispose();card.dispose();soilGeo.dispose();soilMat.dispose()}};
}
