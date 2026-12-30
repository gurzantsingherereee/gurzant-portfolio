// Original timber, masonry and grain detail, inspired by the pastoral reference.
// Geometry is batched by material and uses local coordinates for origin shifts.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {HARVEST_VILLAGE as SITE,HARVEST_WALK_PATHS} from './harvest-village-site.js';
import {createForestVegetation} from './forest-vegetation.js';
import {createGrassGeometry} from './grass-detail.js';
import {foliageUV,FOLIAGE_TILE} from './forest-foliage.js';
const h=(a,b)=>{const q=Math.sin(a*127.1+b*311.7)*43758.5453;return q-Math.floor(q)};
const homes=[{id:'west-thatch',x:-12,z:-21,w:7.2,d:5.9,roof:'thatch',yaw:0},{id:'east-tile',x:18,z:-24,w:6.6,d:6.4,roof:'tile',yaw:0},{id:'north-cottage',x:-14,z:36,w:7.6,d:6.0,roof:'thatch',yaw:Math.PI}];
function footprint(home,p){const x=SITE.x+home.x,z=SITE.z+home.z,rx=home.w/2+.60,rz=home.d/2+1.23;
 const b={id:'harvest-cottage-'+home.id,minX:x-rx,maxX:x+rx,minZ:z-rz,maxZ:z+rz};
 const y=[];for(const a of [b.minX,x,b.maxX])for(const c of [b.minZ,z,b.maxZ])y.push(p.heightAt(a,c));
 if(y.some(v=>!Number.isFinite(v))||Math.max(...y)-Math.min(...y)>.53||p.waterAt(x,z,Math.hypot(rx,rz)+.4)||p.continentalRoadNear?.(x,z,Math.hypot(rx,rz)+.4))return null;
 return {...home,x,z,y:Math.max(...y)+.035,bounds:{...b,minY:Math.min(...y)-.06,maxY:Math.max(...y)+5.55}};
}
export function planHarvestHomes(profile,occupied=[]){
 const out=[];for(const raw of homes){const q=footprint(raw,profile);if(!q)continue;const b=q.bounds;
 if([...occupied,...out.map(v=>v.bounds)].some(a=>a.minX<b.maxX+.6&&a.maxX>b.minX-.6&&a.minZ<b.maxZ+.6&&a.maxZ>b.minZ-.6))continue;
 out.push(q);}return out;
}
function texture(kind,n=96){
 const data=new Uint8Array(n*n*4);
 for(let j=0;j<n;j++)for(let i=0;i<n;i++){const noise=h(i,j),stripe=Math.sin(i*.96+2*Math.sin(j*.075)),grain=Math.sin(i*2.12+j*.08);let c;
 if(kind==='plaster'){const v=noise*27+h(Math.floor(i/5),Math.floor(j/5))*19;c=[190+v,174+v,141+v*.7]}
 else if(kind==='wood'){const v=stripe*13+grain*6+noise*11;c=[101+v,70+v*.7,43+v*.5]}
 else if(kind==='thatch'){const v=(Math.sin(i*2.8+j*.04)+stripe)*15+noise*20;c=[143+v,115+v*.9,64+v*.65]}
 else if(kind==='tile'){const seam=(i%12<1||j%16<2),v=h(Math.floor(i/12),Math.floor(j/16))*28+noise*8-(seam?25:0);c=[126+v,62+v*.6,40+v*.5]}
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
export function createHarvestVillageDetail(parent,{homes=[],fields=[],profile,anchor,lite=false}){
 const root=new T.Group();root.name='Harvest Village original textured cottage lane';parent.add(root);
 const texs=['plaster','wood','thatch','tile','stone','gravel'].map(k=>texture(k)),mats=[],batches=new Map(),solids=[],surface=new Map(texs.map(t=>[t,surfaceMaps(t)]));
 const mat=(color,map=null,extra={})=>{const pair=surface.get(map);const m=new T.MeshStandardMaterial({color,map,roughness:.96,...(pair?{normalMap:pair[0],roughnessMap:pair[1],normalScale:new T.Vector2(.48,.48)}:{}),...extra});mats.push(m);return m};
 const plaster=mat('#fff2dd',texs[0]),wood=mat('#b7a88c',texs[1]),dark=mat('#674e35',texs[1]),thatch=mat('#d5b786',texs[2]),tile=mat('#c4ada0',texs[3]),stone=mat('#c9c7b6',texs[4]),glass=mat('#536b68',null,{roughness:.26,metalness:.05}),door=mat('#b19a71',texs[1]),gravel=mat('#fff5e4',texs[5],{vertexColors:true}),gold=mat('#cdb278'),iron=mat('#3c3d34');
 function part(g,m,x,y,z,rz=0,ry=0,rx=0){const o=new T.Object3D();o.position.set(x,y,z);o.rotation.set(rx,ry,rz);o.updateMatrix();const q=g.index?g.toNonIndexed():g.clone();g.dispose();q.applyMatrix4(o.matrix);if(!batches.has(m))batches.set(m,[]);batches.get(m).push(q);}
 for(const home of homes){
  const {w,d,y,yaw}=home,ox=home.x-anchor.x,oz=home.z-anchor.z,cos=Math.cos(yaw),sin=Math.sin(yaw),wallH=2.65,roofRise=1.9;
  function box(x,Y,z,a,b,c,m,rz=0,rx=0){part(new T.BoxGeometry(a,b,c),m,ox+x*cos+z*sin,y+Y,oz-x*sin+z*cos,rz,yaw,rx)}
  function beam(ax,ay,az,bx,by,bz,width,m){const A=new T.Vector3(ox+ax*cos+az*sin,y+ay,oz-ax*sin+az*cos),B=new T.Vector3(ox+bx*cos+bz*sin,y+by,oz-bx*sin+bz*cos),q=B.clone().sub(A),o=new T.Object3D();o.position.copy(A).add(B).multiplyScalar(.5);o.quaternion.setFromUnitVectors(new T.Vector3(0,1,0),q.clone().normalize());o.updateMatrix();const src=new T.BoxGeometry(width,q.length(),width),g=src.toNonIndexed();src.dispose();g.applyMatrix4(o.matrix);if(!batches.has(m))batches.set(m,[]);batches.get(m).push(g)}
  // Masonry foundations seat against surveyed terrain, with no floating wall.
  box(0,-.22,0,w+.20,.54,d+.14,stone);box(0,wallH/2+.06,0,w,wallH,d,plaster);
  for(const sx of [-1,1])for(const sz of [-1,1])box(sx*(w/2-.08),1.36,sz*(d/2+.045),.17,2.75,.17,dark);
  for(const sz of [-1,1]){
   const z=sz*(d/2+.058);for(const H of [.23,1.22,2.63])box(0,H,z,w+.06,.14,.11,dark);
   for(const x of [-w/4,0,w/4])box(x,1.43,z,.14,2.45,.13,wood);
   for(const side of [-1,1])beam(side*w*.48,.30,z,side*w*.26,1.21,z,.13,dark);
   // Recessed panes with individual mullions and projecting sills.
   for(const x of [-w*.30,w*.30]){box(x,1.55,z+(sz*.035),1.02,.96,.05,dark);box(x,1.55,z+sz*.072,.82,.78,.024,glass);for(const xx of [-.38,0,.38])box(x+xx,1.55,z+sz*.092,.065,.81,.07,wood);for(const yy of [-.37,0,.37])box(x,1.55+yy,z+sz*.092,.85,.065,.07,wood);box(x,1.06,z+sz*.14,1.13,.10,.31,stone);}
   // End gables are real triangular plaster panels and timber rafters.
   const g=new T.BufferGeometry();const k=[-w/2,wallH,0,w/2,wallH,0,0,wallH+roofRise,0];g.setAttribute('position',new T.Float32BufferAttribute(sz===1?k:[...k.slice(6),...k.slice(3,6),...k.slice(0,3)],3));g.setAttribute('uv',new T.Float32BufferAttribute([0,0,1,0,.5,1],2));g.computeVertexNormals();part(g,plaster,ox+z*sin,y,oz+z*cos,0,yaw);
   beam(-w/2,wallH,z,0,wallH+roofRise,z,.14,dark);beam(w/2,wallH,z,0,wallH+roofRise,z,.14,dark);beam(0,wallH,z,0,wallH+roofRise,z,.12,dark);beam(-w*.32,wallH+.04,z,0,wallH+roofRise*.67,z,.105,wood);beam(w*.32,wallH+.04,z,0,wallH+roofRise*.67,z,.105,wood);
  }
  for(const sx of [-1,1])for(const H of [.27,1.18,2.64])box(sx*(w/2+.06),H,0,.12,.13,d,dark);
  for(const sx of [-1,1])for(const z of [-d*.28,0,d*.28])box(sx*(w/2+.07),1.3,z,.12,2.55,.12,wood);
  const half=w/2+.45,roofTop=wallH+roofRise+.12,roofEdge=wallH-.13,angle=Math.atan2(roofTop-roofEdge,half),len=Math.hypot(half,roofTop-roofEdge),rm=home.roof==='thatch'?thatch:tile;
  for(const sx of [-1,1]){
   // Multiple overlapping textured strips avoid a single smooth toy roof.
   const n=home.roof==='thatch'?7:9;for(let i=0;i<n;i++){const t=(i+.5)/n,x=sx*half*t,H=roofTop-(roofTop-roofEdge)*t;box(x,H,0,len/n+.065,home.roof==='thatch'?.20:.105,d+.85,rm,-sx*angle);if(!lite||i%2===0)box(x,H-.08,d/2+.44,len/n,.10,.11,dark,-sx*angle)}
   for(let i=0;i<9;i++)box(sx*half,roofEdge-.07,-d/2+i*(d/8),.29,.19,.11,wood);
  }
  box(0,roofTop+.035,0,.23,.17,d+.97,rm);
  box(w*.21,wallH+roofRise*.73,-d*.27,.52,2.65,.55,stone);box(w*.21,wallH+roofRise*.73+1.35,-d*.27,.70,.15,.72,stone);
  const f=d/2+.084;box(0,1.14,f,1.01,2.20,.08,dark);box(0,1.13,f+.055,.85,2.04,.06,door);for(let i=-2;i<=2;i++)box(i*.15,1.13,f+.105,.029,2.02,.022,dark);box(.32,1.12,f+.12,.072,.055,.045,iron);
  box(0,.08,f+.22,1.35,.19,.55,stone);for(const x of [-.85,.85]){box(x,1.12,f+.47,.12,2.25,.14,dark);box(x,2.27,f+.45,.30,.13,.22,wood);}
  box(0,2.43,f+.40,1.9,.15,.97,rm,0,.14);
  // Small shutter planks, covered porch and warm window planter.
  for(const x of [-w*.30,w*.30]){box(x,.91,f+.17,.95,.18,.26,wood);for(const side of [-1,1])box(x+side*.57,1.54,f+.06,.20,.89,.08,door);}
  solids.push(home.bounds);
 }
 // Existing original botanically modelled broadleaf geometry, not cone props.
 const segmentDistance=(x,z,a,b)=>{const dx=b.x-a.x,dz=b.z-a.z,t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1)));return Math.hypot(x-a.x-t*dx,z-a.z-t*dz)};
 const trees=[];for(const [i,[u,v]] of [[-29,-25],[30,-13],[-31,20],[32,25],[-24,37],[4,65],[40,18],[-32,1],[5.8,8],[-12,-6],[13,5]].entries()){
  const x=SITE.x+u,z=SITE.z+v,y=profile.heightAt(x,z),scale=.62+h(i,92)*.25;
  if(!Number.isFinite(y)||profile.waterAt(x,z,3)||profile.continentalRoadNear?.(x,z,3)||[...homes.map(q=>q.bounds),...fields.map(q=>q.bounds)].some(b=>Math.hypot(Math.max(b.minX-x,x-b.maxX,0),Math.max(b.minZ-z,z-b.maxZ,0))<3.4)||HARVEST_WALK_PATHS.some(path=>path.slice(1).some((q,j)=>segmentDistance(x,z,path[j],q)<2.7)))continue;
  trees.push({id:'harvest-oak-'+i,x:x-anchor.x,y,z:z-anchor.z,kind:'broadleaf',yaw:i*2.19,scale});
  const r=.32*scale;solids.push({id:'harvest-oak-'+i,minX:x-r,maxX:x+r,minZ:z-r,maxZ:z+r,minY:y,maxY:y+11*scale});
 }
 // Meadow and field-edge geometry, deliberately concentrated around the
 // geometry you can reach; no new full terrain population. Individual
 // real grass blades instance in one draw instead of giant flat color patches.
 const tuftPos=[],plants=[],safe=(x,z,r=.3)=>!profile.waterAt(x,z,r)&&!profile.continentalRoadNear?.(x,z,r)&&homes.every(q=>Math.hypot(Math.max(q.bounds.minX-x,x-q.bounds.maxX,0),Math.max(q.bounds.minZ-z,z-q.bounds.maxZ,0))>r);
 const routes=HARVEST_WALK_PATHS.flatMap(path=>path.slice(1).map((b,j)=>[path[j],b]));
 const pushTuft=(x,z,tint,scale,yStretch)=>{const y=profile.heightAt(x,z);if(!Number.isFinite(y))return;tuftPos.push({x:x-anchor.x,y:y+.025,z:z-anchor.z,tint,scale,yStretch})};
 for(const [fi,f] of fields.entries())for(let row=-2;row<=2;row++)for(let k=0;k<(lite?24:44);k++){const x=f.x+row*2.15+(h(fi*7+k,row+80)-.5)*.62,z=f.z-5.95+k*(11.9/(lite?24:44))+(h(k,row+91)-.5)*.22;pushTuft(x,z,f.tint==='gold'?'#dfc36a':'#6f913d',.55+h(k,row+73)*.3,1.65+h(k,row+23)*.45);}
 for(const [i,[a,b]] of routes.entries()){const n=lite?6:14;for(let j=0;j<n;j++){const t=(j+.15+h(i,j)*.7)/n,dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz);for(const side of [-1,1]){const r=1.1+h(i*3+j,side+61)*.83,x=a.x+dx*t+dz/len*r*side,z=a.z+dz*t-dx/len*r*side;if(!safe(x,z,.4)||routes.some(([c,d])=>segmentDistance(x,z,c,d)<.8))continue;pushTuft(x,z,j%4?'#718a43':'#a2af5a',.62+h(j,i)*.65,1.1+h(i,j)*.4);}}}
 for(const [i,c] of homes.entries())for(let j=0;j<10;j++){const x=c.x+(j%2?-1:1)*(c.w/2+1+h(i,j)*1.1),z=c.z-c.d*.42+(j/9)*c.d*.84;if(!safe(x,z,.55)||routes.some(([a,b])=>segmentDistance(x,z,a,b)<1.5))continue;const y=profile.heightAt(x,z);plants.push({id:'harvest-shrub-'+i+'-'+j,x:x-anchor.x,z:z-anchor.z,y,kind:j%3===0?'fern':'shrub',scale:.42+h(i,j)*.4,yaw:j*1.94});}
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
  const each=lite?22:34,cloud=new T.InstancedMesh(card,leafMat,trees.length*each);cloud.name='Harvest broadleaf layered crown clusters';const leaf=new T.Object3D();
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
 for(const f of fields.filter(f=>f.tint==='gold'))for(let j=0;j<(lite?35:65);j++){const row=j%5-2,k=Math.floor(j/5),x=f.x+row*2.15+(h(j,73)-.5)*.33,z=f.z-5.9+k*(lite?1.65:.91),y=profile.heightAt(x,z);if(!Number.isFinite(y)||z>f.bounds.maxZ-.3)continue;part(new T.CylinderGeometry(.012,.020,.47,3),gold,x-anchor.x,y+.23,z-anchor.z,.065,0,.038);const g=new T.IcosahedronGeometry(.078,0);g.scale(.52,1.65,.55);part(g,gold,x-anchor.x,y+.51,z-anchor.z,0,j*.1,0)}
 let count=0,triangles=0;for(const [m,gs] of batches){const g=mergeGeometries(gs,false);gs.forEach(q=>q.dispose());if(!g)continue;g.computeBoundingSphere();const mesh=new T.Mesh(g,m);mesh.name='Harvest Village '+(++count)+' batched material';mesh.castShadow=!lite;mesh.receiveShadow=true;root.add(mesh);triangles+=g.attributes.position.count/3;}
 // One local transparent smoke draw. Small puffs fade upward above actual chimneys.
 const smokeOrigins=homes.map(c=>({x:c.x-anchor.x+(c.w*.21)*Math.cos(c.yaw)+(-c.d*.27)*Math.sin(c.yaw),z:c.z-anchor.z-(c.w*.21)*Math.sin(c.yaw)+(-c.d*.27)*Math.cos(c.yaw),y:c.y+5.46}));
 const puffs=lite?2:5,smokeCount=smokeOrigins.length*puffs,smokePos=new Float32Array(smokeCount*3),smokeGeo=new T.BufferGeometry();smokeGeo.setAttribute('position',new T.BufferAttribute(smokePos,3));
 const n=32,pixel=new Uint8Array(n*n*4);for(let y=0;y<n;y++)for(let x=0;x<n;x++){const d=Math.hypot(x-15.5,y-15.5)/15.5,k=(y*n+x)*4;pixel[k]=pixel[k+1]=pixel[k+2]=220;pixel[k+3]=Math.round(150*Math.max(0,1-d)**2);}
 const smokeTex=new T.DataTexture(pixel,n,n);smokeTex.needsUpdate=true;
 const smokeMat=new T.PointsMaterial({map:smokeTex,size:.87,transparent:true,opacity:.46,depthWrite:false,color:'#d4cbc0'}),smoke=new T.Points(smokeGeo,smokeMat);smoke.name='Budgeted local chimney smoke';smoke.frustumCulled=false;root.add(smoke);
 function updateSmoke(t){for(const [i,c] of smokeOrigins.entries())for(let j=0;j<puffs;j++){const f=(t*.23+j/puffs+i*.19)%1,k=(i*puffs+j)*3;smokePos[k]=c.x+f*.96+Math.sin(t*.7+i+j)*.14;smokePos[k+1]=c.y+.15+f*2.3;smokePos[k+2]=c.z+f*.28;}smokeGeo.attributes.position.needsUpdate=true;}
 updateSmoke(0);
 return {root,solids,pathMaterial:gravel,update(t,p){updateSmoke(t);if(p)canopy?.update({x:p.x-anchor.x,y:p.y,z:p.z-anchor.z},lite?'low':'medium',{height:Math.max(0,p.y-profile.heightAt(p.x,p.z))});},stats:{cottages:homes.length,draws:count,triangles,fenceSolids:solids.length-homes.length-trees.length,trees:trees.length,smokePuffs:smokeCount,tufts:tuftPos.length,shrubs:plants.length},dispose(){canopy?.dispose();for(const o of root.children){o.geometry?.dispose();if(o.isInstancedMesh)o.dispose?.();}smokeMat.dispose();smokeTex.dispose();mats.forEach(m=>m.dispose());for(const pair of surface.values())pair.forEach(t=>t.dispose());texs.forEach(t=>t.dispose());root.removeFromParent();root.clear();}};
}
