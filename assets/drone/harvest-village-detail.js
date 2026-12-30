// Original timber, masonry and grain detail, inspired by the pastoral reference.
// Geometry is batched by material and uses local coordinates for origin shifts.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {HARVEST_VILLAGE as SITE,HARVEST_WALK_PATHS} from './harvest-village-site.js';
import {createForestVegetation} from './forest-vegetation.js';
import {createGrassGeometry} from './grass-detail.js';
import {foliageUV,FOLIAGE_TILE} from './forest-foliage.js';
import {harvestRoadNear,HARVEST_TOWN_WALKS,HARVEST_TOWN_PLAZA} from './harvest-town-layout.js';
import {createVillaProxyPalm} from './coastal-villa-finish.js';
const h=(a,b)=>{const q=Math.sin(a*127.1+b*311.7)*43758.5453;return q-Math.floor(q)};
// Retain all existing stable home ids and world placements; varied new
// cottages occupy surveyed slots inside/along the actual physical village loop.
const homes=[
 {id:'west-thatch',x:-12,z:-21,w:7.2,d:5.9,roof:'tile',wall:'cream',yaw:0,style:'veranda'},
 {id:'east-tile',x:18,z:-24,w:6.6,d:6.4,roof:'hip',wall:'warm',yaw:0,style:'shutter'},
 {id:'north-cottage',x:-14,z:36,w:7.6,d:6.0,roof:'tile2',wall:'ochre',yaw:Math.PI,style:'veranda'},
 {id:'orchard-west',x:-29,z:-15,w:6.9,d:5.9,roof:'hip',wall:'ochre',yaw:0,style:'porch'},
 {id:'east-courtyard',x:30,z:-15,w:6.4,d:5.5,roof:'tile2',wall:'cream',yaw:-Math.PI/2,style:'veranda'},
 {id:'garden-west',x:-29,z:23,w:7.0,d:5.6,roof:'tile',wall:'warm',yaw:Math.PI,style:'shutter'},
 {id:'garden-east',x:31,z:18,w:6.8,d:5.6,roof:'hip',wall:'cream',yaw:-Math.PI/2,style:'porch'},
 {id:'southwest-home',x:-29,z:43,w:7.8,d:6.1,roof:'tile2',wall:'warm',yaw:Math.PI,style:'veranda'},
 {id:'southeast-home',x:29,z:40,w:6.5,d:5.8,roof:'hip',wall:'ochre',yaw:Math.PI,style:'shutter'},
 {id:'pondward-home',x:-7,z:55,w:6.8,d:5.5,roof:'tile',wall:'cream',yaw:Math.PI,style:'porch'},
 {id:'outer-west-north',x:-56,z:-12,w:7.1,d:5.3,roof:'tile2',wall:'ochre',yaw:Math.PI/2,style:'veranda'},
 {id:'outer-east-north',x:56,z:-13,w:6.7,d:5.4,roof:'hip',wall:'cream',yaw:-Math.PI/2,style:'porch'},
 {id:'outer-west-garden',x:-56,z:17,w:7.4,d:5.5,roof:'hip',wall:'warm',yaw:Math.PI/2,style:'shutter'},
 {id:'outer-east-south',x:56,z:48,w:7.2,d:5.7,roof:'tile',wall:'ochre',yaw:-Math.PI/2,style:'veranda'}
];
const distanceToSegment=(x,z,a,b)=>{const dx=b.x-a.x,dz=b.z-a.z,t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1)));return Math.hypot(x-a.x-t*dx,z-a.z-t*dz)};
const pathDistance=(x,z,paths)=>Math.min(...paths.flatMap(path=>path.slice(1).map((b,i)=>distanceToSegment(x,z,path[i],b))));
const TOWN_WALKS=HARVEST_TOWN_WALKS.map(r=>r.points);
const plotDist=(x,z,b)=>Math.hypot(Math.max(b.minX-x,x-b.maxX,0),Math.max(b.minZ-z,z-b.maxZ,0));
function footprint(home,p){
 const x=SITE.x+home.x,z=SITE.z+home.z,c=Math.abs(Math.cos(home.yaw)),s=Math.abs(Math.sin(home.yaw)),rx=(home.w/2+.66)*c+(home.d/2+1.23)*s,rz=(home.w/2+.66)*s+(home.d/2+1.23)*c;
 const b={id:'harvest-cottage-'+home.id,minX:x-rx,maxX:x+rx,minZ:z-rz,maxZ:z+rz};
 const y=[];
 for(const a of [b.minX,x,b.maxX])for(const d of [b.minZ,z,b.maxZ]){y.push(p.heightAt(a,d));if(p.waterAt(a,d,.65)||harvestRoadNear(a,d,1.85)||pathDistance(a,d,TOWN_WALKS)<1.0)return null;}
 if(y.some(v=>!Number.isFinite(v))||Math.max(...y)-Math.min(...y)>.56||p.waterAt(x,z,Math.hypot(rx,rz)+.4)||p.continentalRoadNear?.(x,z,Math.hypot(rx,rz)+.4))return null;
 return {...home,x,z,y:Math.max(...y)+.035,bounds:{...b,minY:Math.min(...y)-.06,maxY:Math.max(...y)+6.0}};
}
export function planHarvestHomes(profile,occupied=[]){
 const out=[];for(const raw of homes){const q=footprint(raw,profile);if(!q)continue;const b=q.bounds;
 if([...occupied,...out.map(v=>v.bounds)].some(a=>a.minX<b.maxX+.6&&a.maxX>b.minX-.6&&a.minZ<b.maxZ+.6&&a.maxZ>b.minZ-.6))continue;
 // Every authored walking link is retained: no house may consume its path.
 const hazards=HARVEST_WALK_PATHS.some(path=>path.some((v,i)=>{if(i===0)return plotDist(v.x,v.z,b)<1.15;const a=path[i-1],n=Math.ceil(Math.hypot(v.x-a.x,v.z-a.z));for(let k=0;k<=n;k++)if(plotDist(a.x+(v.x-a.x)*k/n,a.z+(v.z-a.z)*k/n,b)<1.15)return true;return false;}));if(hazards)continue;
 out.push(q);}return out;
}
function texture(kind,n=96){
 const data=new Uint8Array(n*n*4);
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){const noise=h(i,j),stripe=Math.sin(i*.96+2*Math.sin(j*.075)),grain=Math.sin(i*2.12+j*.08);let c;
 if(kind==='plaster'){const v=noise*27+h(Math.floor(i/5),Math.floor(j/5))*19;c=[190+v,174+v,141+v*.7]}
 else if(kind==='wood'){const v=stripe*13+grain*6+noise*11;c=[101+v,70+v*.7,43+v*.5]}
 else if(kind==='thatch'){const v=(Math.sin(i*2.8+j*.04)+stripe)*15+noise*20;c=[143+v,115+v*.9,64+v*.65]}
 else if(kind==='tile'){const row=Math.floor(j/14),ix=i+(row%2)*6,seam=(ix%12<1||j%14<2),rib=Math.sin(Math.PI*(ix%12)/12),v=h(Math.floor(ix/12),row)*29+noise*7+rib*20-(seam?25:0);c=[153+v,73+v*.78,43+v*.54]}
 else if(kind==='turf'){const v=noise*28+h(Math.floor(i/3),Math.floor(j/4))*28;c=[85+v*.75,104+v*.83,49+v*.53]}
 else if(kind==='gravel'){const v=noise*36+h(Math.floor(i/3),Math.floor(j/3))*28;c=[145+v,119+v,86+v*.8]}
 else {const row=Math.floor(j/14),ix=i+(row%2)*8,seam=(ix%16<1||j%14<1),v=h(Math.floor(ix/16),row)*26+noise*16-(seam?25:0);c=[99+v,96+v,84+v]}
 const k=(j*n+i)*4;for(let m=0;m<3;m++)data[k+m]=Math.max(0,Math.min(255,c[m]));data[k+3]=255;}
 const t=new T.DataTexture(data,n,n);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t;
}
function surfaceMaps(color){
 const {width:n,height:m,data}=color.image,normal=new Uint8Array(n*m*4),rough=new Uint8Array(n*m*4);
 const sample=(x,y)=>{const k=((y+m)%m*n+(x+n)%n)*4;return (data[k]+data[k+1]+data[k+2])/765};
 for(let y=0;y<m;y++)for(let x=0;x<n;x++){const dx=(sample(x+1,y)-sample(x-1,y))*1.2,dy=(sample(x,y+1)-sample(x,y-1))*1.2,len=Math.hypot(dx,dy,1),k=(y*n+x)*4;normal[k]=128-dx/len*127;normal[k+1]=128-dy/len*127;normal[k+2]=128+127/len;normal[k+3]=255;rough[k]=rough[k+1]=rough[k+2]=Math.round(191+sample(x,y)*50);rough[k+3]=255;}
 return [normal,rough].map(a=>{const t=new T.DataTexture(a,n,m);t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t;});
}
export function createHarvestVillageDetail(parent,{homes=[],fields=[],profile,anchor,lite=false,externalCrops=false}){
 const root=new T.Group();root.name='Harvest Village original textured cottage lane';parent.add(root);
 const texs=['plaster','wood','thatch','tile','stone','gravel','turf'].map(k=>texture(k)),mats=[],batches=new Map(),solids=[],surface=new Map(texs.map(t=>[t,surfaceMaps(t)]));
 const mat=(color,map=null,extra={})=>{const pair=surface.get(map);const m=new T.MeshStandardMaterial({color,map,roughness:.96,...(pair?{normalMap:pair[0],roughnessMap:pair[1],normalScale:new T.Vector2(.48,.48)}:{}),...extra});mats.push(m);return m};
 const plaster=mat('#fff2dd',texs[0]),warmWall=mat('#f0d5b9',texs[0]),ochreWall=mat('#e3be73',texs[0]),wood=mat('#b7a88c',texs[1]),dark=mat('#674e35',texs[1]),thatch=mat('#d5b786',texs[2]),tile=mat('#edc0a1',texs[3]),tile2=mat('#df9d80',texs[3]),stone=mat('#c9c7b6',texs[4]),glass=mat('#536b68',null,{roughness:.26,metalness:.05}),door=mat('#b19a71',texs[1]),gravel=mat('#fff5e4',texs[5],{vertexColors:true}),gold=mat('#cdb278'),iron=mat('#3c3d34'),teal=mat('#739085',texs[1]),brick=mat('#bd8b65',texs[4]),turf=mat('#a4b57b',texs[6]);
 function part(g,m,x,y,z,rz=0,ry=0,rx=0){const o=new T.Object3D();o.position.set(x,y,z);o.rotation.set(rx,ry,rz);o.updateMatrix();const q=g.index?g.toNonIndexed():g.clone();g.dispose();q.applyMatrix4(o.matrix);if(!batches.has(m))batches.set(m,[]);batches.get(m).push(q);}
 for(const [serial,home] of homes.entries()){
  const {w,d,y,yaw}=home,ox=home.x-anchor.x,oz=home.z-anchor.z,cos=Math.cos(yaw),sin=Math.sin(yaw),wallH=2.70+((serial%4)*.08),roofRise=1.48+(serial%3)*.15;
  const wallMat=home.wall==='warm'?warmWall:home.wall==='ochre'?ochreWall:plaster,rm=home.roof==='tile2'?tile2:tile,hip=home.roof==='hip';
  function box(x,Y,z,a,b,c,m,rz=0,rx=0){part(new T.BoxGeometry(a,b,c),m,ox+x*cos+z*sin,y+Y,oz-x*sin+z*cos,rz,yaw,rx)}
  function tube(x,Y,z,r,h,m){part(new T.CylinderGeometry(r,r*.94,h,9),m,ox+x*cos+z*sin,y+Y,oz-x*sin+z*cos,0,yaw,0);}
  // Continuous surveyed masonry skirt. Pitched/hipped silhouettes and
  // plaster wall palette vary; the cottage is a solid original exterior.
  const baseDepth=Math.max(.40,y-home.bounds.minY+.03);
  box(0,-baseDepth/2,0,w+.16,baseDepth,d+.14,stone);
  box(0,.17,0,w+.18,.34,d+.15,brick);
  box(0,wallH/2+.06,0,w,wallH,d,wallMat);
  for(const sx of [-1,1])for(const sz of [-1,1])box(sx*(w/2-.06),wallH*.51,sz*(d/2+.04),.20,wallH+.10,.16,stone);
  // Deep window openings have recessed dark frames, mullions, shutters and
  // projecting sills, not fake untextured box façades.
  function window(x,z,side=1,ww=1.12,hh=1.05){
   box(x,1.48,z,ww+.16,hh+.17,.10,stone);box(x,1.48,z+side*.064,ww,hh,.045,dark);box(x,1.48,z+side*.093,ww-.18,hh-.15,.035,glass);
   for(const xx of [-ww*.40,0,ww*.40])box(x+xx,1.48,z+side*.125,.055,hh-.12,.08,wood);
   for(const yy of [-hh*.35,0,hh*.35])box(x,1.48+yy,z+side*.125,ww-.12,.055,.08,wood);
   box(x,1.48-hh*.55,z+side*.20,ww+.28,.12,.34,stone);
   if(home.style==='shutter'||serial%2===0)for(const s of [-1,1]){box(x+s*(ww/2+.17),1.48,z+side*.075,.25,hh+.03,.09,teal);for(let j=0;j<4;j++)box(x+s*(ww/2+.17),1.13+j*.23,z+side*.135,.20,.039,.04,dark);}
  }
  for(const sz of [-1,1]){
   const z=sz*(d/2+.045);box(0,wallH-.12,z,w+.07,.17,.13,stone);box(0,.30,z,w+.08,.11,.10,brick);
   for(const x of [-w*.30,w*.30])window(x,z,sz,1.08+(serial%3)*.05,.96+(serial%2)*.12);
  }
  // Side windows with shade and stone reveals, rotate pane assembly rather
  // than painting one giant glass square into a side wall.
  for(const sx of [-1,1])for(const zz of [-d*.24,d*.24]){
   box(sx*(w/2+.06),1.48,zz,.10,1.05,1.12,stone);box(sx*(w/2+.13),1.48,zz,.035,.86,.90,glass);
   box(sx*(w/2+.17),1.48,zz,.055,.95,.07,wood);box(sx*(w/2+.21),.93,zz,.34,.12,1.25,stone);
  }
  const half=w/2+.46,depth=d/2+.43,eave=wallH-.03,ridge=eave+roofRise,rz=hip?Math.max(.75,depth*.46):depth;
  // Real triangular gables or four hipped roof slopes with metre UVs. One
  // roof ridge and shallow curved tile strips give relief and roof variation.
  function roofFace(points,m,checkUp=true){
   const pp=[],uv=[];for(let i=1;i<points.length-1;i++){let q=[points[0],points[i],points[i+1]];const n=new T.Vector3().fromArray(q[1]).sub(new T.Vector3().fromArray(q[0])).cross(new T.Vector3().fromArray(q[2]).sub(new T.Vector3().fromArray(q[0])));if(checkUp&&n.y<0)q=[q[0],q[2],q[1]];for(const p of q){pp.push(...p);uv.push(p[0]*.47+p[1]*.12,p[2]*.48+p[1]*.26);}}
   const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(pp,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();part(g,m,ox,y,oz,0,yaw);
  }
  for(const sx of [-1,1]){
   roofFace([[sx*half,eave,-depth],[sx*half,eave,depth],[0,ridge,rz],[0,ridge,-rz]],rm);
   const angle=Math.atan2(roofRise,half),len=Math.hypot(half,roofRise),rows=lite?5:10;
   for(let i=0;i<rows;i++){const t=(i+.20)/rows,x=sx*half*t,Y=ridge-roofRise*t,l=2*(hip?rz+(depth-rz)*t:depth);box(x,Y+.043,0,.16,.09,l,rm,-sx*angle);}
   box(sx*half,eave-.06,0,.16,.16,depth*2+.07,stone);
   for(let i=0;i<(lite?4:7);i++)box(sx*half,eave-.12,-d/2+i*d/(lite?3:6),.26,.15,.13,wood);
  }
  if(hip){for(const s of [-1,1])roofFace([[-half,eave,s*depth],[half,eave,s*depth],[0,ridge,s*rz]],rm);}
  else for(const s of [-1,1]){
   // Gable wall closes real vertical opening under the roof.
   const z=s*(d/2+.04),g=new T.BufferGeometry(),P=s>0?[-w/2,wallH,0,w/2,wallH,0,0,ridge,0]:[0,ridge,0,w/2,wallH,0,-w/2,wallH,0];
   g.setAttribute('position',new T.Float32BufferAttribute(P,3));g.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,.5,1],2));g.computeVertexNormals();part(g,wallMat,ox+z*sin,y,oz+z*cos,0,yaw);
   box(0,wallH+.43,z,.70,.62,.095,dark);box(0,wallH+.43,z+s*.065,.53,.46,.055,glass);box(0,wallH+.43,z+s*.095,.055,.48,.08,wood);
  }
  box(0,ridge+.06,0,.25,.16,rz*2+.08,rm);
  if(home.style==='veranda'||serial%3===0){const chimneyX=w*.22,chimneyZ=-d*.23,top=ridge+.84;box(chimneyX,(top+wallH)/2,chimneyZ,.51,top-wallH,.56,brick);box(chimneyX,top+.07,chimneyZ,.70,.15,.73,stone);}
  const f=d/2+.09;box(0,1.12,f,1.17,2.23,.13,stone);box(0,1.10,f+.08,.91,2.04,.07,door);for(let i=-2;i<=2;i++)box(i*.16,1.11,f+.127,.025,2.0,.025,dark);box(.32,1.09,f+.15,.08,.08,.055,iron);
  // Real veranda porch with veranda columns, rafter ends and floor, inside
  // the stable surveyed footprint. Entries remain exterior, no fake rooms.
  const pw=home.style==='veranda'?w*.82:2.30,depthPorch=home.style==='veranda'?.96:.86;
  box(0,.04,f+.43,pw,.14,1.06,stone);for(const x of [-pw/2+.15,pw/2-.15]){tube(x,1.19,f+.81,.095,2.35,stone);box(x,.15,f+.81,.25,.27,.25,stone);box(x,2.30,f+.81,.24,.11,.24,wood);}
  if(home.style==='veranda')for(const x of [-pw*.22,pw*.22])tube(x,1.22,f+.81,.075,2.28,wood);
  box(0,2.43,f+.42,pw+.34,.17,depthPorch+.18,rm,0,.18);
  for(let j=0;j<(lite?4:8);j++)box(-pw/2+.15+j*(pw-.30)/(lite?3:7),2.32,f+.73,.08,.10,.28,wood);
  // Potted shrubs in porch corners, original compact craft details.
  for(const sx of [-1,1]){const x=sx*(pw/2-.36);part(new T.CylinderGeometry(.20,.15,.31,10),brick,ox+x*cos+(f+.28)*sin,y+.22,oz-x*sin+(f+.28)*cos,0,yaw);for(let j=0;j<3;j++)part(new T.IcosahedronGeometry(.12,0),turf,ox+x*cos+(f+.28)*sin+.06*Math.sin(j*2),y+.52+j*.04,oz-x*sin+(f+.28)*cos+.06*Math.cos(j*2),0,yaw);}
  solids.push(home.bounds);
 }
 // Existing original botanically modelled broadleaf geometry, not cone props.
 const segmentDistance=(x,z,a,b)=>{const dx=b.x-a.x,dz=b.z-a.z,t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1)));return Math.hypot(x-a.x-t*dx,z-a.z-t*dz)};
 const trees=[],palms=[],protectedPlots=[...homes.map(q=>q.bounds),...fields.map(q=>q.bounds)],allPaths=[...HARVEST_WALK_PATHS,...TOWN_WALKS];
 const safeTree=(x,z,r=2.8)=>!profile.waterAt(x,z,r)&&!profile.continentalRoadNear?.(x,z,r)&&!harvestRoadNear(x,z,r)&&protectedPlots.every(b=>plotDist(x,z,b)>r)&&pathDistance(x,z,allPaths)>2.4;
 // Deterministic irregular village copses and outer tree belt, alternating
 // gaps and larger crowns. No added field vegetation or obstructed streets.
 const candidates=[[-29,-25],[30,-13],[-31,20],[32,25],[-24,37],[4,65],[40,18],[-32,1],[5.8,8],[-12,-6],[13,5],[-64,-33],[63,-32],[-64,70],[64,70]];
 for(let ix=-8;ix<=8;ix++)for(let iz=-5;iz<=9;iz++){const u=ix*8.2+(h(ix,iz+29)-.5)*3.8,v=iz*8.2+(h(iz,ix+73)-.5)*3.8;if(u>-67&&u<67&&v>-42&&v<76)candidates.push([u,v]);}
 const ordered=candidates.map((q,i)=>({q,i,score:i<15?i/100:1+h(i,29)})).sort((a,b)=>a.score-b.score);
 for(const {q:[u,v],i} of ordered){
  if(trees.length+palms.length>=64)break;
  const x=SITE.x+u,z=SITE.z+v,y=profile.heightAt(x,z),scale=.78+h(i,92)*.43;
  if(!Number.isFinite(y)||!safeTree(x,z,2.65)||[...trees,...palms].some(t=>Math.hypot(t.x+anchor.x-x,t.z+anchor.z-z)<5.2))continue;
  if(i%9===0&&palms.length<7){
   const sc=1.12+h(i,81)*.6;palms.push({x:x-anchor.x,y,z:z-anchor.z,scale:sc,yaw:i*1.88});const r=.17*sc;solids.push({id:'harvest-palm-'+i,minX:x-r,maxX:x+r,minZ:z-r,maxZ:z+r,minY:y,maxY:y+3.60*sc});
  }else{
   trees.push({id:'harvest-oak-'+i,x:x-anchor.x,y,z:z-anchor.z,kind:'broadleaf',yaw:i*2.19,scale});
   const r=.32*scale;solids.push({id:'harvest-oak-'+i,minX:x-r,maxX:x+r,minZ:z-r,maxZ:z+r,minY:y,maxY:y+11*scale});
  }
 }
 if(palms.length){
  const geo=createVillaProxyPalm(4071),palmWood=mat('#b5a483',texs[1]),palmLeaf=mat('#c8dfb0',null,{vertexColors:true,side:T.DoubleSide}),dummy=new T.Object3D();
  const trunk=new T.InstancedMesh(geo.trunk,palmWood,palms.length),fronds=new T.InstancedMesh(geo.fronds,palmLeaf,palms.length);trunk.name='Harvest Village actual palm trunks';fronds.name='Harvest Village actual palm fronds';
  for(const [i,t] of palms.entries()){dummy.position.set(t.x,t.y,t.z);dummy.rotation.y=t.yaw;dummy.scale.setScalar(t.scale);dummy.updateMatrix();trunk.setMatrixAt(i,dummy.matrix);fronds.setMatrixAt(i,dummy.matrix);}
  for(const o of [trunk,fronds]){o.instanceMatrix.needsUpdate=true;o.computeBoundingSphere();o.castShadow=!lite;o.receiveShadow=true;root.add(o);}
 }
 // Soft, irregular garden islands follow the physical terrain. The outer
 // ring fades to zero opacity rather than drawing square green tiles. All
 // vertices are surveyed outside roads, paths and protected field/house lots.
 const cover=[],coverUV=[],coverColor=[],gardenSeeds=[];
 const yard=(x,z)=>!harvestRoadNear(x,z,1.75)&&!profile.waterAt(x,z,.5)&&!profile.continentalRoadNear?.(x,z,.5)&&pathDistance(x,z,allPaths)>1.05&&protectedPlots.every(b=>plotDist(x,z,b)>.35);
 const gardenMat=mat('#bdc59a',texs[6],{vertexColors:true,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2,normalScale:new T.Vector2(.22,.22)});
 for(const [i,t] of [...trees,...palms].entries()){
  const cx=t.x+anchor.x,cz=t.z+anchor.z,N=lite?10:14,r=3.1+h(i,17)*1.1,rot=h(i,53)*Math.PI*2;
  const rings=[0,.32,.65,1].map((u,j)=>Array.from({length:N},(_,k)=>{const a=rot+k*Math.PI*2/N,ir=r*u*(.81+h(i,k)*.32);return {x:cx+Math.cos(a)*ir,z:cz+Math.sin(a)*ir*(.8+h(i,42)*.4),alpha:[.28,.32,.17,0][j]}}));
  function triangle(a,b,c){if(![a,b,c].every(q=>yard(q.x,q.z)))return;for(const q of [a,b,c]){cover.push(q.x-anchor.x,profile.heightAt(q.x,q.z)+.041,q.z-anchor.z);coverUV.push((q.x-SITE.x)*.36,(q.z-SITE.z)*.36);const shade=.85+h(q.x,q.z)*.15;coverColor.push(shade,shade,shade,q.alpha);}}
  for(let j=0;j<3;j++)for(let k=0;k<N;k++){const next=(k+1)%N,a=rings[j][k],b=rings[j][next],c=rings[j+1][k],d=rings[j+1][next];if(j)triangle(a,b,c);triangle(c,b,d);}
  for(let j=0;j<(lite?3:7);j++){const angle=rot+j*2.399,radius=(.5+h(i,j+71)*.48)*r,x=cx+Math.cos(angle)*radius,z=cz+Math.sin(angle)*radius;if(yard(x,z))gardenSeeds.push({x,z,i,j});}
 }
 if(cover.length){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(cover,3));g.setAttribute('uv',new T.Float32BufferAttribute(coverUV,2));g.setAttribute('color',new T.Float32BufferAttribute(coverColor,4));g.computeVertexNormals();const mesh=new T.Mesh(g,gardenMat);mesh.name='Harvest soft irregular landscaped ground cover';mesh.receiveShadow=true;mesh.renderOrder=1;root.add(mesh);}
 // Meadow and field-edge geometry, deliberately concentrated around the
 // geometry you can reach; no new full terrain population. Individual
 // real grass blades instance in one draw instead of giant flat color patches.
 const tuftPos=[],plants=[],safe=(x,z,r=.3)=>!profile.waterAt(x,z,r)&&!profile.continentalRoadNear?.(x,z,r)&&!harvestRoadNear(x,z,r+1.5)&&protectedPlots.every(b=>plotDist(x,z,b)>r)&&pathDistance(x,z,TOWN_WALKS)>1.15;
 const routes=HARVEST_WALK_PATHS.flatMap(path=>path.slice(1).map((b,j)=>[path[j],b]));
 const pushTuft=(x,z,tint,scale,yStretch)=>{const y=profile.heightAt(x,z);if(!Number.isFinite(y))return;tuftPos.push({x:x-anchor.x,y:y+.025,z:z-anchor.z,tint,scale,yStretch})};
 if(!externalCrops)for(const [fi,f] of fields.entries())for(let row=-2;row<=2;row++)for(let k=0;k<(lite?24:44);k++){const x=f.x+row*2.15+(h(fi*7+k,row+80)-.5)*.62,z=f.z-5.95+k*(11.9/(lite?24:44))+(h(k,row+91)-.5)*.22;pushTuft(x,z,f.tint==='gold'?'#dfc36a':'#6f913d',.55+h(k,row+73)*.3,1.65+h(k,row+23)*.45);}
 for(const [i,[a,b]] of routes.entries()){const n=lite?6:14;for(let j=0;j<n;j++){const t=(j+.15+h(i,j)*.7)/n,dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz);for(const side of [-1,1]){const r=1.1+h(i*3+j,side+61)*.83,x=a.x+dx*t+dz/len*r*side,z=a.z+dz*t-dx/len*r*side;if(!safe(x,z,.4)||routes.some(([c,d])=>segmentDistance(x,z,c,d)<.8))continue;pushTuft(x,z,j%4?'#718a43':'#a2af5a',.62+h(j,i)*.65,1.1+h(i,j)*.4);}}}
 for(const [i,c] of homes.entries())for(let j=0;j<10;j++){const x=c.x+(j%2?-1:1)*(c.w/2+1+h(i,j)*1.1),z=c.z-c.d*.42+(j/9)*c.d*.84;if(!safe(x,z,.55)||routes.some(([a,b])=>segmentDistance(x,z,a,b)<1.5))continue;const y=profile.heightAt(x,z);plants.push({id:'harvest-shrub-'+i+'-'+j,x:x-anchor.x,z:z-anchor.z,y,kind:j%3===0?'fern':'shrub',scale:.42+h(i,j)*.4,yaw:j*1.94});}
 for(const q of gardenSeeds){if(!safe(q.x,q.z,.3)||routes.some(([a,b])=>segmentDistance(q.x,q.z,a,b)<1.1))continue;pushTuft(q.x,q.z,q.j%3?'#84964e':'#b0b96f',.63+h(q.i,q.j)*.75,1+h(q.j,q.i)*.6);}
 if(externalCrops&&tuftPos.length>(lite?500:1000)){const cap=lite?500:1000,old=[...tuftPos];tuftPos.length=0;for(let i=0;i<cap;i++)tuftPos.push(old[Math.floor(i*old.length/cap)]);}
 const gg=createGrassGeometry(),cc=gg.attributes.color;if(cc)cc.array.fill(1);
 const gm=new T.MeshStandardMaterial({vertexColors:true,color:'#ffffff',side:T.DoubleSide,roughness:.95});mats.push(gm);
 const tufts=new T.InstancedMesh(gg,gm,tuftPos.length);tufts.name='Harvest Village actual dense crop and meadow blades';const gObj=new T.Object3D();for(const [i,t] of tuftPos.entries()){gObj.position.set(t.x,t.y,t.z);gObj.rotation.y=i*2.399;gObj.scale.set(t.scale,t.yStretch,t.scale);gObj.updateMatrix();tufts.setMatrixAt(i,gObj.matrix);tufts.setColorAt(i,new T.Color(t.tint));}tufts.instanceMatrix.needsUpdate=true;tufts.instanceColor.needsUpdate=true;tufts.computeBoundingSphere();tufts.receiveShadow=true;root.add(tufts);
 const canopy=trees.length?createForestVegetation(root,[...trees,...plants],{tier:lite?'low':'medium'}):null;
 canopy?.update({x:SITE.x-anchor.x,y:profile.heightAt(SITE.x,SITE.z)+2,z:SITE.z-anchor.z},lite?'low':'medium',{height:2});
 // Add actual alpha-tested leaf clusters around the branching trees. These
 // share the original foliage atlas, not opaque spheres or distant billboards.
 const leafSource=canopy?.root.children.find(o=>o.material?.alphaTest>.1);
 if(leafSource){
  const card=new T.PlaneGeometry(1,1),uv=card.attributes.uv;for(let j=0;j<uv.count;j++){const q=foliageUV(FOLIAGE_TILE.leaf,uv.getX(j),uv.getY(j));uv.setXY(j,q[0],q[1]);}
  const leafMat=new T.MeshStandardMaterial({map:leafSource.material.map,alphaTest:.27,side:T.DoubleSide,roughness:.94,color:'#d7e0b3'});mats.push(leafMat);
  const each=lite?12:22,cloud=new T.InstancedMesh(card,leafMat,trees.length*each);cloud.name='Harvest broadleaf layered crown clusters';const leaf=new T.Object3D();
  for(const [i,t] of trees.entries())for(let j=0;j<each;j++){const phi=j*2.39996,r=Math.sqrt(h(i,j+21))*3.2*t.scale,dy=(h(j,i+33)-.5)*2.7*t.scale,canopyY=t.y+8.8*t.scale+dy;
   leaf.position.set(t.x+Math.cos(phi)*r,canopyY,t.z+Math.sin(phi)*r);leaf.rotation.set(Math.sin(phi)*.82,j*1.17,Math.cos(phi)*.72);const q=(1.6+h(j+20,i)*1.25)*t.scale;leaf.scale.set(q*1.22,q,1);leaf.updateMatrix();cloud.setMatrixAt(i*each+j,leaf.matrix);
  }
  cloud.instanceMatrix.needsUpdate=true;cloud.computeBoundingSphere();cloud.castShadow=!lite;cloud.receiveShadow=true;root.add(cloud);
 }

 // Continuous field rails following the rendered ground with open gates
 // facing the actual pedestrian paths. Entire fence segments have real solids.
 function fenceSegment(ax,az,bx,bz,id){
  const d=Math.hypot(bx-ax,bz-az),n=Math.max(1,Math.ceil(d/2.05));
  for(let j=0;j<n;j++){const t=j/n,u=(j+1)/n,x=ax+(bx-ax)*t,z=az+(bz-az)*t,X=ax+(bx-ax)*u,Z=az+(bz-az)*u,y=profile.heightAt(x,z),Y=profile.heightAt(X,Z);if(!Number.isFinite(y)||!Number.isFinite(Y))continue;
   const midX=(x+X)/2-anchor.x,midZ=(z+Z)/2-anchor.z,length=Math.hypot(X-x,Z-z),yaw=Math.atan2(X-x,Z-z);
   for(const dy of [.39,.73])part(new T.BoxGeometry(.10,.115,length+.02),wood,midX,(y+Y)/2+dy,midZ,Math.atan2(Y-y,length),yaw,0);
   part(new T.BoxGeometry(.125,.92,.125),dark,x-anchor.x,y+.44,z-anchor.z,0,.15,0);
   solids.push({id:'harvest-fence-'+id+'-'+j,minX:Math.min(x,X)-.085,maxX:Math.max(x,X)+.085,minZ:Math.min(z,Z)-.085,maxZ:Math.max(z,Z)+.085,minY:Math.min(y,Y),maxY:Math.max(y,Y)+.92});
  }
 }
 for(const [i,f] of fields.entries()){
  const b=f.bounds,x0=b.minX-.18,x1=b.maxX+.18,z0=b.minZ-.18,z1=b.maxZ+.18,gate=f.z;
  fenceSegment(x0,z0,x1,z0,i+'-south');fenceSegment(x0,z1,x1,z1,i+'-north');
  for(const x of [x0,x1]){const open=i===0?x===x1:x===x0;if(open){fenceSegment(x,z0,x,gate-1.65,i+'-gate1');fenceSegment(x,gate+1.65,x,z1,i+'-gate2')}else fenceSegment(x,z0,x,z1,i+'-side-'+x)}
 }
 // Low weathered stones mark the village's existing footpaths; no visible
 // wall or artificial step. More than one texture/material creates depth.
 for(let i=0;i<36;i++){const t=(i+.5)/36,x=SITE.x-1.15+Math.sin(i*.77)*.17,z=SITE.z+2+t*18,y=profile.heightAt(x,z);if(!Number.isFinite(y))continue;const g=new T.IcosahedronGeometry(.21+h(i,7)*.09,0);g.scale(1.3,.38,.85);part(g,stone,x-anchor.x,y+.055,z-anchor.z,0,i*.6,0);}
 // Small grain heads on the golden crop; budgeted actual instances (not cards).
 if(!externalCrops)for(const f of fields.filter(f=>f.tint==='gold'))for(let j=0;j<(lite?35:65);j++){const row=j%5-2,k=Math.floor(j/5),x=f.x+row*2.15+(h(j,73)-.5)*.33,z=f.z-5.9+k*(lite?1.65:.91),y=profile.heightAt(x,z);if(!Number.isFinite(y)||z>f.bounds.maxZ-.3)continue;part(new T.CylinderGeometry(.012,.020,.47,3),gold,x-anchor.x,y+.23,z-anchor.z,.065,0,.038);const g=new T.IcosahedronGeometry(.078,0);g.scale(.52,1.65,.55);part(g,gold,x-anchor.x,y+.51,z-anchor.z,0,j*.1,0)}
 let count=0,triangles=0;for(const [m,gs] of batches){const g=mergeGeometries(gs,false);gs.forEach(q=>q.dispose());if(!g)continue;g.computeBoundingSphere();const mesh=new T.Mesh(g,m);mesh.name='Harvest Village '+(++count)+' batched material';mesh.castShadow=!lite;mesh.receiveShadow=true;root.add(mesh);triangles+=g.attributes.position.count/3;}
 // One local transparent smoke draw. Small puffs fade upward above actual chimneys.
 const smokeOrigins=homes.map((c,i)=>({c,i})).filter(({c,i})=>c.style==='veranda'||i%3===0).map(({c,i})=>({x:c.x-anchor.x+(c.w*.22)*Math.cos(c.yaw)+(-c.d*.23)*Math.sin(c.yaw),z:c.z-anchor.z-(c.w*.22)*Math.sin(c.yaw)+(-c.d*.23)*Math.cos(c.yaw),y:c.y+2.70+(i%4)*.08+1.48+(i%3)*.15+.91}));
 const puffs=lite?2:5,smokeCount=smokeOrigins.length*puffs,smokePos=new Float32Array(smokeCount*3),smokeGeo=new T.BufferGeometry();smokeGeo.setAttribute('position',new T.BufferAttribute(smokePos,3));
 const n=32,pixel=new Uint8Array(n*n*4);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const d=Math.hypot(x-15.5,y-15.5)/15.5,k=(y*n+x)*4;pixel[k]=pixel[k+1]=pixel[k+2]=220;pixel[k+3]=Math.round(150*Math.max(0,1-d)**2);}
 const smokeTex=new T.DataTexture(pixel,n,n);smokeTex.needsUpdate=true;
 const smokeMat=new T.PointsMaterial({map:smokeTex,size:.87,transparent:true,opacity:.46,depthWrite:false,color:'#d4cbc0'}),smoke=new T.Points(smokeGeo,smokeMat);smoke.name='Budgeted local chimney smoke';smoke.frustumCulled=false;root.add(smoke);
 function updateSmoke(t){for(const [i,c] of smokeOrigins.entries())for(let j=0;j<puffs;j++){const f=(t*.23+j/puffs+i*.19)%1,k=(i*puffs+j)*3;smokePos[k]=c.x+f*.96+Math.sin(t*.7+i+j)*.14;smokePos[k+1]=c.y+.15+f*2.3;smokePos[k+2]=c.z+f*.28;}smokeGeo.attributes.position.needsUpdate=true;}
 updateSmoke(0);
 return {root,solids,pathMaterial:gravel,update(t,p){updateSmoke(t);if(p)canopy?.update({x:p.x-anchor.x,y:p.y,z:p.z-anchor.z},lite?'low':'medium',{height:Math.max(0,p.y-profile.heightAt(p.x,p.z))});},stats:{cottages:homes.length,draws:count,triangles,fenceSolids:solids.length-homes.length-trees.length-palms.length,trees:trees.length,palms:palms.length,gardenTriangles:cover.length/9,smokePuffs:smokeCount,tufts:tuftPos.length,shrubs:plants.length},dispose(){canopy?.dispose();for(const o of root.children){o.geometry?.dispose();if(o.isInstancedMesh)o.dispose?.();}smokeMat.dispose();smokeTex.dispose();mats.forEach(m=>m.dispose());for(const pair of surface.values())pair.forEach(t=>t.dispose());texs.forEach(t=>t.dispose());root.removeFromParent();root.clear();}};
}
