// A physically sampled, local country town: actual two connected road loops,
// plaza and foot lanes; original shared GLB kit and original paving details.
// No macro route or claim of traversable continent roads.
import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {createBazaarFrontage} from './old-bazaar.js';
import {originalPaverPBR} from './road-materials.js';
import {createForestVegetation,FOREST_PLANT_DIMENSIONS} from './forest-vegetation.js';
import {createColliderQuery} from './spatial-colliders.js';
import {createHarvestGreenSteps} from './harvest-green-steps.js';
import {HARVEST_VILLAGE as SITE} from './harvest-village-site.js';
import {HARVEST_TOWN,HARVEST_TOWN_BOUNDS,HARVEST_RESIDENTIAL,surveyHarvestTown,nearestHarvestRoad,harvestRoadNear,inHarvestTown} from './harvest-town-layout.js';
const CELL=8,inside=(b,x,z,p=0)=>x>b.minX-p&&x<b.maxX+p&&z>b.minZ-p&&z<b.maxZ+p;
const hash=(x,z)=>{let h=(Math.imul(x,1836311903)^Math.imul(z,2971215073))|0;h=Math.imul(h^(h>>>16),0x45d9f3b);return((h^(h>>>16))>>>0)/4294967296;};
function pavementTexture(){const n=128,data=new Uint8Array(n*n*4);for(let j=0;j<n;j++)for(let i=0;i<n;i++){const v=87+hash(i,j)*30+8*Math.sin(i*.39+j*.7)+5*Math.sin(i*.73-j*.19),k=(j*n+i)*4;data[k]=v;data[k+1]=v*.97;data[k+2]=v*.91;data[k+3]=255}const t=new T.DataTexture(data,n,n);t.colorSpace=T.SRGBColorSpace;t.wrapS=t.wrapT=T.RepeatWrapping;t.magFilter=T.LinearFilter;t.minFilter=T.LinearMipmapLinearFilter;t.generateMipmaps=true;t.needsUpdate=true;return t;}
function buildPaving(profile,plan){
 const bins=new Map(),parts={road:[],walk:[],plaza:[],mark:[]},uvs={road:[],walk:[],plaza:[],mark:[]};
 let tris=0;
 function triangle(a,b,c,kind,id){const pts=[a,b,c],cross=(b[0]-a[0])*(c[2]-a[2])-(b[2]-a[2])*(c[0]-a[0]);if(cross>0){const q=pts[1];pts[1]=pts[2];pts[2]=q;}
  for(const p of pts){parts[kind].push(p[0]-SITE.x,p[1],p[2]-SITE.z);uvs[kind].push((p[0]-SITE.x)/3.6,(p[2]-SITE.z)/3.6)}
  if(kind==='mark')return;tris++;
  const box={minX:Math.min(...pts.map(p=>p[0])),maxX:Math.max(...pts.map(p=>p[0])),minZ:Math.min(...pts.map(p=>p[2])),maxZ:Math.max(...pts.map(p=>p[2]))},t={pts,...box,kind,id};
  for(let x=Math.floor(box.minX/CELL);x<=Math.floor(box.maxX/CELL);x++)for(let z=Math.floor(box.minZ/CELL);z<=Math.floor(box.maxZ/CELL);z++){const k=x+':'+z,a=bins.get(k)||[];a.push(t);bins.set(k,a);}
 }
 const point=(x,z,dy)=>[x,profile.heightAt(x,z)+dy,z];
 function strip(path,width,kind,dy,offset=0,marks=false){const q=path.points,n=q.length,closed=path.closed;let dist=0;
  const pair=q.map((p,i)=>{const a=q[i===0&&closed?n-2:Math.max(0,i-1)],b=q[i===n-1&&closed?1:Math.min(n-1,i+1)],dx=b.x-a.x,dz=b.z-a.z,l=Math.hypot(dx,dz)||1;
   return [point(p.x+dz/l*(offset-width/2),p.z-dx/l*(offset-width/2),dy),point(p.x+dz/l*(offset+width/2),p.z-dx/l*(offset+width/2),dy)];});
  for(let i=1;i<n;i++){const [a,b]=pair[i-1],[c,d]=pair[i];triangle(a,c,b,kind,path.id);triangle(c,d,b,kind,path.id);
   if(marks&&!path.id.endsWith('link')){const a=q[i-1],b=q[i],len=Math.hypot(b.x-a.x,b.z-a.z);if(Math.floor(dist/4)%2===0&&Math.abs(a.x-SITE.x)>4){const dx=(b.x-a.x)/len,dz=(b.z-a.z)/len,m=.045,pa=point(a.x+dz*m,a.z-dx*m,.105),pb=point(a.x-dz*m,a.z+dx*m,.105),pc=point(b.x+dz*m,b.z-dx*m,.105),pd=point(b.x-dz*m,b.z+dx*m,.105);triangle(pa,pc,pb,'mark');triangle(pc,pd,pb,'mark');}dist+=len;}
  }
 }
 for(const path of plan.roads){strip(path,path.width,'road',.078,0,true);for(const side of [-1,1])strip(path,1.5,'walk',.060,side*(path.width/2+.75));}
 // Resample authored pedestrian approach paths at <=1 metre.
 for(const p of plan.paths){const pts=[];for(let i=1;i<p.points.length;i++){const a=p.points[i-1],b=p.points[i],n=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z));for(let j=0;j<n;j++)pts.push({x:a.x+(b.x-a.x)*j/n,z:a.z+(b.z-a.z)*j/n});}pts.push(p.points.at(-1));strip({...p,points:pts},p.width,'walk',.067);}
 function rectangle(b,kind,dy,id,step=1.4){for(let x=b.minX;x<b.maxX-.001;x+=step)for(let z=b.minZ;z<b.maxZ-.001;z+=step){const xx=Math.min(x+step,b.maxX),zz=Math.min(z+step,b.maxZ),a=point(x,z,dy),c=point(xx,z,dy),d=point(x,zz,dy),e=point(xx,zz,dy);triangle(a,d,c,kind,id);triangle(c,d,e,kind,id);}}
 rectangle(plan.plaza,'plaza',.062,'harvest-public-square',1.8);
 // Central community green retains natural ground and has two real foot lanes
 // along its perimeter, leaving a grassy centre rather than another paved box.
 for(const x of [-13,13])rectangle({minX:SITE.x+x-1,maxX:SITE.x+x+1,minZ:plan.green.minZ,maxZ:plan.green.maxZ},'walk',.067,'harvest-community-green-walk',1.2);
 for(const z of [-238,-213])rectangle({minX:plan.green.minX,maxX:plan.green.maxX,minZ:SITE.z+z-1,maxZ:SITE.z+z+1},'walk',.067,'harvest-community-green-walk',1.2);
 // Junction caps meet the two loop approaches exactly, obscure overlapping
 // equal-height strip edges, and are themselves included in physical sampler.
 for(const [x,z] of [[0,-35],[0,-60],[-29,-142],[-29,-166],[29,-142],[29,-166],[-63,-205],[63,-205],[-63,-246],[63,-246]])rectangle({minX:SITE.x+x-3.7,maxX:SITE.x+x+3.7,minZ:SITE.z+z-3.7,maxZ:SITE.z+z+3.7},'road',.098,'harvest-link-junction',1.1);
 // Real painted zebra strips on the road outside village, not props in lane.
 for(const z of [-43,-53])for(let x=-2.9;x<=2.9;x+=.92)rectangle({minX:SITE.x+x,maxX:SITE.x+x+.43,minZ:SITE.z+z-.68,maxZ:SITE.z+z+.68},'mark',.114,'harvest-crossing',.8);
 function sample(x,z){
  if(!inHarvestTown(x,z,3))return null;let best=null;
  for(const t of bins.get(Math.floor(x/CELL)+':'+Math.floor(z/CELL))||[]){if(x<t.minX-.00001||x>t.maxX+.00001||z<t.minZ-.00001||z>t.maxZ+.00001)continue;const [a,b,c]=t.pts,dx=b[0]-a[0],dz=b[2]-a[2],ex=c[0]-a[0],ez=c[2]-a[2],det=dx*ez-dz*ex;if(Math.abs(det)<1e-9)continue;const X=x-a[0],Z=z-a[2],u=(X*ez-Z*ex)/det,v=(dx*Z-dz*X)/det;if(u<-.00001||v<-.00001||u+v>1.00001)continue;
   const y=a[1]+u*(b[1]-a[1])+v*(c[1]-a[1]);if(!best||y>best.y)best={x,z,y,kind:t.kind==='road'?'road':t.kind==='plaza'?'plaza':'sidewalk',material:t.kind==='road'?'asphalt':'paver',roadId:t.id};
  }return best;
 }
 const geometries={};for(const k of Object.keys(parts)){const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(parts[k],3));g.setAttribute('uv',new T.Float32BufferAttribute(uvs[k],2));g.computeVertexNormals();g.computeBoundingSphere();geometries[k]=g;}
 return{geometries,sample,tris};
}
function signs(homes,root){
 homes=homes.filter(h=>h.label);const rows=Math.ceil(homes.length/2);
 if(typeof document==='undefined')return null;const canvas=document.createElement('canvas');canvas.width=1024;canvas.height=rows*128;const ctx=canvas.getContext('2d');if(!ctx)return null;
 const cols=['#3f5145','#8e6540','#4c6872','#74504a'];for(let i=0;i<homes.length;i++){const j=i%2,k=Math.floor(i/2),x=j*512,y=k*128;ctx.fillStyle=cols[i%4];ctx.fillRect(x,y,512,128);ctx.fillStyle='#f8e3bb';ctx.fillRect(x+10,y+10,492,2);ctx.fillRect(x+10,y+116,492,2);ctx.font='bold 42px Georgia';ctx.textAlign='center';ctx.fillText(homes[i].label,x+256,y+74);}
 const tex=new T.CanvasTexture(canvas);tex.colorSpace=T.SRGBColorSpace;const positions=[],uv=[];
 homes.forEach((h,i)=>{const c=Math.cos(h.yaw),s=Math.sin(h.yaw),f=(['House_2','House_3','House_4','House_Dhaba'].includes(h.model)?5.04:4.10)*h.scale+.08,w=3.30*h.scale,hh=.68*h.scale,y=h.y+2.86*h.scale;
  const pt=(u,v)=>[h.x-SITE.x+u*c+f*s,y+v,h.z-SITE.z-u*s+f*c],p=[pt(-w/2,-hh/2),pt(w/2,-hh/2),pt(w/2,hh/2),pt(-w/2,hh/2)],a=(i%2)/2,b=1-(Math.floor(i/2)+1)/rows;
  for(const k of [0,1,2,0,2,3]){positions.push(...p[k]);uv.push(a+([1,2].includes(k)?.5:0),b+([2,3].includes(k)?1/rows:0));}
 });
 const g=new T.BufferGeometry();g.setAttribute('position',new T.Float32BufferAttribute(positions,3));g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.computeVertexNormals();const m=new T.MeshStandardMaterial({map:tex,roughness:.84,side:T.DoubleSide});const mesh=new T.Mesh(g,m);mesh.name='Original fictional Harvest shopfront names';root.add(mesh);return{dispose(){g.dispose();m.dispose();tex.dispose();mesh.removeFromParent();}};
}
function batchFrontage(root,group,lite){
 const batches=new Map(),owned=[],matrix=new T.Matrix4(),local=new T.Matrix4();group.updateMatrixWorld(true);
 const inverse=group.matrixWorld.clone().invert(),sources=[];
 group.traverse(o=>{if(!o.isMesh||Array.isArray(o.material))return;
  const attrs=Object.keys(o.geometry.attributes).sort().join(',');local.multiplyMatrices(inverse,o.matrixWorld);
  // Material batch within three spatial sectors; the native camera can
  // cull an entire far neighbourhood without changing any source mesh.
  for(let i=0,n=o.isInstancedMesh?o.count:1;i<n;i++){if(o.isInstancedMesh)o.getMatrixAt(i,matrix);else matrix.identity();matrix.premultiply(local);const z=matrix.elements[14],sector=z> -153?'market':z> -235?'residential-central':'residential-north',key=sector+':'+o.material.uuid+':'+attrs,b=batches.get(key)||{material:o.material,geos:[]};batches.set(key,b);const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();g.applyMatrix4(matrix);b.geos.push(g);}
  sources.push(o);
 });
 const merged=new T.Group();merged.name='Material-batched original Harvest GLB frontages';
 for(const b of batches.values()){const g=mergeGeometries(b.geos,false);b.geos.forEach(x=>x.dispose());if(!g){owned.forEach(g=>g.dispose());return null;}g.computeBoundingSphere();owned.push(g);const mesh=new T.Mesh(g,b.material);mesh.castShadow=!lite;mesh.receiveShadow=!lite;merged.add(mesh);}
 if(!owned.length)return null;root.add(merged);group.visible=false;sources.forEach(o=>{if(o.isInstancedMesh)o.dispose()});return{root:merged,dispose(){merged.removeFromParent();owned.forEach(g=>g.dispose())}};
}
export function createHarvestTown(scene,{profile,tier='low',physicalTileAt=()=>null,occupied=[],frontageFactory=createBazaarFrontage,roadMaterial=null}={}){
 const plan=surveyHarvestTown(profile,occupied),plantIndex=createColliderQuery({cell:16}),plantRows=(plan?.landscape.vegetation||[]).map(p=>({minX:p.x-p.radius,maxX:p.x+p.radius,minZ:p.z-p.radius,maxZ:p.z+p.radius,plant:p}));plantIndex.sync(plantRows);const root=new T.Group();root.name='Harvest Town · physically connected market streets';scene.add(root);let current=tier,active=null,closed=false,generation=0,origin={x:0,z:0},ready=Promise.resolve(false);
 function load(){const token=++generation,group=new T.Group();group.position.set(SITE.x-origin.x,0,SITE.z-origin.z);root.add(group);const pav=buildPaving(profile,plan),maps=originalPaverPBR(),asphaltTex=roadMaterial?null:pavementTexture(),asphalt=roadMaterial||new T.MeshStandardMaterial({map:asphaltTex,roughness:.93}),paver=new T.MeshStandardMaterial({color:'#dbcfb9',map:maps.map,roughness:.84,normalMap:maps.normal,roughnessMap:maps.arm,aoMap:maps.arm,normalScale:new T.Vector2(.33,.33)}),mark=new T.MeshStandardMaterial({color:'#e2d6bb',roughness:1});
  const mats={road:asphalt,walk:paver,plaza:paver,mark},meshNames={road:'Harvest two-loop arterial pavement',walk:'Harvest connected public foot lanes',plaza:'Harvest public market square paving',mark:'Harvest painted centre marks and crossings'};
  for(const [k,g] of Object.entries(pav.geometries)){const mesh=new T.Mesh(g,mats[k]);mesh.name=meshNames[k];mesh.receiveShadow=current!=='low';group.add(mesh);}
  const local=q=>({...q,x:q.x-SITE.x,z:q.z-SITE.z});
  const all=[...plan.houses,...plan.props],kit=frontageFactory(group,all.map(local),current==='low');
  // Survey-reconciled foundations seat the GLB model bases; small slab is
  // below pedestrian step height and within the actual exterior collider.
  const foundationMat=new T.MeshStandardMaterial({color:'#a39a84',roughness:1}),geo=[];
  for(const h of plan.houses){const b=h.bounds,w=b.maxX-b.minX,d=b.maxZ-b.minZ,height=h.y-b.minY;const g=new T.BoxGeometry(w,height,d);g.translate((b.minX+b.maxX)/2-SITE.x,b.minY+height/2,(b.minZ+b.maxZ)/2-SITE.z);geo.push(g);}
  const foundationG=mergeGeometries(geo);geo.forEach(g=>g.dispose());const foundation=new T.Mesh(foundationG,foundationMat);foundation.name='Ground-seated Harvest storefront foundations';group.add(foundation);
  const solids=[],signage=signs(plan.houses,group);
  // Low fountain and seated raised garden edges give the real public square
  // a focal point; all raised permanent masses have matching obstacles.
  const stone=new T.MeshStandardMaterial({color:'#cbbda2',roughness:.89}),water=new T.MeshStandardMaterial({color:'#6b9fa4',roughness:.36,metalness:.08}),garden=new T.MeshStandardMaterial({color:'#66854e',roughness:.97}),bench=new T.MeshStandardMaterial({color:'#795637',roughness:.85}),furn=[];
  function prop(g,m,x,z,y,id,w,d,h){const o=new T.Mesh(g,m);o.position.set(x,y,z);group.add(o);furn.push(o);if(id)solids.push({id:'harvest-'+id,kind:'harvest-town-square',minX:SITE.x+x-w/2,maxX:SITE.x+x+w/2,minZ:SITE.z+z-d/2,maxZ:SITE.z+z+d/2,minY:y-h/2,maxY:y+h/2});}
  const ground=(x,z)=>pav.sample(SITE.x+x,SITE.z+z)?.y??profile.heightAt(SITE.x+x,SITE.z+z);
  const gardenTrees=[];const y=ground(0,-101);prop(new T.CylinderGeometry(4.2,4.2,.52,32),stone,0,-101,y+.24,'fountain-base',8.4,8.4,.52);
  prop(new T.CylinderGeometry(3.8,3.8,.035,32),water,0,-101,y+.505);prop(new T.CylinderGeometry(.72,1.1,1.35,18),stone,0,-101,y+1.02,'fountain-centre',2.2,2.2,1.35);
  for(const x of [-10,10])for(const z of [-111,-91]){const y=ground(x,z);prop(new T.BoxGeometry(3.1,.42,2),stone,x,z,y+.21,'garden-'+x+':'+z,3.1,2,.42);prop(new T.BoxGeometry(2.88,.09,1.78),garden,x,z,y+.44);const scale=.74+((x+z+250)%7)*.025;gardenTrees.push({id:'harvest-square-broadleaf-'+x+':'+z,kind:'broadleaf',x,y:y+.48,z,scale,yaw:x*.17+z*.08});solids.push({id:'harvest-square-tree-'+x+':'+z,kind:'harvest-town-tree',minX:SITE.x+x-.28,maxX:SITE.x+x+.28,minZ:SITE.z+z-.28,maxZ:SITE.z+z+.28,minY:y+.42,maxY:y+.48+FOREST_PLANT_DIMENSIONS.broadleaf.height*scale});const by=ground(x,z+2.05);prop(new T.BoxGeometry(2.25,.13,.54),bench,x,z+2.05,by+.45,'bench-'+x+':'+z,2.25,.54,.90);for(const dx of [-.82,.82])prop(new T.BoxGeometry(.13,.40,.39),stone,x+dx,z+2.05,by+.20);}
  // Original broadleaf trees line the quiet residential green, with measured
  // ground-seated benches and small trunks; no objects intrude on walk lanes.
  for(const x of [-8,8])for(const z of [-231,-220]){const y=ground(x,z),scale=.59+((x+z+250)%4)*.045;gardenTrees.push({id:'harvest-residential-tree-'+x+':'+z,kind:'broadleaf',x,z,y,scale,yaw:x*.12+z*.07});solids.push({id:'harvest-residential-tree-'+x+':'+z,kind:'harvest-town-tree',minX:SITE.x+x-.25,maxX:SITE.x+x+.25,minZ:SITE.z+z-.25,maxZ:SITE.z+z+.25,minY:y,maxY:y+FOREST_PLANT_DIMENSIONS.broadleaf.height*scale});const bz=z+2.3,by=ground(x,bz);prop(new T.BoxGeometry(2.0,.13,.52),bench,x,bz,by+.43,'residential-bench-'+x+':'+z,2.0,.52,.83);for(const dx of [-.74,.74])prop(new T.BoxGeometry(.12,.37,.38),stone,x+dx,bz,by+.19);}
  // Surveyed planting occupies only clear dry land. Tree trunks and low
  // hedges become physical local solids, shared foliage remains instanced.
  for(const p of plan.landscape.vegetation){gardenTrees.push({...p,x:p.x-SITE.x,z:p.z-SITE.z});solids.push(p.solid);}
  // Two small shaded rest places hide neither the road nor portfolio work.
  // Raised awnings are above head height; each supporting post is collidable.
  const shade=new T.MeshStandardMaterial({color:'#b88954',roughness:.88}),shadeRoof=new T.MeshStandardMaterial({color:'#8d623e',roughness:.94});
  for(const x of [-13,13]){const z=-101,y=ground(x,z);for(const dx of [-1.8,1.8])for(const dz of [-1.15,1.15]){const xx=x+dx,zz=z+dz,yy=ground(xx,zz);prop(new T.CylinderGeometry(.085,.10,2.55,8),shade,xx,zz,yy+1.27,'market-shade-post-'+x+':'+dx+':'+dz,.20,.20,2.55);}
   prop(new T.BoxGeometry(4.1,.16,2.65),shadeRoof,x,z,y+2.66,'market-shade-roof-'+x,4.1,2.65,.16);for(let i=-3;i<=3;i++)prop(new T.BoxGeometry(.065,.14,2.74),shade,x+i*.55,z,y+2.78);
   const bz=z+.45,by=ground(x,bz);prop(new T.BoxGeometry(2.4,.13,.52),bench,x,bz,by+.43,'market-shade-bench-'+x,2.4,.52,.83);for(const dx of [-.9,.9])prop(new T.BoxGeometry(.12,.37,.38),stone,x+dx,bz,by+.19);
  }
  // Combine courtyard furniture into one draw per material rather than one
  // draw per planter/leg. Their surveyed collision records remain unchanged.
  const furnitureBatches=new Map();for(const o of furn){o.updateMatrix();const g=o.geometry.index?o.geometry.toNonIndexed():o.geometry.clone();g.applyMatrix4(o.matrix);const list=furnitureBatches.get(o.material)||[];list.push(g);furnitureBatches.set(o.material,list);o.removeFromParent();o.geometry.dispose();}
  furn.length=0;for(const [m,gs] of furnitureBatches){const g=mergeGeometries(gs);gs.forEach(q=>q.dispose());const o=new T.Mesh(g,m);o.receiveShadow=current!=='low';group.add(o);furn.push(o);}
  const grove=createForestVegetation(group,gardenTrees,{tier:current});
  const danceStage=createHarvestGreenSteps(group,{profile,plan,solids,tier:current});if(danceStage)solids.push(...danceStage.colliders);
  active={group,pav,kit,solids,signage,grove,danceStage,batch:null,mats,maps,asphaltTex,asphalt,paver,mark,foundationG,foundationMat,furn,materials:[stone,water,garden,bench,shade,shadeRoof],visible:false};
  ready=Promise.resolve(kit.ready).then(g=>{if(!active||token!==generation||!g)return false;let meshes=0;g.traverse(o=>{if(o.isMesh&&o.visible)meshes++});if(!meshes)return false;active.batch=batchFrontage(group,g,current==='low');active.visible=true;active.solids.push(...all.map(q=>q.bounds));return true;}).catch(()=>false);
 }
 function unload(){generation++;if(!active)return;const a=active;active=null;a.danceStage?.dispose();a.grove?.dispose();a.batch?.dispose();a.kit.dispose();a.signage?.dispose();a.group.removeFromParent();for(const g of Object.values(a.pav.geometries))g.dispose();a.foundationG.dispose();a.foundationMat.dispose();for(const o of a.furn)o.geometry.dispose();a.materials.forEach(m=>m.dispose());a.paver.dispose();a.mark.dispose();Object.values(a.maps).forEach(t=>t.dispose());if(a.asphaltTex){a.asphaltTex.dispose();a.asphalt.dispose();}}
 const near=(p,r)=>Math.hypot(p.x-SITE.x,p.z-(SITE.z-104))<r;
 function update(p){if(closed||!plan)return;if(!near(p,active?315:260)){unload();return;}if(!active&&physicalTileAt(SITE.x,SITE.z-95)&&physicalTileAt(SITE.x,SITE.z)&&physicalTileAt(HARVEST_RESIDENTIAL.x,HARVEST_RESIDENTIAL.z))load();if(active){const q={x:p.x-SITE.x,y:Number.isFinite(p.y)?p.y:profile.heightAt(p.x,p.z)+5,z:p.z-SITE.z};active.grove?.update(q,current,{player:q,height:q.y-profile.heightAt(p.x,p.z)});}}
 function sample(x,z){return active?.danceStage?.sample(x,z)||active?.pav.sample(x,z)||null;}
 function nearestRoad(p){if(!active||!inHarvestTown(p.x,p.z,20))return null;const d=nearestHarvestRoad(p.x,p.z);if(!d||d.distance>35)return null;const floor=sample(d.x,d.z);return floor?{...d,...floor}:null;}
 function developmentNear(x,z,r=0){if(!plan||!inHarvestTown(x,z,r))return false;if(harvestRoadNear(x,z,r+1.6)||inside(plan.plaza,x,z,r)||inside(plan.green,x,z,r)||plantIndex.near(x,z,r).some(({plant:p})=>Math.hypot(p.x-x,p.z-z)<p.radius+r)||plan.houses.some(h=>inside(h.bounds,x,z,r))||plan.props.some(h=>inside(h.bounds,x,z,r)))return true;
  for(const q of plan.paths)for(let i=1;i<q.points.length;i++){const a=q.points[i-1],b=q.points[i],dx=b.x-a.x,dz=b.z-a.z,t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz||1)));if(Math.hypot(x-a.x-dx*t,z-a.z-dz*t)<q.width/2+r)return true;}return false;}
 function setTier(t){current=t;if(active){active.grove?.setTier(t);active.paver.normalMap=t==='low'?null:active.maps.normal;active.paver.roughnessMap=t==='low'?null:active.maps.arm;active.paver.aoMap=t==='low'?null:active.maps.arm;active.paver.needsUpdate=true;}}
 const mapPaths=plan?.roads.map(r=>r.points.map(p=>({...p,y:profile.heightAt(p.x,p.z)+.078})))||[];
 return {root,plan,profile,bounds:HARVEST_TOWN_BOUNDS,plotBounds:plan?[plan.plaza,plan.green,...plan.houses.map(h=>h.bounds),...plan.props.map(h=>h.bounds)]:[],mapPaths,destination:plan?.destination??null,neighbourhoodDestination:plan?{...HARVEST_RESIDENTIAL,regional:true,arrivalY:profile.heightAt(HARVEST_RESIDENTIAL.x,HARVEST_RESIDENTIAL.z)+5}:null,get loaded(){return !!active},get frontagesReady(){return !!active?.visible},update,setTier,setOrigin(x,z){origin=typeof x==='object'?x:{x,z};if(active)active.group.position.set(SITE.x-origin.x,0,SITE.z-origin.z)},sample,nearestRoad,developmentNear,danceContext:p=>active?.danceStage?.context(p)||null,updateDance:(p,t,round,reduced)=>active?.danceStage?.update(p,t,round,reduced),danceStats:()=>active?.danceStage?.stats()||{licensed:0,activeRig:0,poses:0},roadNear:harvestRoadNear,nearObstacles(x,z,r=12){return active?.solids.filter(b=>inside(b,x,z,r))||[]},get ready(){return ready},get stats(){let draws=0,tris=0;active?.group.traverseVisible(o=>{if(o.isMesh){draws++;tris+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3*(o.isInstancedMesh?o.count:1);}});return{loaded:!!active,frontages:active?.visible?plan.houses.length:0,residentialFrontages:active?.visible?plan.houses.length-14:0,landscapeTrees:active?plan.landscape.trees:0,landscapeHedges:active?plan.landscape.hedges:0,props:active?.visible?plan.props.length:0,draws,triangles:tris,roadTriangles:active?.pav.tris||0,solids:active?.solids.length||0}},dispose(){closed=true;unload();root.removeFromParent()}};
}
